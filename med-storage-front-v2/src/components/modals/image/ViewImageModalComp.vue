<template>
  <ModalComp :open="open" title="Detalhes da imagem médica" @close="close">
    <template #content>
      <div v-if="image" class="form-container">
        <div class="preview-box">
          <img
            v-if="previewUrl"
            :src="previewUrl"
            :alt="image.originalName"
            class="preview-image"
          />
          <div v-else class="preview-fallback">
            <p>
              Pré-visualização direta indisponível para o formato
              <strong>{{ image.mimeType }}</strong
              >. Utilize o botão de download para abrir o arquivo completo.
            </p>
          </div>
        </div>

        <div class="details-grid">
          <div class="input-field">
            <label>Arquivo</label>
            <InputComp :isDisabled="true" :model-value="image.originalName" />
          </div>
          <div class="input-field">
            <label>Banco de imagens</label>
            <InputComp
              :isDisabled="true"
              :model-value="image.database?.name ?? '–'"
            />
          </div>
          <div class="input-field">
            <label>Tipo MIME / Tamanho</label>
            <InputComp
              :isDisabled="true"
              :model-value="`${image.mimeType} (${formatBytes(image.sizeBytes)})`"
            />
          </div>
          <div class="input-field">
            <label>Qualidade</label>
            <SelectInputComp
              v-if="isAdmin && qualityOptions.length > 1"
              :options="qualityOptions"
              v-model="selectedQualityOption"
            />
            <InputComp
              v-else
              :isDisabled="true"
              :model-value="image.quality ? `${image.quality} bits` : 'Não informada'"
            />
          </div>
          <div class="input-field full-width">
            <label>Checksum SHA-256</label>
            <InputComp :isDisabled="true" :model-value="image.sha256" />
          </div>
        </div>

        <div class="metadata-section">
          <p class="section-title">Metadados da imagem</p>
          <div
            v-for="field in allMetadataFields"
            :key="field"
            class="input-field full-width"
          >
            <label :for="'view-meta-' + field">
              {{ field }} {{ requiredSet.has(field) ? '*' : '' }}
            </label>
            <InputComp
              :id="'view-meta-' + field"
              :isDisabled="!isAdmin"
              v-model="editableMetadata[field]"
            />
          </div>
        </div>
      </div>
    </template>

    <template #footer>
      <div class="button-field">
        <ButtonComp
          btn-class="btn-secondary"
          text="Download"
          @click="downloadImage"
        />
        <div class="right-actions">
          <ButtonComp
            v-if="isAdmin && image"
            btn-class="btn-primary"
            text="Salvar metadados"
            @click="saveMetadata"
          />
          <ButtonComp btn-class="btn-secondary" text="Fechar" @click="close" />
        </div>
      </div>
    </template>
  </ModalComp>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue';
import { api, reportApiError } from '@/helpers/api';
import { sessionUser } from '@/helpers/auth';
import type { MedicalImage } from '@/helpers/models';
import { toastSuccess } from '@/helpers/toast-messages';
import ButtonComp from '../../buttons/ButtonComp.vue';
import InputComp from '../../inputs/InputComp.vue';
import SelectInputComp from '../../inputs/SelectInputComp.vue';
import ModalComp from '../ModalComp.vue';

const props = defineProps({
  open: { type: Boolean, required: true },
  imageId: { type: String, required: true },
});

const emit = defineEmits(['close', 'updated']);

const image = ref<MedicalImage>();
const previewUrl = ref<string | null>(null);
const editableMetadata = reactive<Record<string, string>>({});
const selectedQualityOption = ref<{ id: string; value: string }>();

const isAdmin = computed(() => sessionUser.value?.role === 'admin');

const requiredSet = computed(
  () => new Set(image.value?.database?.imageType?.requiredData ?? []),
);

const allMetadataFields = computed(() => {
  const schemaFields = [
    ...(image.value?.database?.imageType?.requiredData ?? []),
    ...(image.value?.database?.imageType?.optionalData ?? []),
  ];
  const presentKeys = Object.keys(image.value?.metadata ?? {});
  return Array.from(new Set([...schemaFields, ...presentKeys]));
});

const qualityOptions = computed(() => {
  const base = [{ id: '', value: 'Não especificada' }];
  const qualities = image.value?.database?.imageQuality ?? [];
  return [
    ...base,
    ...qualities.map((q) => ({ id: String(q), value: `${q} bits` })),
  ];
});

function revokePreview() {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
    previewUrl.value = null;
  }
}

onMounted(async () => {
  try {
    const { data } = await api.get<MedicalImage>(`/images/${props.imageId}`);
    image.value = data;

    for (const field of allMetadataFields.value) {
      const value = data.metadata?.[field];
      editableMetadata[field] = value !== undefined ? String(value) : '';
    }

    selectedQualityOption.value =
      qualityOptions.value.find(
        (opt) => opt.id === (data.quality !== null && data.quality !== undefined ? String(data.quality) : ''),
      ) ?? qualityOptions.value[0];

    if (
      ['image/png', 'image/jpeg', 'image/webp', 'image/bmp'].includes(
        data.mimeType,
      )
    ) {
      const fileResponse = await api.get<Blob>(`/images/${props.imageId}/file`, {
        responseType: 'blob',
      });
      revokePreview();
      previewUrl.value = URL.createObjectURL(fileResponse.data);
    }
  } catch (error) {
    reportApiError(error);
  }
});

onUnmounted(() => {
  revokePreview();
});

async function downloadImage() {
  if (!image.value) return;
  try {
    const response = await api.get<Blob>(
      `/images/${props.imageId}/file?download=1`,
      { responseType: 'blob' },
    );
    const url = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = image.value.originalName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  } catch (error) {
    reportApiError(error);
  }
}

async function saveMetadata() {
  if (!image.value) return;
  const metadataPayload: Record<string, string> = {};
  for (const [key, value] of Object.entries(editableMetadata)) {
    const trimmed = value.trim();
    if (trimmed !== '') metadataPayload[key] = trimmed;
  }

  const quality = selectedQualityOption.value?.id
    ? Number(selectedQualityOption.value.id)
    : null;

  try {
    const { data } = await api.patch<MedicalImage>(`/images/${props.imageId}`, {
      quality,
      metadata: metadataPayload,
    });
    image.value = data;
    toastSuccess('Metadados atualizados com sucesso!');
    emit('updated');
  } catch (error) {
    reportApiError(error);
  }
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function close() {
  emit('close');
}
</script>

<style scoped>
.form-container {
  width: 560px;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-height: 72vh;
  overflow-y: auto;
}

.preview-box {
  width: 100%;
  min-height: 180px;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: var(--color-background);
  border-radius: var(--border-radius);
  padding: 0.75rem;
}

.preview-image {
  max-width: 100%;
  max-height: 260px;
  object-fit: contain;
  border-radius: var(--border-radius);
}

.preview-fallback {
  text-align: center;
  color: var(--color-text-input);
}

.details-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.8rem;
}

.input-field {
  width: 48%;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.full-width {
  width: 100%;
}

.metadata-section {
  border-top: 1px solid var(--color-border-table);
  padding-top: 0.8rem;
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
}

.section-title {
  margin: 0;
  font-weight: 700;
  color: var(--color-heading);
}

.button-field {
  margin-top: 1rem;
  width: 100%;
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.right-actions {
  display: flex;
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
