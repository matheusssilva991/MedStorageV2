<template>
  <form @submit.prevent="onSubmit">
    <ModalComp :open="open" title="Enviar imagem médica" @close="close">
      <template #content>
        <div class="form-container">
          <div class="input-field full-width">
            <label for="imageDatabase">Banco de imagens *</label>
            <SelectInputComp
              id="imageDatabase"
              :options="databaseOptions"
              :isRequired="true"
              v-model="selectedDatabaseOption"
              name="database"
            />
          </div>

          <div class="input-field">
            <label for="imageQuality">Qualidade (bits)</label>
            <SelectInputComp
              id="imageQuality"
              :options="qualityOptions"
              v-model="selectedQualityOption"
              name="quality"
            />
          </div>

          <div class="input-field">
            <label for="imageFile">Arquivo (PNG, JPEG, WebP, BMP, TIFF, DICOM) *</label>
            <input
              id="imageFile"
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.bmp,.tif,.tiff,.dcm,image/png,image/jpeg,image/webp,image/bmp,image/tiff,application/dicom"
              @change="onFileChange"
              required
              class="file-input"
            />
          </div>

          <div v-if="selectedDatabase?.imageType" class="metadata-section full-width">
            <p class="section-title">
              Metadados — {{ selectedDatabase.imageType.name }}
            </p>

            <div
              v-for="field in selectedDatabase.imageType.requiredData"
              :key="'req-' + field"
              class="input-field full-width"
            >
              <label :for="'meta-' + field">{{ field }} *</label>
              <InputComp
                :id="'meta-' + field"
                :isRequired="true"
                v-model="metadataValues[field]"
                :placeholder="`Informe ${field}`"
              />
            </div>

            <div
              v-for="field in selectedDatabase.imageType.optionalData"
              :key="'opt-' + field"
              class="input-field full-width"
            >
              <label :for="'meta-' + field">{{ field }} (opcional)</label>
              <InputComp
                :id="'meta-' + field"
                v-model="metadataValues[field]"
                :placeholder="`Informe ${field}`"
              />
            </div>
          </div>

          <p v-if="errorMessage" class="input-field-error full-width">
            {{ errorMessage }}
          </p>
        </div>
      </template>

      <template #footer>
        <div class="button-field">
          <ButtonComp btn-class="btn-secondary" text="Cancelar" @click="close" />
          <ButtonComp
            btn-class="btn-primary"
            :text="submitting ? 'Enviando...' : 'Enviar'"
            btn-type="submit"
            :isDisabled="submitting || !databases.length"
          />
        </div>
      </template>
    </ModalComp>
  </form>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { api, reportApiError } from '@/helpers/api';
import type { DatabaseSummary, PaginatedResponse } from '@/helpers/models';
import { toastSuccess } from '@/helpers/toast-messages';
import ButtonComp from '../../buttons/ButtonComp.vue';
import InputComp from '../../inputs/InputComp.vue';
import SelectInputComp from '../../inputs/SelectInputComp.vue';
import ModalComp from '../ModalComp.vue';

defineProps({
  open: { type: Boolean, required: true },
});

const emit = defineEmits(['close', 'uploaded']);

const databases = ref<DatabaseSummary[]>([]);
const selectedDatabaseOption = ref<{ id: string; value: string }>();
const selectedQualityOption = ref<{ id: string; value: string }>();
const selectedFile = ref<File | null>(null);
const metadataValues = reactive<Record<string, string>>({});
const errorMessage = ref('');
const submitting = ref(false);

const databaseOptions = computed(() =>
  databases.value.map((db) => ({ id: db.id, value: db.name })),
);

const selectedDatabase = computed(() =>
  databases.value.find((db) => db.id === selectedDatabaseOption.value?.id),
);

const qualityOptions = computed(() => {
  const base = [{ id: '', value: 'Não especificada' }];
  if (!selectedDatabase.value) return base;
  return [
    ...base,
    ...selectedDatabase.value.imageQuality.map((q) => ({
      id: String(q),
      value: `${q} bits`,
    })),
  ];
});

watch(selectedDatabase, (db) => {
  for (const key of Object.keys(metadataValues)) {
    delete metadataValues[key];
  }
  if (db?.imageType) {
    for (const key of [
      ...db.imageType.requiredData,
      ...db.imageType.optionalData,
    ]) {
      metadataValues[key] = '';
    }
  }
  selectedQualityOption.value = qualityOptions.value[0];
});

onMounted(async () => {
  try {
    const { data } = await api.get<PaginatedResponse<DatabaseSummary>>(
      '/databases',
      { params: { limit: 100 } },
    );
    databases.value = data.data;
    if (databaseOptions.value.length > 0) {
      selectedDatabaseOption.value = databaseOptions.value[0];
    }
  } catch (error) {
    reportApiError(error);
  }
});

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  selectedFile.value = input.files?.[0] ?? null;
}

async function onSubmit() {
  if (!selectedDatabase.value) {
    errorMessage.value = 'Selecione um banco de imagens.';
    return;
  }
  if (!selectedFile.value) {
    errorMessage.value = 'Selecione um arquivo de imagem.';
    return;
  }

  const requiredKeys = selectedDatabase.value.imageType?.requiredData ?? [];
  for (const key of requiredKeys) {
    if (!metadataValues[key]?.trim()) {
      errorMessage.value = `Preencha o campo obrigatório "${key}".`;
      return;
    }
  }

  const metadataPayload: Record<string, string> = {};
  for (const [key, value] of Object.entries(metadataValues)) {
    const trimmed = value.trim();
    if (trimmed !== '') metadataPayload[key] = trimmed;
  }

  const formData = new FormData();
  formData.append('file', selectedFile.value);
  formData.append('metadata', JSON.stringify(metadataPayload));
  if (selectedQualityOption.value?.id) {
    formData.append('quality', selectedQualityOption.value.id);
  }

  errorMessage.value = '';
  submitting.value = true;
  try {
    await api.post(`/databases/${selectedDatabase.value.id}/images`, formData);
    toastSuccess('Imagem enviada com sucesso!');
    emit('uploaded');
    close();
  } catch (error) {
    reportApiError(error);
  } finally {
    submitting.value = false;
  }
}

function close() {
  emit('close');
}
</script>

<style scoped>
.form-container {
  width: 520px;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 1rem;
  max-height: 70vh;
  overflow-y: auto;
}

.input-field {
  width: 47%;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.full-width {
  width: 100%;
}

.file-input {
  border: 1px solid var(--color-border-input);
  border-radius: var(--border-radius);
  padding: 0.35rem;
  background-color: var(--color-background-input);
  color: var(--color-text-input);
}

.metadata-section {
  border-top: 1px solid var(--color-border-table);
  padding-top: 0.8rem;
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.section-title {
  margin: 0;
  font-weight: 700;
  color: var(--color-heading);
}

.input-field-error {
  font-size: 0.85rem;
  color: var(--color-background-btn-danger);
  margin: 0;
}

.button-field {
  margin-top: 1rem;
  width: 100%;
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}

.button-field button {
  width: fit-content;
}

@media only screen and (max-width: 768px) {
  .form-container {
    width: 300px;
  }

  .input-field {
    width: 100%;
  }
}
</style>
