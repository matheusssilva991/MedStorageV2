import { readonly, shallowRef } from 'vue';
import {
  api,
  getAccessToken,
  refreshAccessToken,
  registerSessionHandler,
  setAccessToken,
} from './api';
import type { User } from './models';

const user = shallowRef<User>();
export const sessionUser = readonly(user);

let pendingLoad: Promise<User | undefined> | undefined;

registerSessionHandler((nextUser) => {
  user.value = nextUser;
});

export async function loadSession(): Promise<User | undefined> {
  if (user.value && getAccessToken()) {
    return user.value;
  }
  if (pendingLoad) return pendingLoad;

  pendingLoad = (async () => {
    const token = getAccessToken() ?? (await refreshAccessToken());
    if (!token) {
      user.value = undefined;
      return undefined;
    }

    if (user.value) return user.value;

    try {
      const { data } = await api.get<User>('/auth/me');
      user.value = data;
      return data;
    } catch {
      setAccessToken(undefined);
      user.value = undefined;
      return undefined;
    }
  })().finally(() => {
    pendingLoad = undefined;
  });

  return pendingLoad;
}

export async function signIn(email: string, password: string): Promise<User | undefined> {
  const { data } = await api.post<{ accessToken: string; user: User }>(
    '/auth/login',
    { email, password },
  );
  setAccessToken(data.accessToken);
  user.value = data.user;
  return data.user;
}

export async function signOut(): Promise<void> {
  try {
    await api.post('/auth/logout');
  } catch {
    // Mesmo em falha de rede, limpamos a sessão local em memória.
  } finally {
    setAccessToken(undefined);
    user.value = undefined;
  }
}

export async function signOutAll(): Promise<void> {
  await api.post('/auth/logout-all');
  setAccessToken(undefined);
  user.value = undefined;
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<User> {
  const { data } = await api.post<{ accessToken: string; user: User }>(
    '/auth/change-password',
    { currentPassword, newPassword },
  );
  setAccessToken(data.accessToken);
  user.value = data.user;
  return data.user;
}

export function updateSessionUser(profile: User) {
  if (user.value?.id === profile.id) {
    user.value = profile;
  }
}
