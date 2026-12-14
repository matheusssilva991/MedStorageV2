<template>
  <form @submit.prevent="onSubmit">
    <ModalComp :open="open" title="Editar tipo de exame" @close="close">
      <template #content>
        <div class="form-container">
          <div class="input-field">
            <label for="examTypeName">Nome *</label>
            <InputComp
              id="examTypeName"
              placeholder="Nome do tipo de exame"
              :isRequired="true"
              v-model="name"
              name="name"
            />
            <p v-if="errorMessage" class="input-field-error">{{ errorMessage }}</p>
          </div>
        </div>
      </template>

      <template #footer>
        <div class="button-field">
          <ButtonComp btn-class="btn-secondary" text="Cancelar" @click="close" />
          <ButtonComp btn-class="btn-primary" text="Salvar" btn-type="submit" />
        </div>
      </template>
    </ModalComp>
  </form>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { api, reportApiError } from '@/helpers/api';
import type { ExamType } from '@/helpers/models';
import { toastSuccess } from '@/helpers/toast-messages';
import ButtonComp from '../../buttons/ButtonComp.vue';
import InputComp from '../../inputs/InputComp.vue';
import ModalComp from '../ModalComp.vue';

const props = defineProps({
  open: { type: Boolean, required: true },
  examTypeId: { type: String, required: true },
});

const emit = defineEmits(['close']);
const name = ref('');
const errorMessage = ref('');

onMounted(async () => {
  try {
    const { data } = await api.get<ExamType>(`/exam-types/${props.examTypeId}`);
    name.value = data.name;
  } catch (error) {
    reportApiError(error);
  }
});

async function onSubmit() {
  const trimmed = name.value.trim();
  if (!trimmed) {
    errorMessage.value = 'O campo nome é requerido.';
    return;
  }
  errorMessage.value = '';

  try {
    await api.patch(`/exam-types/${props.examTypeId}`, { name: trimmed });
    toastSuccess('Tipo de exame atualizado com sucesso!');
    close();
  } catch (error) {
    reportApiError(error);
  }
}

function close() {
  emit('close');
}
</script>

<style scoped>
.form-container {
  width: 420px;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.input-field {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.input-field-error {
  font-size: 0.8rem;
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
}
</style>
