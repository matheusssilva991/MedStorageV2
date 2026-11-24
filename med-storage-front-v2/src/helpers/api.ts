import axios from 'axios';
import { toastError } from './toast-messages';

export const api = axios.create({ baseURL: '/api', timeout: 15_000 });

api.interceptors.request.use((request) => {
    const token = localStorage.getItem('token');
    if (token) request.headers.set('Authorization', `Bearer ${token}`);
    return request;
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
    } else if (Array.isArray(message) && message.every((item) => typeof item === 'string')) {
        toastError(message.join(' '));
    } else {
        toastError('A API não conseguiu concluir a operação.');
    }
}
