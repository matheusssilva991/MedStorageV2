<template>
  <LoggedTemplateComp>
    <template #box-content>
      <BoxComp title="Imagens médicas" class="container">
        <template #button>
          <ButtonComp
            v-if="user?.role === 'admin'"
            btn-class="btn-primary"
            text="Enviar imagem"
            @click="isOpenUploadModal = true"
          >
            <template #icon>
              <font-awesome-icon icon="fa-solid fa-plus" />
            </template>
          </ButtonComp>
        </template>

        <template #inputs>
          <InputComp
            type="text"
            placeholder="Buscar por arquivo"
            v-model="search"
          >
            <template #icon>
              <font-awesome-icon icon="fa-solid fa-magnifying-glass" />
            </template>
          </InputComp>

          <SelectInputComp
            type="text"
            v-model="selectedDatabase"
            :options="databaseOptions"
          >
            <template #icon>
              <font-awesome-icon icon="fa-solid fa-filter" />
            </template>
          </SelectInputComp>
        </template>

        <template #content>
          <p v-if="loading" role="status">Carregando…</p>
          <table class="table" border="0">
            <thead>
              <tr>
                <th>Arquivo</th>
                <th>Banco de imagens</th>
                <th>Formato</th>
                <th>Tamanho</th>
                <th>Qualidade</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="img in images" :key="img.id">
                <td>{{ img.originalName }}</td>
                <td>{{ img.database?.name ?? '–' }}</td>
                <td>{{ img.mimeType }}</td>
                <td>{{ formatBytes(img.sizeBytes) }}</td>
                <td>{{ img.quality ? `${img.quality} bits` : '–' }}</td>
                <td class="table-actions">
                  <button
                    aria-label="Visualizar"
                    @click="openViewModal(img.id)"
                  >
                    <font-awesome-icon icon="fa-solid fa-eye" />
                  </button>
                  <button
                    aria-label="Download"
                    @click="downloadImage(img)"
                  >
                    <font-awesome-icon icon="fa-solid fa-download" />
                  </button>
                  <button
                    v-if="user?.role === 'admin'"
                    aria-label="Excluir"
                    @click="openDeleteConfirmDialog(img.id)"
                  >
                    <font-awesome-icon icon="fa-solid fa-trash" />
                  </button>
                </td>
              </tr>
              <tr v-if="!loading && images.length === 0">
                <td colspan="6">Nenhuma imagem médica cadastrada.</td>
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

  <UploadImageModalComp
    v-if="isOpenUploadModal"
    :open="isOpenUploadModal"
    @close="isOpenUploadModal = false"
    @uploaded="refresh"
  />

  <ViewImageModalComp
    v-if="isOpenViewModal"
    :open="isOpenViewModal"
    :imageId="selectedImageId"
    @close="closeViewModal"
    @updated="refresh"
  />

  <ConfirmDialogComp
    v-if="isOpenDeleteConfirmDialog"
    :open="isOpenDeleteConfirmDialog"
    title="Confirmar"
    @close="closeDeleteConfirmDialog"
    :reject-function="closeDeleteConfirmDialog"
    :accept-function="deleteImage"
    message="Deseja realmente excluir esta imagem médica?"
    accept-class="btn-danger"
  >
    <template #icon>
      <font-awesome-icon icon="fa-solid fa-circle-exclamation" />
    </template>
  </ConfirmDialogComp>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { library } from '@fortawesome/fontawesome-svg-core';
import {
  faCircleExclamation,
  faDownload,
  faEye,
  faFilter,
  faMagnifyingGlass,
  faPlus,
  faTrash,
} from '@fortawesome/free-solid-svg-icons';
import BoxComp from '@/components/BoxComp.vue';
import LoggedTemplateComp from '@/components/LoggedTemplateComp.vue';
import ButtonComp from '@/components/buttons/ButtonComp.vue';
import ConfirmDialogComp from '@/components/confirmDialog/ConfirmDialogComp.vue';
import InputComp from '@/components/inputs/InputComp.vue';
import SelectInputComp from '@/components/inputs/SelectInputComp.vue';
import UploadImageModalComp from '@/components/modals/image/UploadImageModalComp.vue';
import ViewImageModalComp from '@/components/modals/image/ViewImageModalComp.vue';
import { api, reportApiError } from '@/helpers/api';
import { sessionUser as user } from '@/helpers/auth';
import type {
  DatabaseSummary,
  MedicalImage,
  PaginatedResponse,
} from '@/helpers/models';
import { usePagedList } from '@/helpers/pagination';
import { toastSuccess } from '@/helpers/toast-messages';

library.add(
  faPlus,
  faEye,
  faDownload,
  faTrash,
  faMagnifyingGlass,
  faFilter,
  faCircleExclamation,
);

const allDatabases = { id: 'all', value: 'Todos os bancos' };
const databaseOptions = ref([allDatabases]);
const selectedDatabase = ref(allDatabases);
const search = ref('');
const isOpenUploadModal = ref(false);
const isOpenViewModal = ref(false);
const isOpenDeleteConfirmDialog = ref(false);
const selectedImageId = ref('');

const {
  items: images,
  hasPrevious,
  hasNext,
  loading,
  refresh,
  previous,
  next,
} = usePagedList<MedicalImage>('/images', () => ({
  search: search.value.trim() || undefined,
  databaseId:
    selectedDatabase.value?.id === 'all'
      ? undefined
      : selectedDatabase.value?.id,
}));

onMounted(async () => {
  try {
    const { data } = await api.get<PaginatedResponse<DatabaseSummary>>(
      '/databases',
      { params: { limit: 100 } },
    );
    databaseOptions.value = [
      allDatabases,
      ...data.data.map((db) => ({ id: db.id, value: db.name })),
    ];
  } catch (error) {
    reportApiError(error);
  }
});

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function openViewModal(id: string) {
  selectedImageId.value = id;
  isOpenViewModal.value = true;
}

function closeViewModal() {
  isOpenViewModal.value = false;
  selectedImageId.value = '';
}

function openDeleteConfirmDialog(id: string) {
  selectedImageId.value = id;
  isOpenDeleteConfirmDialog.value = true;
}

function closeDeleteConfirmDialog() {
  isOpenDeleteConfirmDialog.value = false;
  selectedImageId.value = '';
}

async function downloadImage(img: MedicalImage) {
  try {
    const response = await api.get<Blob>(`/images/${img.id}/file?download=1`, {
      responseType: 'blob',
    });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = img.originalName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  } catch (error) {
    reportApiError(error);
  }
}

async function deleteImage() {
  try {
    await api.delete(`/images/${selectedImageId.value}`);
    toastSuccess('Imagem excluída com sucesso.');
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
  font-size: 1.1rem;
  font-weight: 800;
}

.table tr td {
  font-size: 1rem;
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
