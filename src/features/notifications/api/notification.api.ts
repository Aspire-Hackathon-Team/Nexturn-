import { apiGet, apiPatch, apiPost } from '../../../lib/api/client.ts';
import { NOTIFICATION_ENDPOINTS } from '../../../lib/api/endpoints.ts';
import type { ApiResponse } from '../../../lib/api/types.ts';

export interface NotificationRecord {
  id: string;
  businessId: string;
  channel?: string;
  type: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  audience?: string;
  token?: string;
  source?: string;
  recipientPhone?: string;
  [key: string]: unknown;
}

export interface DemoChannelDispatchPayload {
  businessId: string;
  token: string;
  channel: string;
  phone?: string;
  title?: string;
  message?: string;
  source?: string;
}

export const notificationApi = {
  list: (businessId?: string, signal?: AbortSignal) =>
    apiGet<ApiResponse<NotificationRecord[]>>(NOTIFICATION_ENDPOINTS.LIST, {
      params: businessId ? { businessId } : undefined,
      signal,
    }).then((res) => res.data),

  markRead: (notificationId: string) =>
    apiPatch<ApiResponse<{ id: string; read: boolean }>>(
      NOTIFICATION_ENDPOINTS.MARK_READ(notificationId),
      {}
    ).then((res) => res.data),

  markAllRead: (businessId?: string | null) =>
    apiPost<ApiResponse<{ updated: boolean }>, { businessId?: string | null }>(
      NOTIFICATION_ENDPOINTS.MARK_ALL_READ,
      { businessId: businessId ?? null }
    ).then((res) => res.data),

  sendDemoChannel: (payload: DemoChannelDispatchPayload) =>
    apiPost<ApiResponse<{ dispatched: boolean; channel?: string }>, DemoChannelDispatchPayload>(
      NOTIFICATION_ENDPOINTS.SEND_DEMO_CHANNEL,
      payload
    ).then((res) => res.data),
};
