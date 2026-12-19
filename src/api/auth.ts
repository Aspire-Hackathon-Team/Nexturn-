import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, refreshSession } from './client.ts';
import { queryClient } from './queryClient.ts';
import {
  endSession,
  getAccessToken,
  getRefreshToken,
  replaceTokens,
  startSession,
  useSession,
} from './session.ts';

export type Role = 'OWNER' | 'RECEPTION' | 'STAFF';

export interface Membership {
  business: string;
  business_name: string;
  business_status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
  role: Role;
  timezone: string;
  currency: string;
}

export interface User {
  id: number;
  email: string;
  email_verified: boolean;
  full_name: string;
  phone: string;
  notify_email: boolean;
  notify_sms: boolean;
  notify_whatsapp: boolean;
  memberships: Membership[];
}

/** The signed-in person. The same account can be a customer and work at businesses. */
export function useAuth() {
  const signedIn = useSession((state) => state.signedIn);
  const query = useQuery<User>({
    queryKey: ['me'],
    queryFn: () => api.get('me/'),
    enabled: signedIn,
    staleTime: 5 * 60_000,
  });
  return {
    user: signedIn ? (query.data ?? null) : null,
    memberships: (signedIn && query.data?.memberships) || [],
    isLoading: signedIn && query.isPending,
    error: signedIn && !query.data ? query.error : null,
    retry: query.refetch,
  };
}

export async function login(email: string, password: string): Promise<User> {
  const { user, ...tokens } = await api.post('auth/login/', { email, password });
  queryClient.clear();
  startSession(tokens, user.id);
  queryClient.setQueryData(['me'], user);
  return user;
}

export async function logout() {
  try {
    if (!getAccessToken()) await refreshSession();
    await api.post('auth/logout/', { refresh: getRefreshToken() });
  } catch {
    // The person still wants to be signed out on this device.
  }
  endSession();
  queryClient.clear();
}

export function useUpdateProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (changes: Partial<User>) => api.patch('me/', changes),
    onSuccess: (user) => client.setQueryData(['me'], user),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (body: { current_password: string; new_password: string }) =>
      api.post('auth/password/change/', body),
    onSuccess: replaceTokens,
    meta: { inline: true },
  });
}
