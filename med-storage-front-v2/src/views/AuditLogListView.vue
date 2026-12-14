<template>
  <LoggedTemplateComp>
    <template #box-content>
      <BoxComp title="Trilha de Auditoria" class="container">
        <template #inputs>
          <InputComp
            type="text"
            placeholder="Buscar por e-mail ou entidade"
            v-model="search"
          >
            <template #icon>
              <font-awesome-icon icon="fa-solid fa-magnifying-glass" />
            </template>
          </InputComp>

          <SelectInputComp
            type="text"
            v-model="selectedAction"
            :options="actionOptions"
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
                <th>Data/Hora</th>
                <th>Ação</th>
                <th>Entidade</th>
                <th>Ator</th>
                <th>IP</th>
                <th>Detalhes</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="log in logs" :key="log.id">
                <td>{{ new Date(log.createdAt).toLocaleString('pt-BR') }}</td>
                <td>{{ log.action }}</td>
                <td>{{ log.entityType }}</td>
                <td>{{ log.actorEmail ?? 'Sistema' }}</td>
                <td>{{ log.ipAddress ?? '–' }}</td>
                <td class="table-actions">
                  <button
                    aria-label="Visualizar detalhes"
                    @click="openDetails(log)"
                  >
                    <font-awesome-icon icon="fa-solid fa-eye" />
                  </button>
                </td>
              </tr>
              <tr v-if="!loading && logs.length === 0">
                <td colspan="6">Nenhum evento de auditoria encontrado.</td>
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

  <ModalComp
    v-if="selectedLog"
    :open="!!selectedLog"
    title="Detalhes do evento de auditoria"
    @close="selectedLog = undefined"
  >
    <template #content>
      <div class="details-box">
        <p><strong>ID:</strong> {{ selectedLog.id }}</p>
        <p><strong>Ação:</strong> {{ selectedLog.action }}</p>
        <p><strong>Entidade:</strong> {{ selectedLog.entityType }} ({{ selectedLog.entityId ?? '–' }})</p>
        <p><strong>Ator:</strong> {{ selectedLog.actorEmail ?? 'Sistema' }}</p>
        <p><strong>IP:</strong> {{ selectedLog.ipAddress ?? '–' }}</p>
        <pre class="json-block">{{ JSON.stringify(selectedLog.details ?? {}, null, 2) }}</pre>
      </div>
    </template>
    <template #footer>
      <div class="modal-footer">
        <ButtonComp
          btn-class="btn-secondary"
          text="Fechar"
          @click="selectedLog = undefined"
        />
      </div>
    </template>
  </ModalComp>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { library } from '@fortawesome/fontawesome-svg-core';
import {
  faEye,
  faFilter,
  faMagnifyingGlass,
} from '@fortawesome/free-solid-svg-icons';
import BoxComp from '@/components/BoxComp.vue';
import LoggedTemplateComp from '@/components/LoggedTemplateComp.vue';
import ButtonComp from '@/components/buttons/ButtonComp.vue';
import InputComp from '@/components/inputs/InputComp.vue';
import SelectInputComp from '@/components/inputs/SelectInputComp.vue';
import ModalComp from '@/components/modals/ModalComp.vue';
import type { AuditLog } from '@/helpers/models';
import { usePagedList } from '@/helpers/pagination';

library.add(faEye, faMagnifyingGlass, faFilter);

const search = ref('');
const selectedLog = ref<AuditLog>();

const actionOptions = [
  { id: 'all', value: 'Todas as ações' },
  { id: 'LOGIN_SUCCESS', value: 'Login realizado' },
  { id: 'LOGIN_FAILED', value: 'Login falhou' },
  { id: 'PASSWORD_CHANGED', value: 'Senha alterada' },
  { id: 'USER_CREATED', value: 'Usuário criado' },
  { id: 'USER_ROLE_CHANGED', value: 'Cargo alterado' },
  { id: 'USER_DELETED', value: 'Usuário excluído' },
  { id: 'DATABASE_CREATED', value: 'Banco criado' },
  { id: 'IMAGE_UPLOADED', value: 'Imagem enviada' },
  { id: 'SOLICITATION_APPROVED', value: 'Solicitação aprovada' },
  { id: 'SOLICITATION_REJECTED', value: 'Solicitação rejeitada' },
];
const selectedAction = ref(actionOptions[0]);

const {
  items: logs,
  hasPrevious,
  hasNext,
  loading,
  previous,
  next,
} = usePagedList<AuditLog>(
  '/audit-logs',
  () => ({
    search: search.value.trim() || undefined,
    action:
      selectedAction.value?.id === 'all'
        ? undefined
        : selectedAction.value?.id,
  }),
  15,
);

function openDetails(log: AuditLog) {
  selectedLog.value = log;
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
  font-size: 1.05rem;
  font-weight: 800;
}

.table tr td {
  font-size: 0.95rem;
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

.details-box {
  width: 480px;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  color: var(--color-text-input);
}

.details-box p {
  margin: 0;
}

.json-block {
  background-color: var(--color-background);
  padding: 0.8rem;
  border-radius: var(--border-radius);
  overflow-x: auto;
  max-height: 240px;
}

.modal-footer {
  margin-top: 1rem;
  width: 100%;
  display: flex;
  justify-content: flex-end;
}

.modal-footer button {
  width: fit-content;
}
</style>
