import axios, {
  type AxiosAdapter,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { env } from '../../config/env.ts';
import { AUTH_ENDPOINTS } from './endpoints.ts';
import { ApiError, normalizeApiError } from './errors.ts';
import type { ProgressEventInfo, RequestMetaConfig } from './types.ts';

declare module 'axios' {
  export interface AxiosRequestConfig {
    meta?: RequestMetaConfig;
    _authRetryCount?: number;
  }
  export interface InternalAxiosRequestConfig {
    meta?: RequestMetaConfig;
    _authRetryCount?: number;
  }
}

export interface AuthTokenHandlers {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  setTokens: (tokens: { accessToken: string; refreshToken?: string | null }) => void;
  onSessionExpired: () => void;
}

let tokenHandlers: AuthTokenHandlers = {
  getAccessToken: () => null,
  getRefreshToken: () => null,
  setTokens: () => undefined,
  onSessionExpired: () => undefined,
};

let lastSessionExpiredAt = 0;

export function configureAuthHandlers(handlers: AuthTokenHandlers): void {
  tokenHandlers = handlers;
}

export function serializeParams(params: Record<string, unknown>): string {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined && item !== null && item !== '') {
          searchParams.append(key, String(item));
        }
      }
    } else {
      searchParams.append(key, String(value));
    }
  }
  return searchParams.toString();
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function generateRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function safeDevLog(phase: 'REQ' | 'RES' | 'ERR', config: AxiosRequestConfig, detail?: unknown): void {
  if (!env.isDev || env.isTest) return;
  const method = (config.method ?? 'GET').toUpperCase();
  const url = config.url ?? '';
  // Never log Authorization headers, passwords, OTPs, tokens, or request bodies
  if (phase === 'ERR') {
    console.warn(`[API ${phase}] ${method} ${url}`, detail);
  }
}

function isIdempotentMethod(method?: string): boolean {
  const upper = (method ?? 'GET').toUpperCase();
  return upper === 'GET' || upper === 'HEAD' || upper === 'OPTIONS';
}

function isRefreshOrAuthAttempt(url?: string): boolean {
  if (!url) return false;
  return (
    url.includes(AUTH_ENDPOINTS.REFRESH) ||
    url.includes(AUTH_ENDPOINTS.LOGIN_CUSTOMER) ||
    url.includes(AUTH_ENDPOINTS.LOGIN_ADMIN) ||
    url.includes(AUTH_ENDPOINTS.REGISTER_CUSTOMER)
  );
}

// Single-flight 401 refresh coordination
interface QueuedRequest {
  resolve: (token: string | null) => void;
  reject: (err: ApiError) => void;
}

let isRefreshing = false;
let pendingQueue: QueuedRequest[] = [];

function flushPendingQueue(err: ApiError | null, newAccessToken: string | null): void {
  const queue = [...pendingQueue];
  pendingQueue = [];
  for (const item of queue) {
    if (err) item.reject(err);
    else item.resolve(newAccessToken);
  }
}

function createBaseConfig(): AxiosRequestConfig {
  return {
    baseURL: env.apiUrl,
    timeout: env.apiTimeoutMs,
    withCredentials: env.withCredentials,
    headers: {
      Accept: 'application/json',
    },
    paramsSerializer: {
      serialize: serializeParams,
    },
  };
}

/** Public client — never attaches bearer tokens and never runs refresh loops. */
export const publicApiClient: AxiosInstance = axios.create(createBaseConfig());

/** Authenticated client — attaches Bearer token, CSRF header, request ID, and single-flight 401 refresh. */
export const apiClient: AxiosInstance = axios.create(createBaseConfig());

/**
 * Registers an optional Axios adapter (used in mock mode so the app works
 * reliably inside iframes, offline, and static Vite previews with no backend).
 */
export function setApiAdapter(adapter: AxiosAdapter | undefined): void {
  publicApiClient.defaults.adapter = adapter;
  apiClient.defaults.adapter = adapter;
}

function attachCommonRequestHeaders(config: InternalAxiosRequestConfig): InternalAxiosRequestConfig {
  config.headers = config.headers ?? {};
  if (!config.headers['X-Request-Id']) {
    config.headers['X-Request-Id'] = generateRequestId();
  }
  // Let the browser generate multipart boundaries for FormData payloads
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  } else if (config.data !== undefined && !config.headers['Content-Type']) {
    config.headers['Content-Type'] = 'application/json';
  }
  if (env.withCredentials && !isIdempotentMethod(config.method)) {
    const csrfToken = readCookie(env.csrfCookieName);
    if (csrfToken && !config.headers[env.csrfHeaderName]) {
      config.headers[env.csrfHeaderName] = csrfToken;
    }
  }
  safeDevLog('REQ', config);
  return config;
}

publicApiClient.interceptors.request.use(attachCommonRequestHeaders);
publicApiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = normalizeApiError(error);
    if (!normalized.isCancelled) safeDevLog('ERR', error?.config ?? {}, `${normalized.status} ${normalized.code}`);
    return Promise.reject(normalized);
  }
);

