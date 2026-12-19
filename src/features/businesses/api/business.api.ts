import { apiGet, apiPatch, publicApiClient } from '../../../lib/api/client.ts';
import { BUSINESS_ENDPOINTS } from '../../../lib/api/endpoints.ts';
import type { ApiResponse, ListQueryParams, PaginatedResponse } from '../../../lib/api/types.ts';

export interface BusinessRecord {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  city: string;
  location: string;
  address: string;
  phone: string;
  email: string;
  rating: number;
  reviewCount: number;
  tokenPrefix: string;
  description: string;
  openingHours?: Record<string, { open: string; close: string; closed: boolean }>;
  breaks?: Array<{ id: string; label: string; start: string; end: string }>;
  holidays?: Array<{ id: string; label: string; date: string }>;
  queueRules?: Record<string, unknown>;
  bookingRules?: Record<string, unknown>;
  notificationPrefs?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface AvailabilityResult {
  closedReason: string;
  slots: Array<{ time: string; available: boolean; reason: string }>;
}

export const businessApi = {
  list: (params?: ListQueryParams, signal?: AbortSignal) =>
    apiGet<ApiResponse<PaginatedResponse<BusinessRecord>>>(
      BUSINESS_ENDPOINTS.LIST,
      { params, signal, meta: { skipAuth: true } },
      publicApiClient
    ).then((res) => res.data),

  getById: (businessId: string, signal?: AbortSignal) =>
    apiGet<ApiResponse<BusinessRecord>>(
      BUSINESS_ENDPOINTS.DETAILS(businessId),
      { signal, meta: { skipAuth: true } },
      publicApiClient
    ).then((res) => res.data),

  update: (businessId: string, updates: Partial<BusinessRecord>) =>
    apiPatch<ApiResponse<BusinessRecord>, Partial<BusinessRecord>>(
      BUSINESS_ENDPOINTS.UPDATE(businessId),
      updates
    ).then((res) => res.data),

  getAvailability: (
    params: {
      businessId: string;
      serviceId: string;
      staffId?: string;
      dateISO: string;
      excludeAppointmentId?: string | null;
    },
    signal?: AbortSignal
  ) =>
    apiGet<ApiResponse<AvailabilityResult>>(
      BUSINESS_ENDPOINTS.AVAILABILITY(params.businessId),
      {
        params: {
          serviceId: params.serviceId,
          staffId: params.staffId,
          dateISO: params.dateISO,
          excludeAppointmentId: params.excludeAppointmentId ?? undefined,
        },
        signal,
        meta: { skipAuth: true },
      },
      publicApiClient
    ).then((res) => res.data),
};
