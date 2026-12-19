import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { computeRetryDelay, normalizeApiError, shouldRetryApiError } from '../api/errors.ts';
import {
  activityKeys,
  appointmentKeys,
  authKeys,
  customerKeys,
  notificationKeys,
  queueKeys,
} from './queryKeys.ts';

function showErrorToast(error: unknown, fallbackId?: string): void {
  const apiError = normalizeApiError(error);
  // Cancelled requests must never trigger error toasts
  if (apiError.isCancelled) return;
  const dedupeId = fallbackId ?? `api-err-${apiError.code}-${apiError.status}`;
  toast.error(apiError.message, {
    id: dedupeId,
    description: apiError.requestId ? `Ref: ${apiError.requestId.slice(0, 8)}` : undefined,
  });
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (query.meta?.silent) return;
        // Only toast background errors when cached data exists; initial errors render inline ErrorState
        if (query.state.data !== undefined) {
          showErrorToast(error, typeof query.meta?.toastId === 'string' ? query.meta.toastId : undefined);
        }
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _context, mutation) => {
        if (mutation.meta?.silent) return;
        showErrorToast(error, typeof mutation.meta?.toastId === 'string' ? mutation.meta.toastId : undefined);
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000, // 60 seconds default
        gcTime: 10 * 60 * 1000, // 10 minutes default
        retry: (failureCount, error) => shouldRetryApiError(failureCount, error, 2),
        retryDelay: (attemptIndex, error) => computeRetryDelay(attemptIndex, error),
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
      },
      mutations: {
        // Non-idempotent mutations must never retry automatically
        retry: false,
      },
    },
  });
}

/** Stable browser QueryClient instance for Vite SPA. */
export const queryClient: QueryClient = createQueryClient();

/**
 * Cancels pending private requests and removes user/admin-scoped caches on logout
 * to prevent cross-user cache leakage.
 */
export async function clearPrivateCaches(client: QueryClient = queryClient): Promise<void> {
  const privateKeys = [
    authKeys.all,
    customerKeys.all,
    appointmentKeys.all,
    notificationKeys.all,
    activityKeys.all,
    queueKeys.all,
  ];
  await Promise.all(privateKeys.map((queryKey) => client.cancelQueries({ queryKey })));
  for (const queryKey of privateKeys) {
    client.removeQueries({ queryKey });
  }
}
