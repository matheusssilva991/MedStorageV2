<template>
    <LoggedTemplateComp>
        <template #box-content>
            <BoxComp title="Bancos de imagens" class="container">
                <template #button>
                    <ButtonComp v-if="user?.role === 'admin'" btn-class="btn-primary" text="Novo"
                        @click="isOpenCreateModal = !isOpenCreateModal">
                        <template #icon>
                            <font-awesome-icon icon="fa-solid fa-plus" />
                        </template>
                    </ButtonComp>
                    <ButtonComp v-else btn-class="btn-primary" text="Solicitar"
                        @click="isOpenCreateSolicitationModal = !isOpenCreateSolicitationModal">
                        <template #icon>
                            <font-awesome-icon icon="fa-solid fa-plus" />
                        </template>
                    </ButtonComp>
                </template>

                <template #inputs>
                    <InputComp type="text" placeholder="Buscar banco" v-model="search">
                        <template #icon>
                            <font-awesome-icon icon="fa-solid fa-magnifying-glass" />
                        </template>
                    </InputComp>

                    <SelectInputComp type="text" v-model="filter" :options="optionTypes">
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
                                <th>Nome do banco</th>
                                <th>Tipo de exame</th>
                                <th>Tipo de imagem</th>
                                <th>Quantidade de imagens</th>
                                <th>Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="database in databases" :key="database.id">
                                <td>{{ database.name }}</td>
                                <td>{{ database.examType?.name ?? '–' }}</td>
                                <td>{{ database.imageType?.name ?? '–' }}</td>
                                <td>{{ database.imageCount ?? 0 }}</td>
                                <td class="table-actions">
                                    <button aria-label="Visualizar" @click="openViewModal(database.id)">
                                        <font-awesome-icon icon="fa-solid fa-eye" />
                                    </button>
                                    <button v-if="user?.role === 'admin'" aria-label="Editar"
                                        @click="openEditModal(database.id)">
                                        <font-awesome-icon icon="fa-solid fa-pen-to-square" />
                                    </button>
                                    <button v-if="user?.role === 'admin'" aria-label="Excluir"
                                        @click="openDeleteConfirmDialog(database.id)">
                                        <font-awesome-icon icon="fa-solid fa-trash" />
                                    </button>
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    <div class="buttons-container">
                        <ButtonComp btn-class="btn-primary" text="Anterior" @click="previous" :isDisabled="loading || page === 1" />
                        <ButtonComp btn-class="btn-primary" text="Próximo" @click="next" :isDisabled="loading || !hasNext" />
                    </div>
                </template>
            </BoxComp>
        </template>
    </LoggedTemplateComp>
    <CreateDatabaseModalComp :open="isOpenCreateModal" @close="closeCreateModal" />
    <CreateDatabaseSolicitationModalComp :open="isOpenCreateSolicitationModal" @close="closeCreateSolicitationModal" />
    <ViewDatabaseModalComp v-if="isOpenViewModal" :open="isOpenViewModal" @close="closeViewModal"
        :databaseId="databaseId" />
    <EditDatabaseModalComp v-if="isOpenEditModal" :open="isOpenEditModal" @close="closeEditModal"
        :databaseId="databaseId" />
    <ConfirmDialogComp v-if="isOpenDeleteConfirmDialog" :open="isOpenDeleteConfirmDialog" title="Confirmar"
        @close="closeDeleteConfirmDialog" :reject-function="closeDeleteConfirmDialog" :accept-function="deleteDatabase"
        message="Deseja realmente excluir esse banco?" accept-class="btn-danger">
        <template #icon>
            <font-awesome-icon icon="fa-solid fa-circle-exclamation" />
        </template>
    </ConfirmDialogComp>
</template>

