import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { customerKeys, settingsKeys, STALE_TIMES } from '../../../lib/query/queryKeys.ts';
import { customerApi, type CustomerRecord } from '../api/customer.api.ts';

export function useCustomers(search?: string) {
  return useQuery({
    queryKey: customerKeys.list(search ? { search } : undefined),
    queryFn: ({ signal }) => customerApi.list(search, signal),
    staleTime: STALE_TIMES.CUSTOMERS,
  });
}

export function useSaveCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (customer: CustomerRecord) =>
      customer.id ? customerApi.update(customer.id, customer) : customerApi.create(customer),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: customerKeys.all });
      qc.invalidateQueries({ queryKey: settingsKeys.snapshot() });
    },
  });
}
