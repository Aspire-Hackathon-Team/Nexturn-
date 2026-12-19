import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authKeys, STALE_TIMES } from '../../../lib/query/queryKeys.ts';
import { clearPrivateCaches } from '../../../lib/query/queryClient.ts';
import { useAuthStore } from '../../../stores/authStore.ts';
import { authApi } from '../api/auth.api.ts';
import type {
  LoginCredentials,
  RegisterCustomerPayload,
  UpdateProfilePayload,
} from '../schemas/auth.schema.ts';

export function useCurrentUser(enabled = true) {
  return useQuery({
    queryKey: authKeys.me(),
    queryFn: ({ signal }) => authApi.getMe(signal),
    staleTime: STALE_TIMES.USER_PROFILE,
    enabled,
  });
}

export function useCustomerLogin() {
  const qc = useQueryClient();
  const setCustomerSession = useAuthStore((s) => s.setCustomerSession);
  return useMutation({
    mutationFn: (payload: LoginCredentials) => authApi.loginCustomer(payload),
    onSuccess: (session) => {
      setCustomerSession(session.user, {
        accessToken: session.accessToken,
        refreshToken: session.refreshToken ?? null,
      });
      qc.invalidateQueries({ queryKey: authKeys.me() });
    },
    meta: { silent: true },
  });
}

export function useCustomerRegister() {
  const qc = useQueryClient();
  const setCustomerSession = useAuthStore((s) => s.setCustomerSession);
  return useMutation({
    mutationFn: (payload: RegisterCustomerPayload) => authApi.registerCustomer(payload),
    onSuccess: (session) => {
      setCustomerSession(session.user, {
        accessToken: session.accessToken,
        refreshToken: session.refreshToken ?? null,
      });
      qc.invalidateQueries({ queryKey: authKeys.me() });
    },
    meta: { silent: true },
  });
}

export function useCustomerLogout() {
  const qc = useQueryClient();
  const clearCustomerSession = useAuthStore((s) => s.clearCustomerSession);
  return useMutation({
    mutationFn: () => authApi.logoutCustomer(),
    onSettled: async () => {
      clearCustomerSession();
      await clearPrivateCaches(qc);
    },
    meta: { silent: true },
  });
}

export function useAdminLogin() {
  const qc = useQueryClient();
  const setAdminSession = useAuthStore((s) => s.setAdminSession);
  return useMutation({
    mutationFn: (payload: LoginCredentials) => authApi.loginAdmin(payload),
    onSuccess: (session) => {
      setAdminSession(session.user, {
        accessToken: session.accessToken,
        refreshToken: session.refreshToken ?? null,
      });
      qc.invalidateQueries({ queryKey: authKeys.me() });
    },
    meta: { silent: true },
  });
}

export function useAdminLogout() {
  const qc = useQueryClient();
  const clearAdminSession = useAuthStore((s) => s.clearAdminSession);
  return useMutation({
    mutationFn: () => authApi.logoutAdmin(),
    onSettled: async () => {
      clearAdminSession();
      await clearPrivateCaches(qc);
    },
    meta: { silent: true },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  const updateCustomerLocal = useAuthStore((s) => s.updateCustomerLocal);
  return useMutation({
    mutationFn: (updates: UpdateProfilePayload) => authApi.updateProfile(updates),
    onSuccess: (user) => {
      updateCustomerLocal(user);
      qc.invalidateQueries({ queryKey: authKeys.me() });
    },
  });
}

export function useToggleSavedBusiness() {
  const qc = useQueryClient();
  const updateCustomerLocal = useAuthStore((s) => s.updateCustomerLocal);
  return useMutation({
    mutationFn: (businessId: string) => authApi.toggleSavedBusiness(businessId),
    onSuccess: ({ savedBusinessIds }) => {
      updateCustomerLocal({ savedBusinessIds });
      qc.invalidateQueries({ queryKey: authKeys.me() });
    },
  });
}
