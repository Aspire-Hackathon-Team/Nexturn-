import { MutationCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { errorText, toApiError } from './errors.ts';

/** How often the live queue and the tracker ask for news. Pauses while the tab is hidden. */
export const LIVE_INTERVAL = 10_000;

export const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      // Forms that show the message themselves use meta: { inline: true }.
      if (!mutation.meta?.inline) toast.error(errorText(error), { id: errorText(error) });
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      retry: (count, error) => {
        const { status } = toApiError(error);
        return count < 2 && (status === 0 || status >= 500);
      },
    },
    mutations: { retry: false },
  },
});
