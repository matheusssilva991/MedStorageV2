<template>
  <header class="header-container">
    <div class="header">
      <router-link :to="isLogged ? '/dashboard' : '/'" class="brand-link">
        <svg
          class="brand-mark"
          width="34"
          height="34"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
        >
          <rect width="36" height="36" rx="9" fill="#0F766E" />
          <path
            d="M18 8L27 12.5L18 17L9 12.5L18 8Z"
            fill="#CCFBF1"
          />
          <path
            d="M9 18L18 22.5L27 18"
            stroke="#5EEAD4"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M9 23.5L18 28L27 23.5"
            stroke="#99F6E4"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span class="brand-name">MedStorage</span>
        <span class="brand-badge">V2</span>
      </router-link>

      <nav v-if="!isLogged" class="public-nav" aria-label="Acesso público">
        <router-link
          to="/"
          class="nav-link"
          :class="{ 'nav-link-active': route.name === 'home' }"
        >
          Entrar
        </router-link>
        <router-link to="/register" class="nav-cta">
          <font-awesome-icon icon="fa-solid fa-user-plus" />
          <span>Solicitar acesso</span>
        </router-link>
      </nav>

      <div v-else-if="user" class="logged-actions">
        <span
          class="role-pill"
          :class="user.role === 'admin' ? 'role-admin' : 'role-user'"
        >
          {{ user.role === 'admin' ? 'Administrador' : 'Pesquisador' }}
        </span>

        <ButtonDropdownComp :text="user.name">
          <template #icon>
            <font-awesome-icon icon="fa-solid fa-circle-user" />
          </template>
          <template #dropdownItens>
            <li @click="isOpenEditProfileModal = true">
              Editar Perfil
            </li>
            <li @click="isOpenChangePasswordModal = true">
              Alterar senha
            </li>
            <li @click="logout">
              Sair
            </li>
          </template>
        </ButtonDropdownComp>
      </div>
    </div>

    <EditUserProfileModalComp
      v-if="user && isOpenEditProfileModal"
      :open="isOpenEditProfileModal"
      @close="isOpenEditProfileModal = false"
      :userId="user.id"
    />
    <ChangePasswordModalComp
      v-if="user && isOpenChangePasswordModal"
      :open="isOpenChangePasswordModal"
      @close="isOpenChangePasswordModal = false"
    />
  </header>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { library } from '@fortawesome/fontawesome-svg-core';
import { faCircleUser, faUserPlus } from '@fortawesome/free-solid-svg-icons';
import { sessionUser as user, signOut } from '@/helpers/auth';
import { toastSuccess } from '@/helpers/toast-messages';
import ButtonDropdownComp from './buttons/ButtonDropdownComp.vue';
import ChangePasswordModalComp from './modals/user/ChangePasswordModalComp.vue';
import EditUserProfileModalComp from './modals/user/EditUserProfileModalComp.vue';

library.add(faCircleUser, faUserPlus);

const route = useRoute();
const isLogged = computed(() => !!user.value);
const isOpenEditProfileModal = ref(false);
const isOpenChangePasswordModal = ref(false);

async function logout() {
  await signOut();
  isOpenEditProfileModal.value = false;
  isOpenChangePasswordModal.value = false;
  toastSuccess('Logout efetuado com sucesso!');
}
</script>

<style scoped>
.header-container {
  position: sticky;
  top: 0;
  z-index: 100;
  width: 100%;
  height: 68px;
  background-color: var(--color-background-header);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--color-border-surface);
  display: flex;
  justify-content: center;
}

.header {
  width: 100%;
  max-width: 1400px;
  padding: 0 1.5rem;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.brand-link {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  text-decoration: none;
  color: var(--color-heading);
}

.brand-mark {
  flex-shrink: 0;
  box-shadow: var(--shadow-sm);
  border-radius: 9px;
}

.brand-name {
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--color-heading);
}

.brand-badge {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 0.14rem 0.48rem;
  border-radius: 999px;
  background-color: var(--color-primary-soft);
  color: var(--color-primary);
  border: 1px solid rgba(15, 118, 110, 0.22);
}

.public-nav {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.nav-link {
  text-decoration: none;
  color: var(--color-text-body);
  font-weight: 600;
  font-size: 0.94rem;
  padding: 0.45rem 0.85rem;
  border-radius: var(--border-radius);
  transition: background-color 0.15s ease, color 0.15s ease;
}

.nav-link:hover,
.nav-link-active {
  color: var(--color-primary);
  background-color: var(--color-primary-soft);
}

.nav-cta {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  text-decoration: none;
  background-color: var(--color-primary);
  color: #ffffff;
  font-weight: 600;
  font-size: 0.92rem;
  padding: 0.48rem 0.95rem;
  border-radius: var(--border-radius);
  transition: background-color 0.15s ease;
}

.nav-cta:hover {
  background-color: var(--color-primary-hover);
}

.logged-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.role-pill {
  font-size: 0.78rem;
  font-weight: 700;
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
}

.role-admin {
  background-color: #FEF3C7;
  color: #92400E;
}

.role-user {
  background-color: var(--color-primary-soft);
  color: var(--color-primary);
}

@media only screen and (max-width: 640px) {
  .header {
    padding: 0 1rem;
  }

  .role-pill {
    display: none;
  }

  .nav-link {
    display: none;
  }
}
</style>
