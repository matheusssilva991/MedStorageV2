import { onScopeDispose, ref, shallowRef, watch } from 'vue';
import { api, reportApiError } from './api';

export function usePagedList<T>(url: string, criteria: () => Record<string, string | undefined>) {
    const limit = 10;
    const items = shallowRef<T[]>([]);
    const page = ref(1);
    const hasNext = ref(false);
    const loading = ref(false);
    let pending: AbortController | undefined;

    async function load(requestedPage: number, keepLastPage = false): Promise<void> {
        pending?.abort();
        const request = new AbortController();
        pending = request;
        loading.value = true;

        try {
            const { data } = await api.get<T[]>(url, {
                params: { ...criteria(), page: requestedPage, limit },
                signal: request.signal,
            });
            if (pending !== request) return;

            if (requestedPage > 1 && data.length === 0) {
                if (keepLastPage) {
                    hasNext.value = false;
                    return;
                }
                await load(requestedPage - 1);
                return;
            }

            items.value = data;
            page.value = requestedPage;
            hasNext.value = data.length === limit;
        } catch (error) {
            if (pending === request) reportApiError(error);
        } finally {
            if (pending === request) loading.value = false;
        }
    }

    watch(criteria, () => {
        page.value = 1;
        hasNext.value = false;
        items.value = [];
        void load(1);
    }, { immediate: true });
    onScopeDispose(() => {
        pending?.abort();
        pending = undefined;
    });

    return {
        items, page, hasNext, loading,
        refresh: () => load(page.value),
        previous: () => load(page.value - 1),
        next: () => load(page.value + 1, true),
    };
}
