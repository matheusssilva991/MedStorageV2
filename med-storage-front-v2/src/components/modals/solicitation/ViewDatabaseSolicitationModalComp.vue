<template>
  <ModalComp :open="open" title="Solicitação de banco de imagens" @close="close">
    <template #content>
      <div class="form-container">
        <div class="input-field">
          <label for="name">Nome</label>
          <InputComp
            id="name"
            :is-disabled="true"
            :model-value="database?.name ?? ''"
            name="name"
          />
        </div>

        <div class="input-field">
          <label for="examType">Tipo de exame</label>
          <InputComp
            id="examType"
            :is-disabled="true"
            :model-value="database?.examType?.name ?? ''"
            name="examType"
          />
        </div>

        <div class="input-field">
          <label for="imageType">Tipo de imagem</label>
          <InputComp
            id="imageType"
            :model-value="database?.imageType?.name ?? ''"
            :is-disabled="true"
            name="imageType"
          />
        </div>

        <div class="input-field">
          <label for="imageQuality">Qualidade das imagens</label>
          <InputComp
            id="imageQuality"
            :model-value="database?.imageQuality?.join(', ') ?? ''"
            name="imageQuality"
            :is-disabled="true"
          />
        </div>

        <div class="input-field full-width">
          <label for="description">Descrição</label>
          <TextAreaComp
            id="description"
            :model-value="database?.description ?? ''"
            name="description"
            :max-length="2000"
            :cols="100"
            :rows="6"
            :is-disabled="true"
          />
        </div>

        <div class="input-field full-width">
          <label for="url">Link do banco</label>
          <InputComp
            id="url"
            :model-value="database?.url ?? ''"
            name="url"
            :is-disabled="true"
          />
        </div>

        <div class="input-field">
          <label for="status">Status</label>
          <InputComp
            id="status"
            :model-value="statusLabel"
            name="status"
            :is-disabled="true"
          />
        </div>

        <div class="input-field" v-if="requesterText">
          <label for="requester">Solicitante</label>
          <InputComp
            id="requester"
            :model-value="requesterText"
            name="requester"
            :is-disabled="true"
          />
        </div>

        <div class="input-field full-width" v-if="reviewedByText">
          <label for="reviewedBy">Revisado por</label>
          <InputComp
            id="reviewedBy"
            :model-value="reviewedByText"
            name="reviewedBy"
            :is-disabled="true"
          />
        </div>

        <div class="input-field full-width" v-if="reviewNote">
          <label for="reviewNote">Observação / Justificativa</label>
          <TextAreaComp
            id="reviewNote"
            :model-value="reviewNote"
            name="reviewNote"
            :rows="3"
            :is-disabled="true"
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
import type {
  DatabaseSummary,
  ExamType,
  ImageType,
  Solicitation,
} from '@/helpers/models';
import ButtonComp from '../../buttons/ButtonComp.vue';
import InputComp from '../../inputs/InputComp.vue';
import TextAreaComp from '../../inputs/TextAreaComp.vue';
import ModalComp from '../ModalComp.vue';

const database = ref<DatabaseSummary>();
const status = ref<'pending' | 'accepted' | 'rejected'>('pending');
const requesterText = ref('');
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
    requesterText.value = sol.requester
      ? `${sol.requester.name} (${sol.requester.email})`
      : '';
    reviewedByText.value = sol.reviewedBy
      ? `${sol.reviewedBy.name} (${sol.reviewedBy.email})`
      : '';

    const request = sol.data;
    if (sol.type !== 'newDatabase' || !('examTypeId' in request)) return;

    const [examType, imageType] = await Promise.all([
      api.get<ExamType>(`/exam-types/${request.examTypeId}`),
      api.get<ImageType>(`/image-types/${request.imageTypeId}`),
    ]);
    database.value = {
      ...request,
      id: sol.id,
      examType: examType.data,
      imageType: imageType.data,
    };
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
