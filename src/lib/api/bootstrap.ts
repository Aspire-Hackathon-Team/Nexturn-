import { toast } from 'sonner';
import { env } from '../../config/env.ts';
import { configureAuthHandlers, setApiAdapter } from './client.ts';
import { createMockAxiosAdapter } from '../../mocks/axiosMockAdapter.ts';
import { useAuthStore } from '../../stores/authStore.ts';
import { clearPrivateCaches } from '../query/queryClient.ts';

let bootstrapped = false;

/**
 * Initializes the centralized API architecture once at app startup:
 * - Connects Axios auth interceptors to the in-memory Zustand session store
 * - Uses the in-process mock Axios adapter in mock mode (works in iframes & offline)
 * - Leaves Axios on real HTTP transport when VITE_API_MODE="live" and VITE_API_URL is set
 */
export function bootstrapApiLayer(): void {
  if (bootstrapped) return;
  bootstrapped = true;

  configureAuthHandlers({
    getAccessToken: () => useAuthStore.getState().accessToken,
    getRefreshToken: () => useAuthStore.getState().refreshToken,
    setTokens: (tokens) => useAuthStore.getState().setTokens(tokens),
    onSessionExpired: () => {
      useAuthStore.getState().clearAllSessions();
      void clearPrivateCaches();
      toast.error('Your session has expired. Please sign in again.', {
        id: 'session-expired',
      });
    },
  });

  if (env.apiMode === 'mock') {
    setApiAdapter(createMockAxiosAdapter(0));
  } else {
    setApiAdapter(undefined);
  }
}

export async function maybeStartMswBrowser(): Promise<void> {
  if (!env.isDev || !env.enableMswBrowser || env.apiMode === 'live') return;
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const { mockWorker } = await import('../../mocks/browser.ts');
    await mockWorker.start();
  } catch {
    // Gracefully fall back to the in-process mock adapter in restricted iframes
  }
}
