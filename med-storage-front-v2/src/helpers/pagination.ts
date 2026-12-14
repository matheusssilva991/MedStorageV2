import { onScopeDispose, ref, shallowRef, watch } from 'vue';
import { api, reportApiError } from './api';
import type { PaginatedResponse } from './models';

export function usePagedList<T>(
  url: string,
  criteria: () => Record<string, string | undefined>,
  limit = 10,
) {
  const items = shallowRef<T[]>([]);
  const page = ref(1);
  const total = ref(0);
  const totalPages = ref(0);
  const hasNext = ref(false);
  const hasPrevious = ref(false);
  const loading = ref(false);
  let pending: AbortController | undefined;

  async function load(requestedPage: number): Promise<void> {
    pending?.abort();
    const request = new AbortController();
    pending = request;
    loading.value = true;

    try {
      const { data: payload } = await api.get<PaginatedResponse<T>>(url, {
        params: { ...criteria(), page: requestedPage, limit },
        signal: request.signal,
      });
      if (pending !== request) return;

      if (requestedPage > 1 && payload.data.length === 0) {
        await load(Math.max(1, payload.meta.totalPages || requestedPage - 1));
        return;
      }

      items.value = payload.data;
      page.value = payload.meta.page;
      total.value = payload.meta.total;
      totalPages.value = payload.meta.totalPages;
      hasNext.value = payload.meta.hasNext;
      hasPrevious.value = payload.meta.hasPrevious;
    } catch (error) {
      if (pending === request) reportApiError(error);
    } finally {
      if (pending === request) loading.value = false;
    }
  }

  watch(
    criteria,
    () => {
      page.value = 1;
      hasNext.value = false;
      hasPrevious.value = false;
      items.value = [];
      void load(1);
    },
    { immediate: true },
  );

  onScopeDispose(() => {
    pending?.abort();
    pending = undefined;
  });

  return {
    items,
    page,
    total,
    totalPages,
    hasNext,
    hasPrevious,
    loading,
    refresh: () => load(page.value),
    previous: () => load(Math.max(1, page.value - 1)),
    next: () => load(page.value + 1),
  };
}
