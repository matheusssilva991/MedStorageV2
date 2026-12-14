<template>
  <form @submit.prevent="onSubmit">
    <ModalComp :open="open" title="Rejeitar solicitação" @close="close">
      <template #content>
        <div class="form-container">
          <div class="input-field">
            <label for="reviewNote">Justificativa da rejeição *</label>
            <TextAreaComp
              id="reviewNote"
              :isRequired="true"
              v-model="reviewNote"
              name="reviewNote"
              :max-length="1000"
              :cols="60"
              :rows="5"
              placeholder="Explique o motivo da rejeição para o solicitante"
            />
            <p v-if="errorMessage" class="input-field-error">{{ errorMessage }}</p>
          </div>
        </div>
      </template>

      <template #footer>
        <div class="button-field">
          <ButtonComp btn-class="btn-secondary" text="Cancelar" @click="close" />
          <ButtonComp btn-class="btn-danger" text="Rejeitar" btn-type="submit" />
        </div>
      </template>
    </ModalComp>
  </form>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { api, reportApiError } from '@/helpers/api';
import { toastSuccess } from '@/helpers/toast-messages';
import ButtonComp from '../../buttons/ButtonComp.vue';
import TextAreaComp from '../../inputs/TextAreaComp.vue';
import ModalComp from '../ModalComp.vue';

const props = defineProps({
  open: { type: Boolean, required: true },
  solicitationId: { type: String, required: true },
});

const emit = defineEmits(['close', 'rejected']);

const reviewNote = ref('');
const errorMessage = ref('');

async function onSubmit() {
  const note = reviewNote.value.trim();
  if (!note) {
    errorMessage.value = 'Informe a justificativa da rejeição.';
    return;
  }
  errorMessage.value = '';

  try {
    await api.post(`/solicitations/${props.solicitationId}/reject`, {
      reviewNote: note,
    });
    toastSuccess('Solicitação rejeitada com sucesso.');
    emit('rejected');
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
  width: 460px;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.input-field {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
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
}
</style>
