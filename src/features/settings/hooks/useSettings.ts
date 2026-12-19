import { useQuery } from '@tanstack/react-query';
import { settingsKeys, STALE_TIMES } from '../../../lib/query/queryKeys.ts';
import { settingsApi } from '../api/settings.api.ts';

export function useAppSnapshot(initialData?: Record<string, unknown>) {
  return useQuery({
    queryKey: settingsKeys.snapshot(),
    queryFn: ({ signal }) => settingsApi.getSnapshot(signal),
    staleTime: STALE_TIMES.QUEUE,
    initialData,
  });
}
