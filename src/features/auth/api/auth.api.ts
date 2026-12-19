import { apiGet, apiPatch, apiPost, publicApiClient } from '../../../lib/api/client.ts';
import { AUTH_ENDPOINTS } from '../../../lib/api/endpoints.ts';
import type { ApiResponse } from '../../../lib/api/types.ts';
import type { AdminUser, CustomerUser } from '../../../stores/authStore.ts';
import type {
  LoginCredentials,
  RegisterCustomerPayload,
  UpdateProfilePayload,
} from '../schemas/auth.schema.ts';

export interface AuthSessionResult<U> {
  user: U;
  accessToken: string;
  refreshToken?: string;
}

export const authApi = {
  loginCustomer: (payload: LoginCredentials) =>
    apiPost<ApiResponse<AuthSessionResult<CustomerUser>>, LoginCredentials>(
      AUTH_ENDPOINTS.LOGIN_CUSTOMER,
      payload,
      { meta: { skipAuth: true, skipAuthRefresh: true, allowAuthRetry: false, silent: true } },
      publicApiClient
    ).then((res) => res.data),

  registerCustomer: (payload: RegisterCustomerPayload) =>
    apiPost<ApiResponse<AuthSessionResult<CustomerUser>>, RegisterCustomerPayload>(
      AUTH_ENDPOINTS.REGISTER_CUSTOMER,
      payload,
      { meta: { skipAuth: true, skipAuthRefresh: true, allowAuthRetry: false, silent: true } },
      publicApiClient
    ).then((res) => res.data),

  logoutCustomer: () =>
    apiPost<ApiResponse<{ loggedOut: boolean }>>(
      AUTH_ENDPOINTS.LOGOUT_CUSTOMER,
      {},
      { meta: { skipAuthRefresh: true, allowAuthRetry: false, silent: true } }
    ).then((res) => res.data),

  loginAdmin: (payload: LoginCredentials) =>
    apiPost<ApiResponse<AuthSessionResult<AdminUser>>, LoginCredentials>(
      AUTH_ENDPOINTS.LOGIN_ADMIN,
      payload,
      { meta: { skipAuth: true, skipAuthRefresh: true, allowAuthRetry: false, silent: true } },
      publicApiClient
    ).then((res) => res.data),

  logoutAdmin: () =>
    apiPost<ApiResponse<{ loggedOut: boolean }>>(
      AUTH_ENDPOINTS.LOGOUT_ADMIN,
      {},
      { meta: { skipAuthRefresh: true, allowAuthRetry: false, silent: true } }
    ).then((res) => res.data),

  getMe: (signal?: AbortSignal) =>
    apiGet<ApiResponse<{ customerUser: CustomerUser | null; adminUser: AdminUser | null }>>(
      AUTH_ENDPOINTS.ME,
      { signal }
    ).then((res) => res.data),

  updateProfile: (updates: UpdateProfilePayload) =>
    apiPatch<ApiResponse<CustomerUser>, UpdateProfilePayload>(AUTH_ENDPOINTS.PROFILE, updates).then(
      (res) => res.data
    ),

  toggleSavedBusiness: (businessId: string) =>
    apiPost<ApiResponse<{ savedBusinessIds: string[]; saved: boolean }>>(
      AUTH_ENDPOINTS.SAVED_BUSINESSES(businessId),
      {}
    ).then((res) => res.data),
};
