import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import { API_URL } from '../config/env.ts';
import { toApiError } from './errors.ts';
import { endSession, getAccessToken, getRefreshToken, replaceTokens } from './session.ts';

type Config = InternalAxiosRequestConfig & { _retried?: boolean };

/** The free server sleeps when nobody uses it and needs about a minute to wake up. */
const TIMEOUT = 90_000;

export const http = axios.create({
  baseURL: API_URL,
  timeout: TIMEOUT,
  // ?status=PENDING&status=CONFIRMED
  paramsSerializer: { indexes: null },
});

let refreshing: Promise<void> | null = null;

/** Each refresh token works once, so only one refresh may run at a time, across all tabs. */
export function refreshSession(): Promise<void> {
  const usedBefore = getRefreshToken();
  refreshing ??= withLock(async () => {
    // Another tab may have refreshed while we waited: always read the newest token.
    const refresh = getRefreshToken();
    if (!refresh) throw new Error('Signed out');
    const { data } = await axios.post(`${API_URL}/auth/refresh/`, { refresh }, { timeout: TIMEOUT });
    replaceTokens(data);
  })
    .catch((error) => {
      // Sign out only when the server refuses the token, not when the connection fails.
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        if (getRefreshToken() === usedBefore) endSession();
      }
      throw error;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

function withLock<T>(work: () => Promise<T>): Promise<T> {
  const locks = globalThis.navigator?.locks;
  return locks ? (locks.request('nexturn-refresh', work) as Promise<T>) : work();
}

http.interceptors.request.use(async (config) => {
  // After a page reload there is a session but no access token yet.
  if (!getAccessToken() && getRefreshToken() && !config.url?.startsWith('auth/login')) {
    await refreshSession().catch((error) => {
      if (getRefreshToken()) throw error;
    });
  }
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(undefined, async (error) => {
  const config = error?.config as Config | undefined;
  const code = error?.response?.data?.error?.code;
  const expired = error?.response?.status === 401 && code !== 'invalid_credentials';
  if (expired && config && !config._retried && getRefreshToken()) {
    config._retried = true;
    const sent = config.headers.Authorization;
    if (sent === `Bearer ${getAccessToken()}`) await refreshSession().catch(() => undefined);
    // A 401 means the server did nothing, so repeating is safe for every kind of request.
    return http.request(config);
  }
  throw toApiError(error);
});

/** Leaves out empty filters. */
function clean(params?: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(params ?? {}).filter(([, value]) => value !== undefined && value !== null && value !== '')
  );
}

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Paths have no slash at the start and always one at the end: `api.get('businesses/')`. */
export const api = {
  get: (path: string, params?: Record<string, unknown>, signal?: AbortSignal): Promise<Json> =>
    http.get(path, { params: clean(params), signal }).then((reply) => reply.data),
  post: (path: string, body?: unknown, config?: AxiosRequestConfig): Promise<Json> =>
    http.post(path, body, config).then((reply) => reply.data),
  put: (path: string, body?: unknown): Promise<Json> => http.put(path, body).then((reply) => reply.data),
  patch: (path: string, body?: unknown): Promise<Json> => http.patch(path, body).then((reply) => reply.data),
  delete: (path: string): Promise<Json> => http.delete(path).then((reply) => reply.data),

  async download(path: string, params: Record<string, unknown>, filename: string) {
    const reply = await http.get(path, { params: clean(params), responseType: 'blob' });
    const url = URL.createObjectURL(reply.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  },
};
