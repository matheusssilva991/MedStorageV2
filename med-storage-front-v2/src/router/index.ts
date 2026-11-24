import { createRouter, createWebHistory } from 'vue-router';
import { watch } from 'vue';
import { reportApiError } from '@/helpers/api';
import { loadSession, sessionUser } from '@/helpers/auth';
import HomeView from '../views/HomeView.vue';

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        { path: '/', name: 'home', component: HomeView },
        { path: '/register', name: 'register', component: () => import('../views/RegisterView.vue') },
        { path: '/databases', name: 'databases', meta: { auth: true }, component: () => import('../views/DatabaseListView.vue') },
        { path: '/image-types', name: 'image-types', meta: { auth: true }, component: () => import('../views/ImageTypeListView.vue') },
        { path: '/solicitations', name: 'solicitations', meta: { auth: true, admin: true }, component: () => import('../views/SolicitationListView.vue') },
        { path: '/users', name: 'users', meta: { auth: true, admin: true }, component: () => import('../views/UserListView.vue') },
        { path: '/images', name: 'images', meta: { auth: true }, component: () => import('../views/ImageListView.vue') },
    ],
});

router.beforeEach(async (to) => {
    if (!to.meta.auth) return;
    try {
        const user = await loadSession();
        if (!user) return { name: 'home' };
        if (to.meta.admin && user.role !== 'admin') return { name: 'databases' };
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
