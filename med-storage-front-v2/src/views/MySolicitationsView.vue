<template>
  <LoggedTemplateComp>
    <template #box-content>
      <BoxComp title="Minhas solicitações" class="container">
        <template #button>
          <ButtonComp
            btn-class="btn-primary"
            text="Solicitar banco"
            @click="isOpenCreateModal = true"
          >
            <template #icon>
              <font-awesome-icon icon="fa-solid fa-plus" />
            </template>
          </ButtonComp>
        </template>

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
                <th>Banco solicitado</th>
                <th>Status</th>
                <th>Data</th>
                <th>Justificativa / Observação</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in solicitations" :key="item.id">
                <td>{{ item.data.name }}</td>
                <td>{{ statusLabels[item.status] }}</td>
                <td>{{ formatDate(item.createdAt) }}</td>
                <td>{{ item.reviewNote || '–' }}</td>
                <td class="table-actions">
                  <button
                    aria-label="Visualizar"
                    @click="openViewModal(item.id)"
                  >
                    <font-awesome-icon icon="fa-solid fa-eye" />
                  </button>
                </td>
              </tr>
              <tr v-if="!loading && solicitations.length === 0">
                <td colspan="5">Nenhuma solicitação encontrada.</td>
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

  <CreateDatabaseSolicitationModalComp
    v-if="isOpenCreateModal"
    :open="isOpenCreateModal"
    @close="closeCreateModal"
  />

  <ViewDatabaseSolicitationModalComp
    v-if="isOpenViewModal"
    :open="isOpenViewModal"
    :solicitationId="selectedId"
    @close="closeViewModal"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { library } from '@fortawesome/fontawesome-svg-core';
import {
  faEye,
  faFilter,
  faMagnifyingGlass,
  faPlus,
} from '@fortawesome/free-solid-svg-icons';
import BoxComp from '@/components/BoxComp.vue';
import LoggedTemplateComp from '@/components/LoggedTemplateComp.vue';
import ButtonComp from '@/components/buttons/ButtonComp.vue';
import InputComp from '@/components/inputs/InputComp.vue';
import SelectInputComp from '@/components/inputs/SelectInputComp.vue';
import CreateDatabaseSolicitationModalComp from '@/components/modals/database/CreateDatabaseSolicitationModalComp.vue';
import ViewDatabaseSolicitationModalComp from '@/components/modals/solicitation/ViewDatabaseSolicitationModalComp.vue';
import type { Solicitation } from '@/helpers/models';
import { usePagedList } from '@/helpers/pagination';

library.add(faPlus, faEye, faMagnifyingGlass, faFilter);

const isOpenCreateModal = ref(false);
const isOpenViewModal = ref(false);
const selectedId = ref('');
const search = ref('');
const optionTypes = [
  { id: 'all', value: 'Todos os status' },
  { id: 'pending', value: 'Pendente', filter: 'pending' },
  { id: 'accepted', value: 'Aprovada', filter: 'accepted' },
  { id: 'rejected', value: 'Rejeitada', filter: 'rejected' },
];
const filter = ref(optionTypes[0]);

const statusLabels = {
  pending: 'Pendente',
  accepted: 'Aprovada',
  rejected: 'Rejeitada',
};

const {
  items: solicitations,
  hasPrevious,
  hasNext,
  loading,
  refresh,
  previous,
  next,
} = usePagedList<Solicitation>('/solicitations/mine', () => ({
  name: search.value.trim() || undefined,
  status: filter.value?.filter,
}));

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR');
}

function openViewModal(id: string) {
  selectedId.value = id;
  isOpenViewModal.value = true;
}

function closeViewModal() {
  isOpenViewModal.value = false;
  selectedId.value = '';
}

async function closeCreateModal() {
  isOpenCreateModal.value = false;
  await refresh();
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
