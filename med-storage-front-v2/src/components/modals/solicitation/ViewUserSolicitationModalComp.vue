<template>
  <ModalComp :open="open" title="Solicitação de usuário" @close="close">
    <template #content>
      <div class="form-container">
        <div class="input-field">
          <label for="name">Nome</label>
          <InputComp id="name" :is-disabled="true" v-model="user.name" name="name" />
        </div>

        <div class="input-field">
          <label for="email">E-mail</label>
          <InputComp id="email" :is-disabled="true" v-model="user.email" name="email" />
        </div>

        <div class="input-field full-width">
          <label for="institution">Instituição</label>
          <InputComp
            id="institution"
            :is-disabled="true"
            v-model="user.institution"
            name="institution"
          />
        </div>

        <div class="input-field">
          <label for="country">País</label>
          <InputComp id="country" :is-disabled="true" v-model="user.country" name="country" />
        </div>

        <div class="input-field">
          <label for="city">Cidade</label>
          <InputComp id="city" :is-disabled="true" v-model="user.city" name="city" />
        </div>

        <div class="input-field full-width">
          <label for="lattes">Lattes</label>
          <InputComp id="lattes" :is-disabled="true" v-model="user.lattes" name="lattes" />
        </div>

        <div class="input-field">
          <label for="status">Status</label>
          <InputComp id="status" :is-disabled="true" :model-value="statusLabel" name="status" />
        </div>

        <div class="input-field" v-if="reviewedByText">
          <label for="reviewedBy">Revisado por</label>
          <InputComp
            id="reviewedBy"
            :is-disabled="true"
            :model-value="reviewedByText"
            name="reviewedBy"
          />
        </div>

        <div class="input-field full-width" v-if="reviewNote">
          <label for="reviewNote">Observação / Justificativa</label>
          <TextAreaComp
            id="reviewNote"
            :is-disabled="true"
            :model-value="reviewNote"
            name="reviewNote"
            :rows="3"
          />
        </div>
      </div>
    </template>

    <template #footer>
      <div class="button-field">
        <ButtonComp btn-class="btn-secondary" text="Fechar" @click="close" />
      </div>
    </template>
  </ModalComp>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api, reportApiError } from '@/helpers/api';
import type { Solicitation } from '@/helpers/models';
import ButtonComp from '../../buttons/ButtonComp.vue';
import InputComp from '../../inputs/InputComp.vue';
import TextAreaComp from '../../inputs/TextAreaComp.vue';
import ModalComp from '../ModalComp.vue';

const user = ref({
  name: '',
  email: '',
  institution: '',
  city: '',
  country: '',
  lattes: '',
});
const status = ref<'pending' | 'accepted' | 'rejected'>('pending');
const reviewedByText = ref('');
const reviewNote = ref('');

const statusLabels = {
  pending: 'Pendente',
  accepted: 'Aprovada',
  rejected: 'Rejeitada',
};
const statusLabel = computed(() => statusLabels[status.value]);

const props = defineProps({
  open: { type: Boolean, required: true },
  solicitationId: { type: String, required: true },
});

onMounted(async () => {
  try {
    if (!props.open) return;
    const response = await api.get<Solicitation>(
      `/solicitations/${props.solicitationId}`,
    );
    const sol = response.data;
    status.value = sol.status;
    reviewNote.value = sol.reviewNote ?? '';
    reviewedByText.value = sol.reviewedBy
      ? `${sol.reviewedBy.name} (${sol.reviewedBy.email})`
      : '';

    if (sol.type === 'newUser' && 'email' in sol.data) {
      user.value = {
        ...sol.data,
        city: sol.data.city ?? '',
        lattes: sol.data.lattes ?? '',
      };
    }
  } catch (error) {
    reportApiError(error);
  }
});

const emit = defineEmits(['close']);
const close = () => emit('close');
</script>

<style scoped>
.form-container {
  width: 500px;
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 1.2rem;
}

.input-field {
  width: 47%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 0.3rem;
}

.full-width {
  width: 100%;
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

@media only screen and (max-width: 1024px) {
  .form-container {
    width: 400px;
  }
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
