<template>
  <LoggedTemplateComp>
    <template #box-content>
      <BoxComp title="Dashboard do Acervo" class="container">
        <template #content>
          <p v-if="loading" role="status">Carregando estatísticas…</p>

          <div v-else-if="stats" class="dashboard-grid">
            <div class="kpi-row">
              <div class="kpi-card">
                <span class="kpi-label">Bancos de imagens</span>
                <strong class="kpi-value">{{ stats.totals.databases }}</strong>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Imagens armazenadas</span>
                <strong class="kpi-value">{{ stats.totals.images }}</strong>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Tipos de exame</span>
                <strong class="kpi-value">{{ stats.totals.examTypes }}</strong>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">Tipos de imagem</span>
                <strong class="kpi-value">{{ stats.totals.imageTypes }}</strong>
              </div>
              <div v-if="isAdmin" class="kpi-card">
                <span class="kpi-label">Usuários ativos</span>
                <strong class="kpi-value">{{ stats.totals.users ?? 0 }}</strong>
              </div>
              <div v-if="isAdmin" class="kpi-card">
                <span class="kpi-label">Solicitações pendentes</span>
                <strong class="kpi-value">{{
                  stats.totals.pendingSolicitations ?? 0
                }}</strong>
              </div>
              <div v-if="isAdmin" class="kpi-card">
                <span class="kpi-label">Armazenamento total</span>
                <strong class="kpi-value">{{
                  formatBytes(stats.totals.totalStorageBytes ?? 0)
                }}</strong>
              </div>
            </div>

            <div class="panels-row">
              <div class="panel">
                <h3>Bancos por tipo de exame</h3>
                <div
                  v-for="item in stats.databasesByExamType"
                  :key="item.id"
                  class="bar-item"
                >
                  <div class="bar-header">
                    <span>{{ item.name }}</span>
                    <strong>{{ item.count }}</strong>
                  </div>
                  <div class="bar-track">
                    <div
                      class="bar-fill"
                      :style="{ width: barPercent(item.count, maxExamCount) }"
                    ></div>
                  </div>
                </div>
                <p v-if="!stats.databasesByExamType.length" class="empty-note">
                  Nenhum tipo de exame cadastrado.
                </p>
              </div>

              <div class="panel">
                <h3>Bancos por tipo de imagem</h3>
                <div
                  v-for="item in stats.databasesByImageType"
                  :key="item.id"
                  class="bar-item"
                >
                  <div class="bar-header">
                    <span>{{ item.name }}</span>
                    <strong>{{ item.count }}</strong>
                  </div>
                  <div class="bar-track">
                    <div
                      class="bar-fill"
                      :style="{ width: barPercent(item.count, maxImageCount) }"
                    ></div>
                  </div>
                </div>
                <p v-if="!stats.databasesByImageType.length" class="empty-note">
                  Nenhum tipo de imagem cadastrado.
                </p>
              </div>
            </div>

            <div class="panels-row">
              <div class="panel">
                <h3>Bancos adicionados recentemente</h3>
                <table class="mini-table" v-if="stats.recentDatabases.length">
                  <thead>
                    <tr>
                      <th>Nome</th>
                      <th>Exame</th>
                      <th>Imagens</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="db in stats.recentDatabases" :key="db.id">
                      <td>{{ db.name }}</td>
                      <td>{{ db.examType?.name ?? '–' }}</td>
                      <td>{{ db.imageCount ?? 0 }}</td>
                    </tr>
                  </tbody>
                </table>
                <p v-else class="empty-note">Nenhum banco cadastrado ainda.</p>
              </div>

              <div class="panel">
                <h3>Minhas solicitações</h3>
                <div class="solicitation-summary">
                  <div class="summary-pill">
                    <span>Pendentes</span>
                    <strong>{{ stats.mySolicitations.pending }}</strong>
                  </div>
                  <div class="summary-pill">
                    <span>Aprovadas</span>
                    <strong>{{ stats.mySolicitations.accepted }}</strong>
                  </div>
                  <div class="summary-pill">
                    <span>Rejeitadas</span>
                    <strong>{{ stats.mySolicitations.rejected }}</strong>
                  </div>
                </div>
              </div>
            </div>

            <div v-if="isAdmin && stats.recentAuditLogs?.length" class="panel">
              <h3>Eventos recentes de auditoria</h3>
              <table class="mini-table">
                <thead>
                  <tr>
                    <th>Ação</th>
                    <th>Entidade</th>
                    <th>Usuário</th>
                    <th>Data</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="log in stats.recentAuditLogs" :key="log.id">
                    <td>{{ log.action }}</td>
                    <td>{{ log.entityType }}</td>
                    <td>{{ log.actorEmail ?? 'Sistema' }}</td>
                    <td>{{ new Date(log.createdAt).toLocaleString('pt-BR') }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </template>
      </BoxComp>
    </template>
  </LoggedTemplateComp>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import BoxComp from '@/components/BoxComp.vue';
import LoggedTemplateComp from '@/components/LoggedTemplateComp.vue';
import { api, reportApiError } from '@/helpers/api';
import { sessionUser } from '@/helpers/auth';
import type { DashboardStats } from '@/helpers/models';

const loading = ref(true);
const stats = ref<DashboardStats>();

const isAdmin = computed(() => sessionUser.value?.role === 'admin');

const maxExamCount = computed(() =>
  Math.max(1, ...(stats.value?.databasesByExamType.map((i) => i.count) ?? [1])),
);

const maxImageCount = computed(() =>
  Math.max(1, ...(stats.value?.databasesByImageType.map((i) => i.count) ?? [1])),
);

function barPercent(count: number, max: number) {
  return `${Math.round((count / max) * 100)}%`;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

onMounted(async () => {
  try {
    const { data } = await api.get<DashboardStats>('/dashboard/stats');
    stats.value = data;
  } catch (error) {
    reportApiError(error);
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.dashboard-grid {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.kpi-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 0.9rem;
}

.kpi-card {
  border: 1px solid var(--color-border-surface);
  border-top: 3px solid var(--color-primary);
  border-radius: var(--border-radius);
  padding: 0.95rem 1.05rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  background-color: var(--color-background);
}

.kpi-label {
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--color-text-muted);
}

.kpi-value {
  font-size: 1.65rem;
  font-weight: 700;
  color: var(--color-heading);
}

.panels-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.2rem;
}

.panel {
  border: 1px solid var(--color-border-surface);
  border-radius: var(--border-radius);
  padding: 1.1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  background-color: var(--color-background-box);
}

.panel h3 {
  margin: 0;
  color: var(--color-heading);
  font-size: 1.05rem;
  font-weight: 700;
}

.bar-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.bar-header {
  display: flex;
  justify-content: space-between;
  font-size: 0.92rem;
  color: var(--color-text-body);
}

.bar-track {
  width: 100%;
  height: 8px;
  background-color: var(--color-surface-subtle);
  border-radius: 999px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #0F766E, #14B8A6);
  border-radius: 999px;
}

.mini-table {
  border-collapse: collapse;
  width: 100%;
}

.mini-table th,
.mini-table td {
  text-align: left;
  padding: 0.5rem 0.45rem;
  border-bottom: 1px solid var(--color-border-table);
  color: var(--color-body-table);
  font-size: 0.92rem;
}

.mini-table th {
  color: var(--color-text-heading);
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.solicitation-summary {
  display: flex;
  justify-content: space-around;
  gap: 0.8rem;
  flex-wrap: wrap;
}

.summary-pill {
  flex: 1;
  min-width: 90px;
  background-color: var(--color-primary-soft);
  border: 1px solid rgba(15, 118, 110, 0.16);
  border-radius: var(--border-radius);
  padding: 0.85rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.3rem;
}

.summary-pill span {
  font-size: 0.85rem;
  color: var(--color-text-muted);
  font-weight: 600;
}

.summary-pill strong {
  font-size: 1.45rem;
  color: var(--color-primary);
}

.empty-note {
  margin: 0;
  color: var(--color-text-muted);
}
</style>
