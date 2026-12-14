<template>
  <nav class="navside-container" aria-label="Menu principal">
    <div class="nav-section">
      <span class="nav-section-label">Acervo & Pesquisa</span>
      <router-link
        v-for="item in researchItems"
        :key="item.route"
        :to="item.route"
        :class="{ 'navside-item': true, active: route.path === item.route }"
      >
        <span class="nav-icon">
          <font-awesome-icon :icon="item.icon" />
        </span>
        <span>{{ item.text }}</span>
      </router-link>
    </div>

    <div v-if="isAdmin" class="nav-section">
      <span class="nav-section-label">Administração</span>
      <router-link
        v-for="item in adminItems"
        :key="item.route"
        :to="item.route"
        :class="{ 'navside-item': true, active: route.path === item.route }"
      >
        <span class="nav-icon">
          <font-awesome-icon :icon="item.icon" />
        </span>
        <span>{{ item.text }}</span>
      </router-link>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { library } from '@fortawesome/fontawesome-svg-core';
import {
  faChartColumn,
  faClipboardList,
  faDatabase,
  faEnvelopesBulk,
  faFileImage,
  faImages,
  faShieldHalved,
  faStethoscope,
  faUserGroup,
} from '@fortawesome/free-solid-svg-icons';
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { sessionUser as user } from '@/helpers/auth';

library.add(
  faChartColumn,
  faDatabase,
  faImages,
  faStethoscope,
  faFileImage,
  faClipboardList,
  faUserGroup,
  faEnvelopesBulk,
  faShieldHalved,
);

const route = useRoute();
const isAdmin = computed(() => user.value?.role === 'admin');

const researchItems = [
  {
    icon: 'fa-solid fa-chart-column',
    text: 'Dashboard',
    route: '/dashboard',
  },
  {
    icon: 'fa-solid fa-database',
    text: 'Bancos de imagens',
    route: '/databases',
  },
  {
    icon: 'fa-solid fa-images',
    text: 'Imagens médicas',
    route: '/images',
  },
  {
    icon: 'fa-solid fa-stethoscope',
    text: 'Tipos de exame',
    route: '/exam-types',
  },
  {
    icon: 'fa-solid fa-file-image',
    text: 'Tipos de imagem',
    route: '/image-types',
  },
  {
    icon: 'fa-solid fa-clipboard-list',
    text: 'Minhas solicitações',
    route: '/my-solicitations',
  },
];

const adminItems = [
  {
    icon: 'fa-solid fa-envelopes-bulk',
    text: 'Solicitações',
    route: '/solicitations',
  },
  {
    icon: 'fa-solid fa-user-group',
    text: 'Usuários',
    route: '/users',
  },
  {
    icon: 'fa-solid fa-shield-halved',
    text: 'Auditoria',
    route: '/audit-logs',
  },
];
</script>

<style scoped>
.navside-container {
  width: 100%;
  background-color: var(--color-background-navside);
  border: 1px solid var(--color-border-navside);
  border-radius: var(--border-radius-lg);
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
  padding: 1.1rem 0.9rem;
  box-shadow: var(--shadow-md);
}

.nav-section {
  display: flex;
  flex-direction: column;
  gap: 0.28rem;
}

.nav-section-label {
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-text-muted);
  padding: 0 0.65rem 0.25rem;
}

.navside-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.58rem 0.75rem;
  border-radius: var(--border-radius);
  border-left: 3px solid transparent;
  text-decoration: none;
  color: var(--color-text-body);
  font-size: 0.94rem;
  font-weight: 500;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.nav-icon {
  width: 18px;
  display: inline-flex;
  justify-content: center;
  color: var(--color-text-muted);
  transition: color 0.15s ease;
}

.navside-item:hover {
  background-color: var(--color-surface-subtle);
  color: var(--color-heading);
}

.navside-item:hover .nav-icon {
  color: var(--color-primary);
}

.active {
  background-color: var(--color-primary-soft);
  color: var(--color-primary);
  font-weight: 600;
  border-left-color: var(--color-primary);
}

.active .nav-icon {
  color: var(--color-primary);
}

@media screen and (max-width: 960px) {
  .navside-container {
    flex-direction: row;
    flex-wrap: wrap;
    gap: 0.75rem;
    padding: 0.85rem;
  }

  .nav-section {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem;
  }

  .nav-section-label {
    width: 100%;
  }

  .navside-item {
    width: fit-content;
    border-left: none;
    border-bottom: 2px solid transparent;
    padding: 0.45rem 0.7rem;
  }

  .active {
    border-bottom-color: var(--color-primary);
  }
}
</style>
