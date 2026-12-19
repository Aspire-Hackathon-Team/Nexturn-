import { apiGet, apiPatch, apiPost } from '../../../lib/api/client.ts';
import { APPOINTMENT_ENDPOINTS } from '../../../lib/api/endpoints.ts';
import type { ApiResponse, ListQueryParams } from '../../../lib/api/types.ts';

export interface AppointmentRecord {
  id: string;
  ref: string;
  source: 'online' | 'walk_in';
  businessId: string;
  customerId: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  serviceId: string;
  staffId: string;
  date: string;
  time: string;
  duration: number;
  token: string;
  status: string;
  notes?: string;
  [key: string]: unknown;
}

export interface CreateAppointmentPayload {
  businessId: string;
  serviceId: string;
  staffId?: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  date: string;
  time: string;
  duration?: number;
  source?: 'online' | 'walk_in';
  status?: string;
  notes?: string;
  actor?: string;
}

export const appointmentApi = {
  list: (params?: ListQueryParams, signal?: AbortSignal) =>
    apiGet<ApiResponse<AppointmentRecord[]>>(APPOINTMENT_ENDPOINTS.LIST, { params, signal }).then(
      (res) => res.data
    ),

  getById: (appointmentId: string, signal?: AbortSignal) =>
    apiGet<ApiResponse<AppointmentRecord>>(APPOINTMENT_ENDPOINTS.DETAILS(appointmentId), {
      signal,
    }).then((res) => res.data),

  create: (payload: CreateAppointmentPayload) =>
    apiPost<ApiResponse<AppointmentRecord>, CreateAppointmentPayload>(
      APPOINTMENT_ENDPOINTS.CREATE,
      payload,
      { meta: { allowAuthRetry: false } }
    ).then((res) => res.data),

  update: (appointmentId: string, updates: Partial<AppointmentRecord>, actor?: string) =>
    apiPatch<
      ApiResponse<AppointmentRecord>,
      { updates: Partial<AppointmentRecord>; actor?: string }
    >(APPOINTMENT_ENDPOINTS.UPDATE(appointmentId), { updates, actor }).then((res) => res.data),
};