<script setup lang="ts">
import BoxComp from '@/components/BoxComp.vue';
import LoggedTemplateComp from '@/components/LoggedTemplateComp.vue';
import ButtonComp from '@/components/buttons/ButtonComp.vue';
import ConfirmDialogComp from '@/components/confirmDialog/ConfirmDialogComp.vue';
import InputComp from '@/components/inputs/InputComp.vue';
import SelectInputComp from '@/components/inputs/SelectInputComp.vue';
import CreateDatabaseModalComp from '@/components/modals/database/CreateDatabaseModalComp.vue';
import CreateDatabaseSolicitationModalComp from '@/components/modals/database/CreateDatabaseSolicitationModalComp.vue';
import EditDatabaseModalComp from '@/components/modals/database/EditDatabaseModalComp.vue';
import ViewDatabaseModalComp from '@/components/modals/database/ViewDatabaseModalComp.vue';
import { api, reportApiError } from '@/helpers/api';
import { usePagedList } from '@/helpers/pagination';
import { library } from '@fortawesome/fontawesome-svg-core';
import { faCircleExclamation, faEye, faFilter, faMagnifyingGlass, faPenToSquare, faPlus, faTrash } from '@fortawesome/free-solid-svg-icons';
import { onMounted, ref } from 'vue';

import { sessionUser as user } from '@/helpers/auth';
import type { DatabaseSummary, ExamType, PaginatedResponse } from '@/helpers/models';

library.add(faPlus, faEye, faPenToSquare, faTrash, faMagnifyingGlass, faFilter, faCircleExclamation);

const isOpenViewModal = ref(false);
const isOpenCreateModal = ref(false);
const isOpenEditModal = ref(false);
const isOpenCreateSolicitationModal = ref(false);
const isOpenDeleteConfirmDialog = ref(false);
const databaseId = ref('');
const search = ref('');
const allExams = { id: 'all', value: 'Todos os tipos de exames' };
const optionTypes = ref([allExams]);
const filter = ref(allExams);
const { items: databases, page, hasNext, loading, refresh, previous, next } =
    usePagedList<DatabaseSummary>('/databases', () => ({
        name: search.value.trim() || undefined,
        examTypeId: filter.value?.id === 'all' ? undefined : filter.value?.id,
    }));

const openDeleteConfirmDialog = (id: string) => {
    databaseId.value = id;
    isOpenDeleteConfirmDialog.value = true;
};

const closeCreateModal = async () => {
    isOpenCreateModal.value = !isOpenCreateModal.value;
    await refresh();
};

const closeCreateSolicitationModal = () => {
    isOpenCreateSolicitationModal.value = !isOpenCreateSolicitationModal.value;
};

const openViewModal = (id: string) => {
    isOpenViewModal.value = !isOpenViewModal.value;
    databaseId.value = id;
};

const openEditModal = (id: string) => {
    isOpenEditModal.value = !isOpenEditModal.value;
    databaseId.value = id;
};

const closeViewModal = () => {
    isOpenViewModal.value = !isOpenViewModal.value;
    databaseId.value = '';
};

const closeEditModal = async () => {
    isOpenEditModal.value = !isOpenEditModal.value;
    databaseId.value = '';
    await refresh();
};

const closeDeleteConfirmDialog = () => {
    isOpenDeleteConfirmDialog.value = !isOpenDeleteConfirmDialog.value;
    databaseId.value = '';
};

async function deleteDatabase() {
    try {
        await api.delete(`/databases/${databaseId.value}`);
        closeDeleteConfirmDialog();
        await refresh();
    } catch (error) {
        reportApiError(error);
    }
}

onMounted(async () => {
    try {
        const { data } = await api.get<PaginatedResponse<ExamType>>('/exam-types', {
            params: { limit: 100 },
        });
        optionTypes.value = [allExams, ...data.data.map(({ id, name }) => ({ id, value: name }))];
    } catch (error) {
        reportApiError(error);
    }
});

</script>

<style scoped>
.buttons-container {
  display: flex;
  width: 100%;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1.2rem;
}

.buttons-container button {
  width: fit-content;
}
</style>