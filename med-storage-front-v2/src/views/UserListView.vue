<template>
    <LoggedTemplateComp>
        <template #box-content>
            <BoxComp title="Usuários" class="container">
                <template #button>
                    <ButtonComp v-if="user?.role === 'admin'" btn-class="btn-primary" text="Novo"
                        @click="isOpenCreateModal = !isOpenCreateModal">
                        <template #icon>
                            <font-awesome-icon icon="fa-solid fa-plus" />
                        </template>
                    </ButtonComp>
                </template>

                <template #inputs>
                    <InputComp type="text" placeholder="Buscar usuário" v-model="search">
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
                                <th>Nome</th>
                                <th>Instituição</th>
                                <th>Cargo</th>
                                <th>Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="currentUser in processedUsers" :key="currentUser._id">
                                <td>{{ currentUser.name }}</td>
                                <td>{{ currentUser.institution }}</td>
                                <td>{{ currentUser.role }}</td>
                                <td class="table-actions">
                                    <button aria-label="Visualizar" @click="openViewModal(currentUser._id)">
                                        <font-awesome-icon icon="fa-solid fa-eye" />
                                    </button>
                                    <button v-if="currentUser._id !== user?._id" aria-label="Editar"
                                        @click="openEditModal(currentUser._id)">
                                        <font-awesome-icon icon="fa-solid fa-pen-to-square" />
                                    </button>
                                    <button v-else aria-label="Editar Perfil" @click="openEditProfileModal(currentUser._id)">
                                        <font-awesome-icon icon="fa-solid fa-pen-to-square" />
                                    </button>
                                    <button v-if="currentUser._id !== user?._id" aria-label="Excluir"
                                        @click="openDeleteConfirmDialog(currentUser._id)">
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
    <CreateUserModalComp :open="isOpenCreateModal" @close="closeCreateModal" />
    <ViewUserModalComp v-if="isOpenViewModal" :open="isOpenViewModal" @close="closeViewModal" :userId="userId" />
    <EditUserRoleModalComp v-if="isOpenEditModal" :open="isOpenEditModal" @close="closeEditModal" :userId="userId" />
    <EditUserProfileModalComp v-if="isOpenEditProfileModal" :open="isOpenEditProfileModal" @close="closeEditProfileModal"
        :userId="userId" />
    <ConfirmDialogComp v-if="isOpenDeleteConfirmDialog" :open="isOpenDeleteConfirmDialog" title="Confirmar"
        @close="closeDeleteConfirmDialog" :reject-function="closeDeleteConfirmDialog" :accept-function="deleteUser"
        message="Deseja realmente excluir esse usuário?" accept-class="btn-danger">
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
import CreateUserModalComp from '@/components/modals/user/CreateUserModalComp.vue';
import EditUserProfileModalComp from '@/components/modals/user/EditUserProfileModalComp.vue';
import EditUserRoleModalComp from '@/components/modals/user/EditUserRoleModalComp.vue';
import ViewUserModalComp from '@/components/modals/user/ViewUserModalComp.vue';
import { api, reportApiError } from '@/helpers/api';
import { usePagedList } from '@/helpers/pagination';
import { library } from '@fortawesome/fontawesome-svg-core';
import { faCircleExclamation, faEye, faFilter, faMagnifyingGlass, faPenToSquare, faPlus, faTrash } from '@fortawesome/free-solid-svg-icons';
import { computed, ref } from 'vue';

import { sessionUser as user } from '@/helpers/auth';
import type { User } from '@/helpers/models';

library.add(faPlus, faEye, faPenToSquare, faTrash, faMagnifyingGlass, faFilter, faCircleExclamation);

const isOpenViewModal = ref(false);
const isOpenCreateModal = ref(false);
const isOpenEditModal = ref(false);
const isOpenEditProfileModal = ref(false);
const isOpenDeleteConfirmDialog = ref(false);
const userId = ref('');
const search = ref('');
const optionTypes = [
    { _id: 'all', value: 'Todos os cargos' },
    { _id: 'user', value: 'Pesquisador', filter: 'user' },
    { _id: 'admin', value: 'Administrador', filter: 'admin' },
];
const filter = ref(optionTypes[0]);
const { items: users, page, hasNext, loading, refresh, previous, next } =
    usePagedList<User>('/users', () => ({
        name: search.value.trim() || undefined,
        role: filter.value?.filter,
    }));

const openViewModal = (id: string) => {
    userId.value = id;
    isOpenViewModal.value = true;
};

const openEditProfileModal = (id: string) => {
    userId.value = id;
    isOpenEditProfileModal.value = true;
};

const openDeleteConfirmDialog = (id: string) => {
    userId.value = id;
    isOpenDeleteConfirmDialog.value = true;
};

const closeCreateModal = async () => {
    isOpenCreateModal.value = !isOpenCreateModal.value;
    await refresh();
};

const openEditModal = (id: string) => {
    isOpenEditModal.value = !isOpenEditModal.value;
    userId.value = id;
};

const closeViewModal = () => {
    isOpenViewModal.value = !isOpenViewModal.value;
    userId.value = '';
};

const closeEditModal = async () => {
    isOpenEditModal.value = !isOpenEditModal.value;
    userId.value = '';
    await refresh();
};

const closeEditProfileModal = async () => {
    isOpenEditProfileModal.value = !isOpenEditProfileModal.value;
    userId.value = '';
    await refresh();
};

const closeDeleteConfirmDialog = () => {
    isOpenDeleteConfirmDialog.value = !isOpenDeleteConfirmDialog.value;
    userId.value = '';
};

async function deleteUser() {
    try {
        await api.delete(`/user/${userId.value}`);
        closeDeleteConfirmDialog();
        await refresh();
    } catch (error) {
        reportApiError(error);
    }
}

const processedUsers = computed(() => users.value.map((user) => ({
    ...user,
    role: user.role === 'admin' ? 'Administrador' : 'Pesquisador',
})));

</script>

<style scoped>
.container {
    max-height: 800px;
}

.table {
    border-collapse: collapse;
    width: 100%;
    margin-top: 1rem;
    margin: 0 auto;
    /* border-top: 1px solid var(--color-border-table); */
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
    font-size: 1.2rem;
    font-weight: 800;
}

.table tr td {
    font-size: 1.1rem;
}

.table tbody tr {
    color: var(--color-body-table);
}

.table tbody tr:hover {
    /*     color: var(--color-text-table-hover); */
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

.table-actions button:active {
    transform: scale(0.9);
}

.table-actions button:focus {
    outline: none;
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

@media only screen and (max-width: 1024px) {
    .table th {
        font-size: 1.1rem;
    }

    .table tr td {
        font-size: 1rem;
    }

    .table-actions button * {
        font-size: 1rem;
    }
}

@media only screen and (max-width: 720px) {   
    .table th {
        font-size: 0.9rem;
    }

    .table tr td {
        font-size: 0.9rem;
    }

    .table-actions button * {
        font-size: 0.9rem;
    }
}
</style>