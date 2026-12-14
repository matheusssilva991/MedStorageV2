<template>
  <nav class="navside-container">
    <router-link
      v-for="item in visibleItems"
      :key="item.route"
      :to="item.route"
      :class="{ 'navside-item': true, active: route.path === item.route }"
    >
      <font-awesome-icon :icon="item.icon" />
      {{ item.text }}
    </router-link>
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

const allItems = [
  {
    icon: 'fa-solid fa-chart-column',
    text: 'Dashboard',
    route: '/dashboard',
    adminOnly: false,
  },
  {
    icon: 'fa-solid fa-database',
    text: 'Bancos de imagens',
    route: '/databases',
    adminOnly: false,
  },
  {
    icon: 'fa-solid fa-images',
    text: 'Imagens',
    route: '/images',
    adminOnly: false,
  },
  {
    icon: 'fa-solid fa-stethoscope',
    text: 'Tipos de exame',
    route: '/exam-types',
    adminOnly: false,
  },
  {
    icon: 'fa-solid fa-file-image',
    text: 'Tipos de imagem',
    route: '/image-types',
    adminOnly: false,
  },
  {
    icon: 'fa-solid fa-clipboard-list',
    text: 'Minhas solicitações',
    route: '/my-solicitations',
    adminOnly: false,
  },
  {
    icon: 'fa-solid fa-envelopes-bulk',
    text: 'Solicitações',
    route: '/solicitations',
    adminOnly: true,
  },
  {
    icon: 'fa-solid fa-user-group',
    text: 'Usuários',
    route: '/users',
    adminOnly: true,
  },
  {
    icon: 'fa-solid fa-shield-halved',
    text: 'Auditoria',
    route: '/audit-logs',
    adminOnly: true,
  },
];

const visibleItems = computed(() =>
  allItems.filter((item) => !item.adminOnly || user.value?.role === 'admin'),
);
</script>

<style scoped>
.navside-container {
  width: 100%;
  min-width: fit-content;
  height: 100%;
  background-color: var(--color-background-navside);
  border-radius: var(--border-radius);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 0.5rem;
  padding: 1.3rem;
  box-shadow: rgba(0, 0, 0, 0.16) 0px 3px 6px, rgba(0, 0, 0, 0.23) 0px 3px 6px;
  font-size: 1rem;
}

.navside-item {
  width: 100%;
  height: fit-content;
  display: flex;
  border: 1px solid var(--color-border-navside);
  border-top: none;
  align-items: center;
  justify-content: flex-start;
  transition: background-color 0.2s;
  text-decoration: none;
  color: var(--color-text);
  font-size: 1em;
  gap: 0.7rem;
  padding: 0.5rem 0.7rem;
  font-weight: 600;
}

.navside-item:hover {
  background-color: var(--color-background-navside-hover);
  border-radius: 0.3rem;
  cursor: pointer;
  color: var(--color-text-navside-hover);
  transform: scale(0.97);
}

.active {
  background-color: var(--color-background-navside-hover);
  border-radius: 0.3rem;
  color: var(--color-text-navside-hover);
  transform: scale(0.97);
  cursor: default;
}

@media screen and (max-width: 1024px) {
  .navside-container {
    font-size: 0.9rem;
  }
}

@media screen and (max-width: 768px) {
  .navside-container {
    flex-direction: row;
    flex-wrap: wrap;
    width: 100%;
    height: fit-content;
    font-size: 0.8rem;
  }

  .navside-item {
    flex-wrap: wrap;
    width: fit-content;
  }
}
</style>
