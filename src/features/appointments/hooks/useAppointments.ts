import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  activityKeys,
  appointmentKeys,
  businessKeys,
  customerKeys,
  notificationKeys,
  queueKeys,
  settingsKeys,
  STALE_TIMES,
} from '../../../lib/query/queryKeys.ts';
import type { ListQueryParams } from '../../../lib/api/types.ts';
import {
  appointmentApi,
  type AppointmentRecord,
  type CreateAppointmentPayload,
} from '../api/appointment.api.ts';

export function useAppointments(params?: ListQueryParams) {
  return useQuery({
    queryKey: appointmentKeys.list(params),
    queryFn: ({ signal }) => appointmentApi.list(params, signal),
    staleTime: STALE_TIMES.APPOINTMENTS,
  });
}

export function useCreateAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateAppointmentPayload) => appointmentApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: appointmentKeys.all });
      qc.invalidateQueries({ queryKey: queueKeys.all });
      qc.invalidateQueries({ queryKey: customerKeys.all });
      qc.invalidateQueries({ queryKey: businessKeys.all });
      qc.invalidateQueries({ queryKey: notificationKeys.all });
      qc.invalidateQueries({ queryKey: activityKeys.all });
      qc.invalidateQueries({ queryKey: settingsKeys.snapshot() });
    },
  });
}

export function useUpdateAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      appointmentId,
      updates,
      actor,
    }: {
      appointmentId: string;
      updates: Partial<AppointmentRecord>;
      actor?: string;
    }) => appointmentApi.update(appointmentId, updates, actor),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: appointmentKeys.all });
      qc.invalidateQueries({ queryKey: queueKeys.all });
      qc.invalidateQueries({ queryKey: businessKeys.all });
      qc.invalidateQueries({ queryKey: notificationKeys.all });
      qc.invalidateQueries({ queryKey: activityKeys.all });
      qc.invalidateQueries({ queryKey: settingsKeys.snapshot() });
    },
  });
}
