<template>
    <LoggedTemplateComp>
        <template #box-content>
            <BoxComp title="Solicitações" class="container">
                <template #inputs>
                    <InputComp type="text" placeholder="Buscar por nome" v-model="search">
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
                                <th>Status</th>
                                <th>Tipo de solicitação</th>
                                <th>Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="solicitation in processedSolicitations" :key="solicitation._id">
                                <td>{{ solicitation.data.name }}</td>
                                <td>{{ solicitation.status }}</td>
                                <td>{{ solicitation.type }}</td>
                                <td class="table-actions">
                                    <button v-if="solicitation.type === 'Novo usuário'" aria-label="Visualizar"
                                        @click="openViewUserModal(solicitation._id)">
                                        <font-awesome-icon icon="fa-solid fa-eye" />
                                    </button>
                                    <button v-else aria-label="Visualizar" @click="openViewDatabaseModal(solicitation._id)">
                                        <font-awesome-icon icon="fa-solid fa-eye" />
                                    </button>
                                    <button v-if="solicitation.status === 'Pendente'" aria-label="Confirmar"
                                        @click="openAcceptConfirmDialog(solicitation._id)">
                                        <font-awesome-icon icon="fa-solid fa-check" />
                                    </button>
                                    <button v-if="solicitation.status === 'Pendente'" aria-label="Excluir"
                                        @click="openRejectConfirmDialog(solicitation._id)">
                                        <font-awesome-icon icon="fa-solid fa-xmark" />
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
    <ViewUserSolicitationModalComp v-if="isOpenViewUserModal" :open="isOpenViewUserModal" @close="closeViewUserModal"
        :solicitationId="solicitationId" />

    <ViewDatabaseSolicitationModalComp v-if="isOpenViewDatabaseModal" :open="isOpenViewDatabaseModal"
        @close="closeViewDatabaseModal" :solicitationId="solicitationId" />

    <ConfirmDialogComp v-if="isOpenAcceptConfirmDialog" :open="isOpenAcceptConfirmDialog" title="Confirmar"
        @close="closeAcceptConfirmDialog"
        :reject-function="closeAcceptConfirmDialog"
        :accept-function="acceptSolicitation"
        message="Deseja realmente aceitar essa solicitação?">
        <template #icon>
            <font-awesome-icon icon="fa-solid fa-triangle-exclamation" />
        </template>
    </ConfirmDialogComp>
    <ConfirmDialogComp v-if="isOpenRejectConfirmDialog" :open="isOpenRejectConfirmDialog" title="Confirmar"
        @close="closeRejectConfirmDialog"
        :reject-function="closeRejectConfirmDialog"
        :accept-function="rejectSolicitation"
        message="Deseja realmente recusar essa solicitação"
        accept-class="btn-danger">
        <template #icon>
            <font-awesome-icon icon="fa-solid fa-circle-exclamation" />
        </template>
    </ConfirmDialogComp>
</template>

<script setup lang="ts">
import BoxComp from '@/components/BoxComp.vue';
import LoggedTemplateComp from '@/components/LoggedTemplateComp.vue';
import ButtonComp from '@/components/buttons/ButtonComp.vue';
import InputComp from '@/components/inputs/InputComp.vue';
import SelectInputComp from '@/components/inputs/SelectInputComp.vue';
import ViewDatabaseSolicitationModalComp from '@/components/modals/solicitation/ViewDatabaseSolicitationModalComp.vue';
import ViewUserSolicitationModalComp from '@/components/modals/solicitation/ViewUserSolicitationModalComp.vue';
import { api, reportApiError } from '@/helpers/api';
import { usePagedList } from '@/helpers/pagination';
import { library } from '@fortawesome/fontawesome-svg-core';
import { faCheck, faEye, faFilter, faMagnifyingGlass, faPenToSquare, faXmark, faTriangleExclamation, faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { computed, ref } from 'vue';
import ConfirmDialogComp from '@/components/confirmDialog/ConfirmDialogComp.vue';

import type { Solicitation } from '@/helpers/models';

library.add(faEye, faPenToSquare, faMagnifyingGlass, faFilter, faCheck, faXmark, faTriangleExclamation, faCircleExclamation);

const isOpenViewUserModal = ref(false);
const isOpenViewDatabaseModal = ref(false);
const isOpenAcceptConfirmDialog = ref(false);
const isOpenRejectConfirmDialog = ref(false);
const solicitationId = ref('');
const search = ref('');
const optionTypes = [
    { _id: 'all', value: 'Todos os status' },
    { _id: 'pending', value: 'Pendente', filter: 'pending' },
    { _id: 'accepted', value: 'Aprovada', filter: 'accepted' },
    { _id: 'rejected', value: 'Rejeitada', filter: 'rejected' },
];
const filter = ref(optionTypes[0]);
const { items: solicitations, page, hasNext, loading, refresh, previous, next } =
    usePagedList<Solicitation>('/solicitations', () => ({
        name: search.value.trim() || undefined,
        status: filter.value?.filter,
    }));

const openViewUserModal = (id: string) => {
    isOpenViewUserModal.value = !isOpenViewUserModal.value;
    solicitationId.value = id;
};

const closeViewUserModal = () => {
    isOpenViewUserModal.value = !isOpenViewUserModal.value;
    solicitationId.value = '';
};

const openViewDatabaseModal = (id: string) => {
    isOpenViewDatabaseModal.value = !isOpenViewDatabaseModal.value;
    solicitationId.value = id;
};

const closeViewDatabaseModal = () => {
    isOpenViewDatabaseModal.value = !isOpenViewDatabaseModal.value;
    solicitationId.value = '';
};

const openAcceptConfirmDialog = (id: string) => {
    solicitationId.value = id;
    isOpenAcceptConfirmDialog.value = !isOpenAcceptConfirmDialog.value;
};

const openRejectConfirmDialog = (id: string) => {
    solicitationId.value = id;
    isOpenRejectConfirmDialog.value = !isOpenRejectConfirmDialog.value;
};

const closeAcceptConfirmDialog = () => {
    isOpenAcceptConfirmDialog.value = !isOpenAcceptConfirmDialog.value;
    solicitationId.value = '';
};

const closeRejectConfirmDialog = () => {
    isOpenRejectConfirmDialog.value = !isOpenRejectConfirmDialog.value;
    solicitationId.value = '';
};

async function acceptSolicitation() {
    const item = solicitations.value.find(({ _id }) => _id === solicitationId.value);
    if (!item) return;

    try {
        const endpoint = item.type === 'newUser' ? '/user-by-solicitation' : '/database-by-solicitation';
        await api.post(endpoint, { solicitationId: item._id });
        closeAcceptConfirmDialog();
        await refresh();
    } catch (error) {
        reportApiError(error);
    }
}

async function rejectSolicitation() {
    try {
        await api.patch(`/solicitation/${solicitationId.value}`, { status: 'rejected' });
        closeRejectConfirmDialog();
        await refresh();
    } catch (error) {
        reportApiError(error);
    }
}

const statuses = { pending: 'Pendente', accepted: 'Aprovada', rejected: 'Rejeitada' };
const processedSolicitations = computed(() => solicitations.value.map((item) => ({
    ...item,
    type: item.type === 'newUser' ? 'Novo usuário' : 'Novo banco de imagens',
    status: statuses[item.status],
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