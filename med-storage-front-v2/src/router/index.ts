import { createRouter, createWebHistory } from 'vue-router';
import { watch } from 'vue';
import { reportApiError } from '@/helpers/api';
import { loadSession, sessionUser } from '@/helpers/auth';
import HomeView from '../views/HomeView.vue';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/RegisterView.vue'),
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      meta: { auth: true },
      component: () => import('../views/DashboardView.vue'),
    },
    {
      path: '/databases',
      name: 'databases',
      meta: { auth: true },
      component: () => import('../views/DatabaseListView.vue'),
    },
    {
      path: '/images',
      name: 'images',
      meta: { auth: true },
      component: () => import('../views/ImageListView.vue'),
    },
    {
      path: '/exam-types',
      name: 'exam-types',
      meta: { auth: true },
      component: () => import('../views/ExamTypeListView.vue'),
    },
    {
      path: '/image-types',
      name: 'image-types',
      meta: { auth: true },
      component: () => import('../views/ImageTypeListView.vue'),
    },
    {
      path: '/my-solicitations',
      name: 'my-solicitations',
      meta: { auth: true },
      component: () => import('../views/MySolicitationsView.vue'),
    },
    {
      path: '/solicitations',
      name: 'solicitations',
      meta: { auth: true, admin: true },
      component: () => import('../views/SolicitationListView.vue'),
    },
    {
      path: '/users',
      name: 'users',
      meta: { auth: true, admin: true },
      component: () => import('../views/UserListView.vue'),
    },
    {
      path: '/audit-logs',
      name: 'audit-logs',
      meta: { auth: true, admin: true },
      component: () => import('../views/AuditLogListView.vue'),
    },
  ],
});

router.beforeEach(async (to) => {
  if (!to.meta.auth) return;
  try {
    const user = await loadSession();
    if (!user) return { name: 'home' };
    if (to.meta.admin && user.role !== 'admin') return { name: 'dashboard' };
  } catch (error) {
    reportApiError(error);
    return { name: 'home' };
  }
});

watch(sessionUser, (user, previous) => {
  if (previous && !user && router.currentRoute.value.meta.auth) {
    void router.replace({ name: 'home' });
  }
});

export default router;
