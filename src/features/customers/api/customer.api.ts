import { apiGet, apiPatch, apiPost } from '../../../lib/api/client.ts';
import { CUSTOMER_ENDPOINTS } from '../../../lib/api/endpoints.ts';
import type { ApiResponse } from '../../../lib/api/types.ts';

export interface CustomerRecord {
  id?: string;
  name: string;
  email?: string;
  phone?: string;
  status?: string;
  totalVisits?: number;
  noShows?: number;
  lastVisit?: string;
  notes?: string;
  [key: string]: unknown;
}

export const customerApi = {
  list: (search?: string, signal?: AbortSignal) =>
    apiGet<ApiResponse<CustomerRecord[]>>(CUSTOMER_ENDPOINTS.LIST, {
      params: search ? { search } : undefined,
      signal,
    }).then((res) => res.data),

  create: (payload: CustomerRecord) =>
    apiPost<ApiResponse<CustomerRecord>, CustomerRecord>(CUSTOMER_ENDPOINTS.CREATE, payload).then(
      (res) => res.data
    ),

  update: (customerId: string, payload: Partial<CustomerRecord>) =>
    apiPatch<ApiResponse<CustomerRecord>, Partial<CustomerRecord>>(
      CUSTOMER_ENDPOINTS.UPDATE(customerId),
      payload
    ).then((res) => res.data),
};
