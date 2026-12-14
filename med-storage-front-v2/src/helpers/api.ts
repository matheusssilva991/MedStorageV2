import axios, { type InternalAxiosRequestConfig } from 'axios';
import type { User } from './models';
import { toastError } from './toast-messages';

let accessToken: string | undefined;
let refreshPromise: Promise<string | undefined> | undefined;
let onSessionUpdate: ((user: User | undefined) => void) | undefined;

export function setAccessToken(token: string | undefined) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export function registerSessionHandler(handler: (user: User | undefined) => void) {
  onSessionUpdate = handler;
}

export const api = axios.create({
  baseURL: '/api',
  timeout: 15_000,
  withCredentials: true,
});

api.interceptors.request.use((request) => {
  if (accessToken) {
    request.headers.set('Authorization', `Bearer ${accessToken}`);
  }
  return request;
});

const AUTH_BYPASS_ROUTES = ['/auth/login', '/auth/refresh', '/auth/logout'];

export async function refreshAccessToken(): Promise<string | undefined> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = axios
    .post<{ accessToken: string; user: User }>('/api/auth/refresh', undefined, {
      withCredentials: true,
      timeout: 15_000,
    })
    .then(({ data }) => {
      accessToken = data.accessToken;
      onSessionUpdate?.(data.user);
      return data.accessToken;
    })
    .catch(() => {
      accessToken = undefined;
      onSessionUpdate?.(undefined);
      return undefined;
    })
    .finally(() => {
      refreshPromise = undefined;
    });

  return refreshPromise;
}

api.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error) || !error.config || error.response?.status !== 401) {
    return Promise.reject(error);
  }

  const requestConfig = error.config as InternalAxiosRequestConfig & {
    _retry?: boolean;
  };
  const url = requestConfig.url ?? '';

  if (requestConfig._retry || AUTH_BYPASS_ROUTES.some((route) => url.includes(route))) {
    return Promise.reject(error);
  }

  requestConfig._retry = true;
  const newToken = await refreshAccessToken();
  if (!newToken) {
    return Promise.reject(error);
  }

  requestConfig.headers.set('Authorization', `Bearer ${newToken}`);
  return api(requestConfig);
});

export function reportApiError(error: unknown) {
  if (axios.isCancel(error)) return;

  if (!axios.isAxiosError<{ message?: unknown }>(error) || !error.response) {
    toastError('Não foi possível comunicar com a API. Tente novamente.');
    return;
  }

  const message = error.response.data?.message;
  if (typeof message === 'string') {
    toastError(message);
  } else if (
    Array.isArray(message) &&
    message.every((item) => typeof item === 'string')
  ) {
    toastError(message.join(' '));
  } else {
    toastError('A API não conseguiu concluir a operação.');
  }
}
