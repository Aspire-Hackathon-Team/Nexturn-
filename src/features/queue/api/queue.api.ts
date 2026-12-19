import { apiGet, apiPatch, apiPost, publicApiClient } from '../../../lib/api/client.ts';
import { QUEUE_ENDPOINTS } from '../../../lib/api/endpoints.ts';
import type { ApiResponse } from '../../../lib/api/types.ts';

export interface WalkInPayload {
  businessId: string;
  customerName: string;
  customerPhone?: string;
  serviceId: string;
  staffId?: string;
  priority?: boolean;
  priorityReason?: string;
  notifyChannel?: string;
  notes?: string;
}

export interface WalkInResult {
  entry: Record<string, unknown>;
  appointment: Record<string, unknown>;
  trackingUrl: string;
}

export const queueApi = {
  getEntries: (signal?: AbortSignal) =>
    apiGet<ApiResponse<Record<string, unknown>[]>>(QUEUE_ENDPOINTS.ENTRIES, { signal }).then(
      (res) => res.data
    ),

  getStates: (signal?: AbortSignal) =>
    apiGet<ApiResponse<Record<string, Record<string, unknown>>>>(QUEUE_ENDPOINTS.STATES, {
      signal,
    }).then((res) => res.data),

  getSummary: (businessId: string, signal?: AbortSignal) =>
    apiGet<ApiResponse<Record<string, unknown>>>(QUEUE_ENDPOINTS.SUMMARY(businessId), {
      signal,
      meta: { skipAuth: true },
    }, publicApiClient).then((res) => res.data),

  trackToken: (token: string, signal?: AbortSignal) =>
    apiGet<ApiResponse<Record<string, unknown>>>(
      QUEUE_ENDPOINTS.TRACK_TOKEN(token),
      { signal, meta: { skipAuth: true } },
      publicApiClient
    ).then((res) => res.data),

  setRunState: (businessId: string, status: string, delayMessage = '') =>
    apiPatch<ApiResponse<Record<string, unknown>>, { status: string; delayMessage: string }>(
      QUEUE_ENDPOINTS.STATE(businessId),
      { status, delayMessage }
    ).then((res) => res.data),

  callNext: (businessId: string) =>
    apiPost<ApiResponse<{ calledToken: string | null }>>(
      QUEUE_ENDPOINTS.CALL_NEXT(businessId),
      {},
      { meta: { allowAuthRetry: false } }
    ).then((res) => res.data),

  addWalkIn: ({ businessId, ...payload }: WalkInPayload) =>
    apiPost<ApiResponse<WalkInResult>, Omit<WalkInPayload, 'businessId'>>(
      QUEUE_ENDPOINTS.WALK_IN(businessId),
      payload,
      { meta: { allowAuthRetry: false } }
    ).then((res) => res.data),

  updateEntryStatus: (entryId: string, status: string, reason?: string) =>
    apiPatch<ApiResponse<{ entryId: string; status: string }>, { status: string; reason?: string }>(
      QUEUE_ENDPOINTS.ENTRY_STATUS(entryId),
      { status, reason }
    ).then((res) => res.data),

  togglePriority: (entryId: string, priorityReason?: string) =>
    apiPatch<ApiResponse<{ entryId: string; priority: boolean }>, { priorityReason?: string }>(
      QUEUE_ENDPOINTS.ENTRY_PRIORITY(entryId),
      { priorityReason }
    ).then((res) => res.data),

  stepSimulation: (businessId: string) =>
    apiPost<ApiResponse<{ stepped: boolean; token?: string }>>(
      QUEUE_ENDPOINTS.STEP_SIMULATION(businessId),
      {}
    ).then((res) => res.data),
};
