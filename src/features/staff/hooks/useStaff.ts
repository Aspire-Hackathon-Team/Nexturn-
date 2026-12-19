import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { settingsKeys, staffKeys, STALE_TIMES } from '../../../lib/query/queryKeys.ts';
import { staffApi, type StaffRecord } from '../api/staff.api.ts';

export function useStaff(businessId?: string) {
  return useQuery({
    queryKey: businessId ? staffKeys.byBusiness(businessId) : staffKeys.lists(),
    queryFn: ({ signal }) => staffApi.list(businessId, signal),
    staleTime: STALE_TIMES.STAFF,
  });
}

export function useSaveStaffMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (member: StaffRecord) =>
      member.id ? staffApi.update(member.id, member) : staffApi.create(member),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: staffKeys.all });
      qc.invalidateQueries({ queryKey: settingsKeys.snapshot() });
    },
  });
}

export function useDeleteStaffMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (staffId: string) => staffApi.remove(staffId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: staffKeys.all });
      qc.invalidateQueries({ queryKey: settingsKeys.snapshot() });
    },
  });
}
