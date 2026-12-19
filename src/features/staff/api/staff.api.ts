import { apiDelete, apiGet, apiPatch, apiPost, publicApiClient } from '../../../lib/api/client.ts';
import { STAFF_ENDPOINTS } from '../../../lib/api/endpoints.ts';
import type { ApiResponse } from '../../../lib/api/types.ts';

export interface StaffRecord {
  id?: string;
  businessId: string;
  name: string;
  role: string;
  email?: string;
  phone?: string;
  shift?: string;
  available?: boolean;
  serviceIds?: string[];
  completedToday?: number;
  avgRating?: number;
  avgDurationMin?: number;
  [key: string]: unknown;
}

export const staffApi = {
  list: (businessId?: string, signal?: AbortSignal) =>
    apiGet<ApiResponse<StaffRecord[]>>(
      businessId ? STAFF_ENDPOINTS.BY_BUSINESS(businessId) : STAFF_ENDPOINTS.LIST,
      { signal, meta: { skipAuth: true } },
      publicApiClient
    ).then((res) => res.data),

  create: (payload: StaffRecord) =>
    apiPost<ApiResponse<StaffRecord>, StaffRecord>(STAFF_ENDPOINTS.CREATE, payload).then(
      (res) => res.data
    ),

  update: (staffId: string, payload: Partial<StaffRecord>) =>
    apiPatch<ApiResponse<StaffRecord>, Partial<StaffRecord>>(
      STAFF_ENDPOINTS.UPDATE(staffId),
      payload
    ).then((res) => res.data),

  remove: (staffId: string) =>
    apiDelete<ApiResponse<{ deleted: boolean; id: string }>>(STAFF_ENDPOINTS.DELETE(staffId)).then(
      (res) => res.data
    ),
};
