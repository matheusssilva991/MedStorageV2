import { isAxiosError } from 'axios';
import { readonly, shallowRef } from 'vue';
import { api } from './api';
import type { User } from './models';

const user = shallowRef<User>();
export const sessionUser = readonly(user);

let checkedToken: string | undefined;
let pendingSession: { token: string; request: Promise<User | undefined> } | undefined;

export function signOut() {
    localStorage.removeItem('token');
    checkedToken = undefined;
    pendingSession = undefined;
    user.value = undefined;
}

api.interceptors.response.use(undefined, (error: unknown) => {
    if (isAxiosError(error) && error.response?.status === 401 && error.config?.url !== '/login') {
        const token = localStorage.getItem('token');
        if (token && error.config?.headers.get('Authorization') === `Bearer ${token}`) signOut();
    }
    return Promise.reject(error);
});

export function loadSession(): Promise<User | undefined> {
    const token = localStorage.getItem('token');
    if (!token) return Promise.resolve(undefined);
    if (token === checkedToken) return Promise.resolve(user.value);
    if (pendingSession?.token === token) return pendingSession.request;

    const request = api.get<{ user: User }>('/me').then(({ data }) => {
        if (localStorage.getItem('token') !== token) return undefined;
        user.value = data.user;
        checkedToken = token;
        return data.user;
    }).catch((error: unknown) => {
        if (isAxiosError(error) && error.response?.status === 401) return undefined;
        throw error;
    }).finally(() => {
        if (pendingSession?.request === request) pendingSession = undefined;
    });

    pendingSession = { token, request };
    return request;
}

export async function signIn(email: string, password: string) {
    const { data } = await api.post<{ accessToken: string }>('/login', { email, password });
    localStorage.setItem('token', data.accessToken);
    return loadSession();
}

export function updateSessionUser(profile: User) {
    if (user.value?._id === profile._id) user.value = profile;
}
