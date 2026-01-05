import 'vue3-toastify/dist/index.css';
import './assets/css/main.css';

import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import { createApp } from 'vue';
import Vue3Toasity, { type ToastContainerOptions } from 'vue3-toastify';
import App from './App.vue';
import router from './router';

/**
 * Configuração e inicialização da aplicação Vue 3
 *
 * Configura:
 * - Componente FontAwesome para ícones
 * - Sistema de notificações toast
 * - Roteamento da aplicação
 */
const app = createApp(App)
  // Registra o componente FontAwesome globalmente
  .component('font-awesome-icon', FontAwesomeIcon)
  // Configura o sistema de notificações toast
  .use(
    Vue3Toasity,
    {
      autoClose: 3000,          // Fecha automaticamente após 3 segundos
      position: 'top-right',    // Posição das notificações
    } as ToastContainerOptions
  );

// Configura o sistema de rotas
app.use(router)

// Monta a aplicação no elemento DOM
app.mount('#app')
