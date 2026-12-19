import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { businessKeys, settingsKeys, STALE_TIMES } from '../../../lib/query/queryKeys.ts';
import type { ListQueryParams } from '../../../lib/api/types.ts';
import { businessApi, type BusinessRecord } from '../api/business.api.ts';

export function useBusinesses(params?: ListQueryParams) {
  return useQuery({
    queryKey: businessKeys.list(params),
    queryFn: ({ signal }) => businessApi.list(params, signal),
    staleTime: STALE_TIMES.BUSINESSES,
    placeholderData: keepPreviousData,
  });
}

export function useBusinessDetails(businessId?: string) {
  return useQuery({
    queryKey: businessKeys.detail(businessId ?? ''),
    queryFn: ({ signal }) => businessApi.getById(businessId ?? '', signal),
    staleTime: STALE_TIMES.BUSINESSES,
    enabled: Boolean(businessId),
  });
}

export function useAvailability(params: {
  businessId?: string;
  serviceId?: string;
  staffId?: string;
  dateISO?: string;
  excludeAppointmentId?: string | null;
}) {
  return useQuery({
    queryKey: businessKeys.availability({
      businessId: params.businessId ?? '',
      serviceId: params.serviceId,
      staffId: params.staffId,
      dateISO: params.dateISO,
      excludeAppointmentId: params.excludeAppointmentId,
    }),
    queryFn: ({ signal }) =>
      businessApi.getAvailability(
        {
          businessId: params.businessId ?? '',
          serviceId: params.serviceId ?? '',
          staffId: params.staffId,
          dateISO: params.dateISO ?? '',
          excludeAppointmentId: params.excludeAppointmentId,
        },
        signal
      ),
    staleTime: STALE_TIMES.AVAILABILITY,
    enabled: Boolean(params.businessId && params.serviceId && params.dateISO),
  });
}

export function useUpdateBusiness() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ businessId, updates }: { businessId: string; updates: Partial<BusinessRecord> }) =>
      businessApi.update(businessId, updates),
    onSuccess: (updated) => {
      qc.setQueryData(businessKeys.detail(updated.id), updated);
      qc.invalidateQueries({ queryKey: businessKeys.lists() });
      qc.invalidateQueries({ queryKey: settingsKeys.snapshot() });
    },
  });
}
