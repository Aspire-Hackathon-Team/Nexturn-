import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  activityKeys,
  appointmentKeys,
  customerKeys,
  notificationKeys,
  queueKeys,
  settingsKeys,
  STALE_TIMES,
} from '../../../lib/query/queryKeys.ts';
import { queueApi, type WalkInPayload } from '../api/queue.api.ts';

export function useTrackToken(token?: string) {
  return useQuery({
    queryKey: queueKeys.track(token ?? ''),
    queryFn: ({ signal }) => queueApi.trackToken(token ?? '', signal),
    staleTime: STALE_TIMES.QUEUE,
    enabled: Boolean(token),
  });
}

export function useQueueSummaryQuery(businessId?: string) {
  return useQuery({
    queryKey: queueKeys.summary(businessId ?? ''),
    queryFn: ({ signal }) => queueApi.getSummary(businessId ?? '', signal),
    staleTime: STALE_TIMES.QUEUE,
    enabled: Boolean(businessId),
  });
}

function invalidateQueueRelated(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: queueKeys.all });
  qc.invalidateQueries({ queryKey: appointmentKeys.all });
  qc.invalidateQueries({ queryKey: notificationKeys.all });
  qc.invalidateQueries({ queryKey: activityKeys.all });
  qc.invalidateQueries({ queryKey: settingsKeys.snapshot() });
}

export function useCallNextToken() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (businessId: string) => queueApi.callNext(businessId),
    onSuccess: () => invalidateQueueRelated(qc),
  });
}

export function useAddWalkIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: WalkInPayload) => queueApi.addWalkIn(payload),
    onSuccess: () => {
      invalidateQueueRelated(qc);
      qc.invalidateQueries({ queryKey: customerKeys.all });
    },
  });
}

export function useUpdateQueueStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ entryId, status, reason }: { entryId: string; status: string; reason?: string }) =>
      queueApi.updateEntryStatus(entryId, status, reason),
    onSuccess: () => invalidateQueueRelated(qc),
  });
}

export function useToggleQueuePriority() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ entryId, priorityReason }: { entryId: string; priorityReason?: string }) =>
      queueApi.togglePriority(entryId, priorityReason),
    onSuccess: () => invalidateQueueRelated(qc),
  });
}
