import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  activityKeys,
  notificationKeys,
  settingsKeys,
  STALE_TIMES,
} from '../../../lib/query/queryKeys.ts';
import {
  notificationApi,
  type DemoChannelDispatchPayload,
  type NotificationRecord,
} from '../api/notification.api.ts';

export function useNotifications(businessId?: string) {
  return useQuery({
    queryKey: notificationKeys.list(businessId ? { businessId } : undefined),
    queryFn: ({ signal }) => notificationApi.list(businessId, signal),
    staleTime: STALE_TIMES.NOTIFICATIONS,
  });
}

/**
 * Optimistic notification mark-as-read mutation with snapshot rollback on failure.
 */
export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (notificationId: string) => notificationApi.markRead(notificationId),
    onMutate: async (notificationId) => {
      await qc.cancelQueries({ queryKey: notificationKeys.lists() });
      await qc.cancelQueries({ queryKey: settingsKeys.snapshot() });
      const prevLists = qc.getQueriesData<NotificationRecord[]>({ queryKey: notificationKeys.lists() });
      const prevSnapshot = qc.getQueryData<Record<string, unknown>>(settingsKeys.snapshot());

      qc.setQueriesData<NotificationRecord[]>({ queryKey: notificationKeys.lists() }, (old) =>
        old ? old.map((n) => (n.id === notificationId ? { ...n, read: true } : n)) : old
      );
      if (prevSnapshot && Array.isArray(prevSnapshot.notifications)) {
        qc.setQueryData(settingsKeys.snapshot(), {
          ...prevSnapshot,
          notifications: prevSnapshot.notifications.map((n: NotificationRecord) =>
            n.id === notificationId ? { ...n, read: true } : n
          ),
        });
      }
      return { prevLists, prevSnapshot };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prevLists) {
        for (const [key, data] of ctx.prevLists) qc.setQueryData(key, data);
      }
      if (ctx?.prevSnapshot) {
        qc.setQueryData(settingsKeys.snapshot(), ctx.prevSnapshot);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: notificationKeys.all });
      qc.invalidateQueries({ queryKey: settingsKeys.snapshot() });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (businessId?: string | null) => notificationApi.markAllRead(businessId),
    onMutate: async (businessId) => {
      await qc.cancelQueries({ queryKey: notificationKeys.lists() });
      await qc.cancelQueries({ queryKey: settingsKeys.snapshot() });
      const prevSnapshot = qc.getQueryData<Record<string, unknown>>(settingsKeys.snapshot());
      if (prevSnapshot && Array.isArray(prevSnapshot.notifications)) {
        qc.setQueryData(settingsKeys.snapshot(), {
          ...prevSnapshot,
          notifications: prevSnapshot.notifications.map((n: NotificationRecord) =>
            !businessId || n.businessId === businessId ? { ...n, read: true } : n
          ),
        });
      }
      return { prevSnapshot };
    },
    onError: (_err, _bizId, ctx) => {
      if (ctx?.prevSnapshot) qc.setQueryData(settingsKeys.snapshot(), ctx.prevSnapshot);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: notificationKeys.all });
      qc.invalidateQueries({ queryKey: settingsKeys.snapshot() });
    },
  });
}

export function useSendDemoNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: DemoChannelDispatchPayload) => notificationApi.sendDemoChannel(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: notificationKeys.all });
      qc.invalidateQueries({ queryKey: activityKeys.all });
      qc.invalidateQueries({ queryKey: settingsKeys.snapshot() });
    },
  });
}
