import { create } from 'zustand';
import { AUTH_STORAGE_KEY } from '../utils/constants.js';

export interface NotificationPreferences {
  inApp?: boolean;
  smsFuture?: boolean;
  whatsappFuture?: boolean;
  pushFuture?: boolean;
}

export interface CustomerUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer';
  savedBusinessIds: string[];
  notificationPrefs: NotificationPreferences;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'admin';
  title: string;
}

export interface SessionTokens {
  accessToken: string | null;
  refreshToken: string | null;
}

export const DEFAULT_CUSTOMER_USER: CustomerUser = {
  id: 'cus_1',
  name: 'Tehzeeb Fatima',
  email: 'tehzeeb.fatima@nexturn.pk',
  phone: '+92 300 4128901',
  role: 'customer',
  savedBusinessIds: ['biz_shifa_care', 'biz_saffron_salon'],
  notificationPrefs: {
    inApp: true,
    smsFuture: true,
    whatsappFuture: true,
    pushFuture: false,
  },
};

function loadPersistedUsers(): { adminUser: AdminUser | null; customerUser: CustomerUser | null } {
  if (typeof window === 'undefined') {
    return { adminUser: null, customerUser: DEFAULT_CUSTOMER_USER };
  }
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return { adminUser: null, customerUser: DEFAULT_CUSTOMER_USER };
    const parsed = JSON.parse(raw) as {
      adminUser?: AdminUser | null;
      customerUser?: CustomerUser | null;
    };
    let customerUser = parsed.customerUser ?? DEFAULT_CUSTOMER_USER;
    // Migrate legacy cached default profile smoothly
    if (customerUser && customerUser.id === 'cus_1' && customerUser.name === 'Fatima Zahra') {
      customerUser = {
        ...customerUser,
        name: 'Tehzeeb Fatima',
        email:
          customerUser.email === 'fatima.zahra@nexturn.pk'
            ? 'tehzeeb.fatima@nexturn.pk'
            : customerUser.email,
      };
    }
    return {
      adminUser: parsed.adminUser ?? null,
      customerUser,
    };
  } catch {
    return { adminUser: null, customerUser: DEFAULT_CUSTOMER_USER };
  }
}

function persistUsers(adminUser: AdminUser | null, customerUser: CustomerUser | null): void {
  if (typeof window === 'undefined') return;
  try {
    // Tokens stay in memory only (or HttpOnly cookies in live backend mode); never persist secrets
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ adminUser, customerUser }));
  } catch {
    // Ignore storage quota errors in restricted preview sessions
  }
}

interface AuthStoreState {
  adminUser: AdminUser | null;
  customerUser: CustomerUser | null;
  /** In-memory bearer access token (never logged or written to query keys). */
  accessToken: string | null;
  /** Optional in-memory refresh token when backend does not use HttpOnly cookies. */
  refreshToken: string | null;
  setAdminSession: (user: AdminUser, tokens?: Partial<SessionTokens>) => void;
  setCustomerSession: (user: CustomerUser, tokens?: Partial<SessionTokens>) => void;
  setTokens: (tokens: { accessToken: string; refreshToken?: string | null }) => void;
  updateCustomerLocal: (updates: Partial<CustomerUser>) => void;
  clearAdminSession: () => void;
  clearCustomerSession: () => void;
  clearAllSessions: () => void;
}

const initial = loadPersistedUsers();

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  adminUser: initial.adminUser,
  customerUser: initial.customerUser,
  accessToken: null,
  refreshToken: null,

  setAdminSession: (user, tokens) => {
    const { customerUser, accessToken, refreshToken } = get();
    persistUsers(user, customerUser);
    set({
      adminUser: user,
      accessToken: tokens?.accessToken ?? accessToken,
      refreshToken: tokens?.refreshToken ?? refreshToken,
    });
  },

  setCustomerSession: (user, tokens) => {
    const { adminUser, accessToken, refreshToken } = get();
    persistUsers(adminUser, user);
    set({
      customerUser: user,
      accessToken: tokens?.accessToken ?? accessToken,
      refreshToken: tokens?.refreshToken ?? refreshToken,
    });
  },

  setTokens: ({ accessToken, refreshToken }) => {
    set((state) => ({
      accessToken,
      refreshToken: refreshToken !== undefined ? refreshToken : state.refreshToken,
    }));
  },

  updateCustomerLocal: (updates) => {
    const { adminUser, customerUser } = get();
    if (!customerUser) return;
    const nextCustomer = { ...customerUser, ...updates };
    persistUsers(adminUser, nextCustomer);
    set({ customerUser: nextCustomer });
  },

  clearAdminSession: () => {
    const { customerUser } = get();
    persistUsers(null, customerUser);
    set({ adminUser: null, accessToken: null, refreshToken: null });
  },

  clearCustomerSession: () => {
    const { adminUser } = get();
    persistUsers(adminUser, null);
    set({ customerUser: null, accessToken: null, refreshToken: null });
  },

  clearAllSessions: () => {
    persistUsers(null, null);
    set({ adminUser: null, customerUser: null, accessToken: null, refreshToken: null });
  },
}));
