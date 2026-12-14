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
                <th>Solicitante</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="solicitation in processedSolicitations" :key="solicitation.id">
                <td>{{ solicitation.data.name }}</td>
                <td>{{ solicitation.statusLabel }}</td>
                <td>{{ solicitation.typeLabel }}</td>
                <td>{{ solicitation.requester?.name ?? 'Cadastro público' }}</td>
                <td class="table-actions">
                  <button
                    v-if="solicitation.type === 'newUser'"
                    aria-label="Visualizar"
                    @click="openViewUserModal(solicitation.id)"
                  >
                    <font-awesome-icon icon="fa-solid fa-eye" />
                  </button>
                  <button
                    v-else
                    aria-label="Visualizar"
                    @click="openViewDatabaseModal(solicitation.id)"
                  >
                    <font-awesome-icon icon="fa-solid fa-eye" />
                  </button>
                  <button
                    v-if="solicitation.status === 'pending'"
                    aria-label="Aprovar"
                    @click="openAcceptConfirmDialog(solicitation.id)"
                  >
                    <font-awesome-icon icon="fa-solid fa-check" />
                  </button>
                  <button
                    v-if="solicitation.status === 'pending'"
                    aria-label="Rejeitar"
                    @click="openRejectModal(solicitation.id)"
                  >
                    <font-awesome-icon icon="fa-solid fa-xmark" />
                  </button>
                </td>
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

  <ViewUserSolicitationModalComp
    v-if="isOpenViewUserModal"
    :open="isOpenViewUserModal"
    @close="closeViewUserModal"
    :solicitationId="solicitationId"
  />

  <ViewDatabaseSolicitationModalComp
    v-if="isOpenViewDatabaseModal"
    :open="isOpenViewDatabaseModal"
    @close="closeViewDatabaseModal"
    :solicitationId="solicitationId"
  />

  <RejectSolicitationModalComp
    v-if="isOpenRejectModal"
    :open="isOpenRejectModal"
    :solicitationId="solicitationId"
    @close="closeRejectModal"
    @rejected="refresh"
  />

  <ConfirmDialogComp
    v-if="isOpenAcceptConfirmDialog"
    :open="isOpenAcceptConfirmDialog"
    title="Confirmar"
    @close="closeAcceptConfirmDialog"
    :reject-function="closeAcceptConfirmDialog"
    :accept-function="acceptSolicitation"
    message="Deseja realmente aceitar essa solicitação?"
  >
    <template #icon>
      <font-awesome-icon icon="fa-solid fa-triangle-exclamation" />
    </template>
  </ConfirmDialogComp>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { library } from '@fortawesome/fontawesome-svg-core';
import {
  faCheck,
  faEye,
  faFilter,
  faMagnifyingGlass,
  faTriangleExclamation,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import BoxComp from '@/components/BoxComp.vue';
import LoggedTemplateComp from '@/components/LoggedTemplateComp.vue';
import ButtonComp from '@/components/buttons/ButtonComp.vue';
import ConfirmDialogComp from '@/components/confirmDialog/ConfirmDialogComp.vue';
import InputComp from '@/components/inputs/InputComp.vue';
import SelectInputComp from '@/components/inputs/SelectInputComp.vue';
import RejectSolicitationModalComp from '@/components/modals/solicitation/RejectSolicitationModalComp.vue';
import ViewDatabaseSolicitationModalComp from '@/components/modals/solicitation/ViewDatabaseSolicitationModalComp.vue';
import ViewUserSolicitationModalComp from '@/components/modals/solicitation/ViewUserSolicitationModalComp.vue';
import { api, reportApiError } from '@/helpers/api';
import type { Solicitation } from '@/helpers/models';
import { usePagedList } from '@/helpers/pagination';
import { toastSuccess } from '@/helpers/toast-messages';

library.add(
  faEye,
  faMagnifyingGlass,
  faFilter,
  faCheck,
  faXmark,
  faTriangleExclamation,
);

const isOpenViewUserModal = ref(false);
const isOpenViewDatabaseModal = ref(false);
const isOpenAcceptConfirmDialog = ref(false);
const isOpenRejectModal = ref(false);
const solicitationId = ref('');
const search = ref('');
const optionTypes = [
  { id: 'all', value: 'Todos os status' },
  { id: 'pending', value: 'Pendente', filter: 'pending' },
  { id: 'accepted', value: 'Aprovada', filter: 'accepted' },
  { id: 'rejected', value: 'Rejeitada', filter: 'rejected' },
];
const filter = ref(optionTypes[0]);

const {
  items: solicitations,
  hasPrevious,
  hasNext,
  loading,
  refresh,
  previous,
  next,
} = usePagedList<Solicitation>('/solicitations', () => ({
  name: search.value.trim() || undefined,
  status: filter.value?.filter,
}));

const openViewUserModal = (id: string) => {
  solicitationId.value = id;
  isOpenViewUserModal.value = true;
};

const closeViewUserModal = () => {
  isOpenViewUserModal.value = false;
  solicitationId.value = '';
};

const openViewDatabaseModal = (id: string) => {
  solicitationId.value = id;
  isOpenViewDatabaseModal.value = true;
};

const closeViewDatabaseModal = () => {
  isOpenViewDatabaseModal.value = false;
  solicitationId.value = '';
};

const openAcceptConfirmDialog = (id: string) => {
  solicitationId.value = id;
  isOpenAcceptConfirmDialog.value = true;
};

const closeAcceptConfirmDialog = () => {
  isOpenAcceptConfirmDialog.value = false;
  solicitationId.value = '';
};

const openRejectModal = (id: string) => {
  solicitationId.value = id;
  isOpenRejectModal.value = true;
};

const closeRejectModal = () => {
  isOpenRejectModal.value = false;
  solicitationId.value = '';
};

async function acceptSolicitation() {
  if (!solicitationId.value) return;

  try {
    await api.post(`/solicitations/${solicitationId.value}/approve`, {});
    toastSuccess('Solicitação aprovada com sucesso!');
    closeAcceptConfirmDialog();
    await refresh();
  } catch (error) {
    reportApiError(error);
  }
}

const statuses = {
  pending: 'Pendente',
  accepted: 'Aprovada',
  rejected: 'Rejeitada',
};

const processedSolicitations = computed(() =>
  solicitations.value.map((item) => ({
    ...item,
    typeLabel: item.type === 'newUser' ? 'Novo usuário' : 'Novo banco de imagens',
    statusLabel: statuses[item.status],
  })),
);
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
