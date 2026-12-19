import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { serviceKeys, settingsKeys, staffKeys, STALE_TIMES } from '../../../lib/query/queryKeys.ts';
import { serviceApi, type ServiceRecord } from '../api/service.api.ts';

export function useServices(businessId?: string) {
  return useQuery({
    queryKey: businessId ? serviceKeys.byBusiness(businessId) : serviceKeys.lists(),
    queryFn: ({ signal }) => serviceApi.list(businessId, signal),
    staleTime: STALE_TIMES.SERVICES,
  });
}

export function useSaveService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (service: ServiceRecord) =>
      service.id ? serviceApi.update(service.id, service) : serviceApi.create(service),
    onSuccess: (saved) => {
      qc.invalidateQueries({ queryKey: serviceKeys.all });
      qc.invalidateQueries({ queryKey: staffKeys.byBusiness(saved.businessId) });
      qc.invalidateQueries({ queryKey: settingsKeys.snapshot() });
    },
  });
}

export function useDeleteService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (serviceId: string) => serviceApi.remove(serviceId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: serviceKeys.all });
      qc.invalidateQueries({ queryKey: settingsKeys.snapshot() });
    },
  });
}
