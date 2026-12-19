import { apiDelete, apiGet, apiPatch, apiPost, publicApiClient } from '../../../lib/api/client.ts';
import { SERVICE_ENDPOINTS } from '../../../lib/api/endpoints.ts';
import type { ApiResponse } from '../../../lib/api/types.ts';

export interface ServiceRecord {
  id?: string;
  businessId: string;
  name: string;
  category?: string;
  duration: number;
  price: number;
  description?: string;
  active?: boolean;
  assignedStaffIds?: string[];
  [key: string]: unknown;
}

export const serviceApi = {
  list: (businessId?: string, signal?: AbortSignal) =>
    apiGet<ApiResponse<ServiceRecord[]>>(
      businessId ? SERVICE_ENDPOINTS.BY_BUSINESS(businessId) : SERVICE_ENDPOINTS.LIST,
      { signal, meta: { skipAuth: true } },
      publicApiClient
    ).then((res) => res.data),

  create: (payload: ServiceRecord) =>
    apiPost<ApiResponse<ServiceRecord>, ServiceRecord>(SERVICE_ENDPOINTS.CREATE, payload).then(
      (res) => res.data
    ),

  update: (serviceId: string, payload: Partial<ServiceRecord>) =>
    apiPatch<ApiResponse<ServiceRecord>, Partial<ServiceRecord>>(
      SERVICE_ENDPOINTS.UPDATE(serviceId),
      payload
    ).then((res) => res.data),

  remove: (serviceId: string) =>
    apiDelete<ApiResponse<{ deleted: boolean; id: string }>>(SERVICE_ENDPOINTS.DELETE(serviceId)).then(
      (res) => res.data
    ),
};
