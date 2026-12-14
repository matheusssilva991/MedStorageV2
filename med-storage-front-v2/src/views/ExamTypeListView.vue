<template>
  <LoggedTemplateComp>
    <template #box-content>
      <BoxComp title="Tipos de exame" class="container">
        <template #button>
          <ButtonComp
            v-if="user?.role === 'admin'"
            btn-class="btn-primary"
            text="Novo"
            @click="isOpenCreateModal = true"
          >
            <template #icon>
              <font-awesome-icon icon="fa-solid fa-plus" />
            </template>
          </ButtonComp>
        </template>

        <template #inputs>
          <InputComp
            type="text"
            placeholder="Buscar tipo de exame"
            v-model="search"
          >
            <template #icon>
              <font-awesome-icon icon="fa-solid fa-magnifying-glass" />
            </template>
          </InputComp>
        </template>

        <template #content>
          <p v-if="loading" role="status">Carregando…</p>
          <table class="table" border="0">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Bancos vinculados</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="examType in examTypes" :key="examType.id">
                <td>{{ examType.name }}</td>
                <td>{{ examType.databaseCount ?? 0 }}</td>
                <td class="table-actions">
                  <button
                    aria-label="Visualizar"
                    @click="openViewModal(examType.id)"
                  >
                    <font-awesome-icon icon="fa-solid fa-eye" />
                  </button>
                  <button
                    v-if="user?.role === 'admin'"
                    aria-label="Editar"
                    @click="openEditModal(examType.id)"
                  >
                    <font-awesome-icon icon="fa-solid fa-pen-to-square" />
                  </button>
                  <button
                    v-if="user?.role === 'admin'"
                    aria-label="Excluir"
                    @click="openDeleteConfirmDialog(examType.id)"
                  >
                    <font-awesome-icon icon="fa-solid fa-trash" />
                  </button>
                </td>
              </tr>
              <tr v-if="!loading && examTypes.length === 0">
                <td colspan="3">Nenhum tipo de exame encontrado.</td>
              </tr>
            </tbody>
          </table>

          <div class="buttons-container">
            <ButtonComp
              btn-class="btn-primary"
              text="Anterior"
              @click="previous"
              :isDisabled="loading || !hasPrevious"
            />
            <ButtonComp
              btn-class="btn-primary"
              text="Próximo"
              @click="next"
              :isDisabled="loading || !hasNext"
            />
          </div>
        </template>
      </BoxComp>
    </template>
  </LoggedTemplateComp>

  <CreateExamTypeModalComp
    v-if="isOpenCreateModal"
    :open="isOpenCreateModal"
    @close="closeCreateModal"
  />
  <ViewExamTypeModalComp
    v-if="isOpenViewModal"
    :open="isOpenViewModal"
    :examTypeId="examTypeId"
    @close="closeViewModal"
  />
  <EditExamTypeModalComp
    v-if="isOpenEditModal"
    :open="isOpenEditModal"
    :examTypeId="examTypeId"
    @close="closeEditModal"
  />
  <ConfirmDialogComp
    v-if="isOpenDeleteConfirmDialog"
    :open="isOpenDeleteConfirmDialog"
    title="Confirmar"
    @close="closeDeleteConfirmDialog"
    :reject-function="closeDeleteConfirmDialog"
    :accept-function="deleteExamType"
    message="Deseja realmente excluir esse tipo de exame?"
    accept-class="btn-danger"
  >
    <template #icon>
      <font-awesome-icon icon="fa-solid fa-circle-exclamation" />
    </template>
  </ConfirmDialogComp>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { library } from '@fortawesome/fontawesome-svg-core';
import {
  faCircleExclamation,
  faEye,
  faMagnifyingGlass,
  faPenToSquare,
  faPlus,
  faTrash,
} from '@fortawesome/free-solid-svg-icons';
import BoxComp from '@/components/BoxComp.vue';
import LoggedTemplateComp from '@/components/LoggedTemplateComp.vue';
import ButtonComp from '@/components/buttons/ButtonComp.vue';
import ConfirmDialogComp from '@/components/confirmDialog/ConfirmDialogComp.vue';
import InputComp from '@/components/inputs/InputComp.vue';
import CreateExamTypeModalComp from '@/components/modals/examType/CreateExamTypeModalComp.vue';
import EditExamTypeModalComp from '@/components/modals/examType/EditExamTypeModalComp.vue';
import ViewExamTypeModalComp from '@/components/modals/examType/ViewExamTypeModalComp.vue';
import { api, reportApiError } from '@/helpers/api';
import { sessionUser as user } from '@/helpers/auth';
import type { ExamType } from '@/helpers/models';
import { usePagedList } from '@/helpers/pagination';
import { toastSuccess } from '@/helpers/toast-messages';

library.add(
  faPlus,
  faEye,
  faPenToSquare,
  faTrash,
  faMagnifyingGlass,
  faCircleExclamation,
);

const isOpenViewModal = ref(false);
const isOpenCreateModal = ref(false);
const isOpenEditModal = ref(false);
const isOpenDeleteConfirmDialog = ref(false);
const examTypeId = ref('');
const search = ref('');

const {
  items: examTypes,
  hasPrevious,
  hasNext,
  loading,
  refresh,
  previous,
  next,
} = usePagedList<ExamType>('/exam-types', () => ({
  name: search.value.trim() || undefined,
}));

function openViewModal(id: string) {
  examTypeId.value = id;
  isOpenViewModal.value = true;
}

function closeViewModal() {
  isOpenViewModal.value = false;
  examTypeId.value = '';
}

function openEditModal(id: string) {
  examTypeId.value = id;
  isOpenEditModal.value = true;
}

async function closeEditModal() {
  isOpenEditModal.value = false;
  examTypeId.value = '';
  await refresh();
}

async function closeCreateModal() {
  isOpenCreateModal.value = false;
  await refresh();
}

function openDeleteConfirmDialog(id: string) {
  examTypeId.value = id;
  isOpenDeleteConfirmDialog.value = true;
}

function closeDeleteConfirmDialog() {
  isOpenDeleteConfirmDialog.value = false;
  examTypeId.value = '';
}

async function deleteExamType() {
  try {
    await api.delete(`/exam-types/${examTypeId.value}`);
    toastSuccess('Tipo de exame excluído com sucesso.');
    closeDeleteConfirmDialog();
    await refresh();
  } catch (error) {
    reportApiError(error);
  }
}
</script>

<style scoped>
.container {
  max-height: 800px;
}

.table {
  border-collapse: collapse;
  width: 100%;
  margin: 0 auto;
}

.table tr {
  border-bottom: 1px solid var(--color-border-table);
}

.table th,
.table td {
  text-align: center;
  padding: 0.4rem;
}

.table th {
  color: var(--color-text-heading);
  font-size: 1.15rem;
  font-weight: 800;
}

.table tr td {
  font-size: 1.05rem;
}

.table tbody tr {
  color: var(--color-body-table);
}

.table tbody tr:hover {
  background-color: var(--color-background-table-hover);
}

.table-actions {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
}

.table-actions button {
  border: none;
  padding: 0;
  width: fit-content;
  color: var(--color-body-table);
  background-color: transparent;
}

.table-actions button * {
  font-size: 1.1rem;
}

.table-actions button:hover {
  color: var(--color-heading);
  cursor: pointer;
}

.buttons-container {
  display: flex;
  width: 100%;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1.2rem;
  padding-right: 1.3rem;
}

.buttons-container button {
  width: fit-content;
}
</style>
