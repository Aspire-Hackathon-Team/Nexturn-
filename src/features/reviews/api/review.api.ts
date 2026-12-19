import { apiGet, apiPost, publicApiClient } from '../../../lib/api/client.ts';
import { REVIEW_ENDPOINTS } from '../../../lib/api/endpoints.ts';
import type { ApiResponse } from '../../../lib/api/types.ts';

export interface ReviewRecord {
  id?: string;
  businessId: string;
  author: string;
  role?: string;
  rating: number;
  date?: string;
  comment: string;
}

export const reviewApi = {
  list: (businessId?: string, signal?: AbortSignal) =>
    apiGet<ApiResponse<ReviewRecord[]>>(
      REVIEW_ENDPOINTS.LIST,
      { params: businessId ? { businessId } : undefined, signal, meta: { skipAuth: true } },
      publicApiClient
    ).then((res) => res.data),

  create: (payload: ReviewRecord) =>
    apiPost<ApiResponse<ReviewRecord>, ReviewRecord>(REVIEW_ENDPOINTS.CREATE, payload).then(
      (res) => res.data
    ),
};
