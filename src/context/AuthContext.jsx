import { createContext, useContext, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '../features/auth/api/auth.api.ts';
import { normalizeApiError } from '../lib/api/errors.ts';
import { clearPrivateCaches } from '../lib/query/queryClient.ts';
import { authKeys } from '../lib/query/queryKeys.ts';
import { useAuthStore } from '../stores/authStore.ts';

const AuthContext = createContext(null);

/**
 * AuthProvider facade backed by Zustand (in-memory tokens + persisted non-sensitive profile)
 * and the centralized Axios authApi service.
 */
export function AuthProvider({ children }) {
  const qc = useQueryClient();
  const adminUser = useAuthStore((s) => s.adminUser);
  const customerUser = useAuthStore((s) => s.customerUser);
  const setAdminSession = useAuthStore((s) => s.setAdminSession);
  const setCustomerSession = useAuthStore((s) => s.setCustomerSession);
  const updateCustomerLocal = useAuthStore((s) => s.updateCustomerLocal);
  const clearAdminSession = useAuthStore((s) => s.clearAdminSession);
  const clearCustomerSession = useAuthStore((s) => s.clearCustomerSession);

  const loginAdmin = useCallback(
    async ({ email, password }) => {
      try {
        const session = await authApi.loginAdmin({ email, password });
        setAdminSession(session.user, {
          accessToken: session.accessToken,
          refreshToken: session.refreshToken ?? null,
        });
        qc.invalidateQueries({ queryKey: authKeys.me() });
        return { ok: true, user: session.user };
      } catch (err) {
        return { ok: false, error: normalizeApiError(err).message };
      }
    },
    [qc, setAdminSession]
  );

  const logoutAdmin = useCallback(() => {
    void authApi.logoutAdmin().catch(() => undefined);
    clearAdminSession();
    void clearPrivateCaches(qc);
  }, [qc, clearAdminSession]);

  const loginCustomer = useCallback(
    async ({ email, password }) => {
      try {
        const session = await authApi.loginCustomer({ email, password });
        setCustomerSession(session.user, {
          accessToken: session.accessToken,
          refreshToken: session.refreshToken ?? null,
        });
        qc.invalidateQueries({ queryKey: authKeys.me() });
        return { ok: true, user: session.user };
      } catch (err) {
        return { ok: false, error: normalizeApiError(err).message };
      }
    },
    [qc, setCustomerSession]
  );

  const registerCustomer = useCallback(
    async ({ name, email, phone, password }) => {
      try {
        const session = await authApi.registerCustomer({ name, email, phone, password });
        setCustomerSession(session.user, {
          accessToken: session.accessToken,
          refreshToken: session.refreshToken ?? null,
        });
        qc.invalidateQueries({ queryKey: authKeys.me() });
        return { ok: true, user: session.user };
      } catch (err) {
        return { ok: false, error: normalizeApiError(err).message };
      }
    },
    [qc, setCustomerSession]
  );

  const logoutCustomer = useCallback(() => {
    void authApi.logoutCustomer().catch(() => undefined);
    clearCustomerSession();
    void clearPrivateCaches(qc);
  }, [qc, clearCustomerSession]);

  const updateCustomerProfile = useCallback(
    (updates) => {
      updateCustomerLocal(updates);
      void authApi
        .updateProfile(updates)
        .then((updated) => {
          updateCustomerLocal(updated);
          qc.invalidateQueries({ queryKey: authKeys.me() });
        })
        .catch(() => undefined);
    },
    [qc, updateCustomerLocal]
  );

  const toggleSavedBusiness = useCallback(
    (businessId) => {
      const current = useAuthStore.getState().customerUser;
      if (!current) return;
      const existing = current.savedBusinessIds || [];
      const exists = existing.includes(businessId);
      const optimistic = exists
        ? existing.filter((id) => id !== businessId)
        : [...existing, businessId];
      // Optimistic update with rollback if backend call fails
      updateCustomerLocal({ savedBusinessIds: optimistic });
      void authApi
        .toggleSavedBusiness(businessId)
        .then((res) => {
          updateCustomerLocal({ savedBusinessIds: res.savedBusinessIds });
          qc.invalidateQueries({ queryKey: authKeys.me() });
        })
        .catch(() => {
          updateCustomerLocal({ savedBusinessIds: existing });
        });
    },
    [qc, updateCustomerLocal]
  );

  return (
    <AuthContext.Provider
      value={{
        adminUser,
        customerUser,
        isAdminAuthenticated: Boolean(adminUser && adminUser.role === 'admin'),
        isCustomerAuthenticated: Boolean(customerUser),
        loginAdmin,
        logoutAdmin,
        loginCustomer,
        registerCustomer,
        logoutCustomer,
        updateCustomerProfile,
        toggleSavedBusiness,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
