<template>
  <ModalComp :open="open" title="Tipo de exame" @close="close">
    <template #content>
      <div class="form-container">
        <div class="input-field">
          <label for="examTypeName">Nome</label>
          <InputComp
            id="examTypeName"
            :isDisabled="true"
            v-model="name"
            name="name"
          />
        </div>
        <div class="input-field">
          <label for="examTypeCount">Bancos vinculados</label>
          <InputComp
            id="examTypeCount"
            :isDisabled="true"
            :model-value="String(databaseCount)"
            name="databaseCount"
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
import { onMounted, ref } from 'vue';
import { api, reportApiError } from '@/helpers/api';
import type { ExamType } from '@/helpers/models';
import ButtonComp from '../../buttons/ButtonComp.vue';
import InputComp from '../../inputs/InputComp.vue';
import ModalComp from '../ModalComp.vue';

const props = defineProps({
  open: { type: Boolean, required: true },
  examTypeId: { type: String, required: true },
});

const emit = defineEmits(['close']);
const name = ref('');
const databaseCount = ref(0);

onMounted(async () => {
  try {
    const { data } = await api.get<ExamType>(`/exam-types/${props.examTypeId}`);
    name.value = data.name;
    databaseCount.value = data.databaseCount ?? 0;
  } catch (error) {
    reportApiError(error);
  }
});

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

.button-field {
  margin-top: 1rem;
  width: 100%;
  display: flex;
  justify-content: flex-end;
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