apiClient.interceptors.request.use((config) => {
  attachCommonRequestHeaders(config);
  if (!config.meta?.skipAuth) {
    const token = tokenHandlers.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

function notifySessionExpiredOnce(): void {
  const now = Date.now();
  if (now - lastSessionExpiredAt > 3000) {
    lastSessionExpiredAt = now;
    tokenHandlers.onSessionExpired();
  }
}

async function performTokenRefresh(): Promise<string | null> {
  const refreshToken = tokenHandlers.getRefreshToken();
  const response = await publicApiClient.post<{
    data?: { accessToken?: string; refreshToken?: string };
    accessToken?: string;
    refreshToken?: string;
  }>(
    AUTH_ENDPOINTS.REFRESH,
    refreshToken ? { refreshToken } : {},
    { meta: { skipAuth: true, skipAuthRefresh: true, silent: true } }
  );
  const payload = response.data?.data ?? response.data;
  const nextAccess = payload?.accessToken ?? null;
  if (!nextAccess) {
    throw new ApiError({
      status: 401,
      code: 'REFRESH_FAILED',
      message: 'Your session has expired. Please sign in again.',
      isSessionExpired: true,
    });
  }
  tokenHandlers.setTokens({
    accessToken: nextAccess,
    refreshToken: payload?.refreshToken ?? refreshToken,
  });
  return nextAccess;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const normalized = normalizeApiError(error);
    const originalConfig = error?.config as InternalAxiosRequestConfig | undefined;

    if (normalized.isCancelled || !originalConfig) {
      return Promise.reject(normalized);
    }

    const retryAllowed =
      originalConfig.meta?.allowAuthRetry !== undefined
        ? originalConfig.meta.allowAuthRetry
        : isIdempotentMethod(originalConfig.method);

    const eligibleForRefresh =
      normalized.status === 401 &&
      !originalConfig.meta?.skipAuthRefresh &&
      !originalConfig.meta?.skipAuth &&
      !isRefreshOrAuthAttempt(originalConfig.url) &&
      (originalConfig._authRetryCount ?? 0) === 0;

    if (!eligibleForRefresh) {
      if (!normalized.isCancelled) {
        safeDevLog('ERR', originalConfig, `${normalized.status} ${normalized.code}`);
      }
      return Promise.reject(normalized);
    }

    if (isRefreshing) {
      try {
        const nextToken = await new Promise<string | null>((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        });
        if (!retryAllowed) {
          return Promise.reject(normalized);
        }
        originalConfig._authRetryCount = 1;
        if (nextToken) {
          originalConfig.headers = originalConfig.headers ?? {};
          originalConfig.headers.Authorization = `Bearer ${nextToken}`;
        }
        return apiClient.request(originalConfig);
      } catch (refreshErr) {
        return Promise.reject(normalizeApiError(refreshErr));
      }
    }

    isRefreshing = true;
    try {
      const nextToken = await performTokenRefresh();
      flushPendingQueue(null, nextToken);
      if (!retryAllowed) {
        return Promise.reject(
          new ApiError({
            status: 401,
            code: 'RETRY_BLOCKED_NON_IDEMPOTENT',
            message: 'Your session was refreshed. Please submit the action again.',
            isRetryable: false,
          })
        );
      }
      originalConfig._authRetryCount = 1;
      if (nextToken) {
        originalConfig.headers = originalConfig.headers ?? {};
        originalConfig.headers.Authorization = `Bearer ${nextToken}`;
      }
      return apiClient.request(originalConfig);
    } catch (refreshErr) {
      const refreshError = normalizeApiError(refreshErr);
      flushPendingQueue(refreshError, null);
      notifySessionExpiredOnce();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

// --- Typed Request Helpers ---

export async function apiGet<T>(
  url: string,
  config?: AxiosRequestConfig,
  client: AxiosInstance = apiClient
): Promise<T> {
  const response: AxiosResponse<T> = await client.get<T>(url, config);
  return response.data;
}

export async function apiPost<T, B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig,
  client: AxiosInstance = apiClient
): Promise<T> {
  const response: AxiosResponse<T> = await client.post<T>(url, body, config);
  return response.data;
}

export async function apiPut<T, B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig,
  client: AxiosInstance = apiClient
): Promise<T> {
  const response: AxiosResponse<T> = await client.put<T>(url, body, config);
  return response.data;
}

export async function apiPatch<T, B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig,
  client: AxiosInstance = apiClient
): Promise<T> {
  const response: AxiosResponse<T> = await client.patch<T>(url, body, config);
  return response.data;
}

export async function apiDelete<T>(
  url: string,
  config?: AxiosRequestConfig,
  client: AxiosInstance = apiClient
): Promise<T> {
  const response: AxiosResponse<T> = await client.delete<T>(url, config);
  return response.data;
}

export async function apiUpload<T>(
  url: string,
  formData: FormData,
  options?: {
    signal?: AbortSignal;
    onProgress?: (event: ProgressEventInfo) => void;
    meta?: RequestMetaConfig;
  }
): Promise<T> {
  const response: AxiosResponse<T> = await apiClient.post<T>(url, formData, {
    signal: options?.signal,
    meta: { allowAuthRetry: false, ...options?.meta },
    onUploadProgress: (evt) => {
      if (!options?.onProgress) return;
      const total = evt.total ?? undefined;
      const percent = total && total > 0 ? Math.min(100, Math.round((evt.loaded / total) * 100)) : 0;
      options.onProgress({ loaded: evt.loaded, total, percent });
    },
  });
  return response.data;
}

export async function apiDownload(
  url: string,
  filename: string,
  options?: {
    params?: Record<string, unknown>;
    signal?: AbortSignal;
    onProgress?: (event: ProgressEventInfo) => void;
  }
): Promise<Blob> {
  const response = await apiClient.get<Blob>(url, {
    params: options?.params,
    responseType: 'blob',
    signal: options?.signal,
    onDownloadProgress: (evt) => {
      if (!options?.onProgress) return;
      const total = evt.total ?? undefined;
      const percent = total && total > 0 ? Math.min(100, Math.round((evt.loaded / total) * 100)) : 0;
      options.onProgress({ loaded: evt.loaded, total, percent });
    },
  });
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const objectUrl = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  }
  return response.data;
}
