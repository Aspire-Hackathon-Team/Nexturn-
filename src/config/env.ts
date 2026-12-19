import { z } from 'zod';

const AppEnvEnum = z.enum(['development', 'staging', 'production', 'test']);
const ApiModeEnum = z.enum(['mock', 'live']);

const booleanString = z
  .union([z.boolean(), z.string()])
  .optional()
  .transform((val) => {
    if (typeof val === 'boolean') return val;
    if (typeof val === 'string') return val.toLowerCase() === 'true' || val === '1';
    return false;
  });

const envSchema = z.object({
  VITE_APP_ENV: AppEnvEnum.optional(),
  VITE_API_URL: z
    .string()
    .optional()
    .transform((val) => (val ?? '').trim().replace(/\/+$/, ''))
    .refine(
      (val) => val === '' || val.startsWith('/') || /^https?:\/\//i.test(val),
      'VITE_API_URL must be empty, a relative path, or an http(s) URL'
    ),
  VITE_API_MODE: ApiModeEnum.optional(),
  VITE_API_TIMEOUT_MS: z
    .union([z.number(), z.string()])
    .optional()
    .transform((val) => {
      const parsed = typeof val === 'number' ? val : Number(val);
      return Number.isFinite(parsed) && parsed >= 1000 ? Math.min(parsed, 120_000) : 15_000;
    }),
  VITE_API_WITH_CREDENTIALS: booleanString,
  VITE_CSRF_COOKIE_NAME: z.string().optional().transform((v) => v?.trim() || 'XSRF-TOKEN'),
  VITE_CSRF_HEADER_NAME: z.string().optional().transform((v) => v?.trim() || 'X-XSRF-TOKEN'),
  VITE_ENABLE_QUERY_DEVTOOLS: booleanString,
  VITE_ENABLE_MSW_BROWSER: booleanString,
});

export type AppEnv = z.infer<typeof AppEnvEnum>;
export type ApiMode = z.infer<typeof ApiModeEnum>;

export interface EnvConfig {
  appEnv: AppEnv;
  apiUrl: string;
  apiMode: ApiMode;
  apiTimeoutMs: number;
  withCredentials: boolean;
  csrfCookieName: string;
  csrfHeaderName: string;
  enableQueryDevtools: boolean;
  enableMswBrowser: boolean;
  isDev: boolean;
  isProd: boolean;
  isTest: boolean;
}

function readRawEnv(): Record<string, unknown> {
  // Support both Vite browser runtime (import.meta.env) and Node/test runtime (process.env)
  const viteEnv =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as Record<string, unknown>)
      : {};
  const nodeEnv =
    typeof globalThis !== 'undefined' && 'process' in globalThis
      ? ((globalThis as unknown as { process?: { env?: Record<string, unknown> } }).process?.env ?? {})
      : {};
  return {
    ...nodeEnv,
    ...viteEnv,
  };
}

export function parseEnv(raw: Record<string, unknown>): EnvConfig {
  const result = envSchema.safeParse(raw);
  const modeStr = typeof raw.MODE === 'string' ? raw.MODE : typeof raw.NODE_ENV === 'string' ? raw.NODE_ENV : 'development';
  const inferredAppEnv: AppEnv =
    modeStr === 'production'
      ? 'production'
      : modeStr === 'staging'
        ? 'staging'
        : modeStr === 'test'
          ? 'test'
          : 'development';

  if (!result.success) {
    if (inferredAppEnv === 'development') {
      console.warn('[env] Invalid environment configuration; falling back to safe mock defaults.');
    }
    return {
      appEnv: inferredAppEnv,
      apiUrl: '',
      apiMode: 'mock',
      apiTimeoutMs: 15_000,
      withCredentials: false,
      csrfCookieName: 'XSRF-TOKEN',
      csrfHeaderName: 'X-XSRF-TOKEN',
      enableQueryDevtools: inferredAppEnv === 'development',
      enableMswBrowser: false,
      isDev: inferredAppEnv === 'development',
      isProd: inferredAppEnv === 'production',
      isTest: inferredAppEnv === 'test',
    };
  }

  const data = result.data;
  const appEnv = data.VITE_APP_ENV ?? inferredAppEnv;
  const apiUrl = data.VITE_API_URL || '';
  // Default to mock mode whenever no backend URL is provided so demo builds stay functional
  const apiMode: ApiMode = data.VITE_API_MODE ?? (apiUrl ? 'live' : 'mock');

  return {
    appEnv,
    apiUrl: apiUrl || '/api/v1',
    apiMode,
    apiTimeoutMs: data.VITE_API_TIMEOUT_MS,
    withCredentials: data.VITE_API_WITH_CREDENTIALS,
    csrfCookieName: data.VITE_CSRF_COOKIE_NAME,
    csrfHeaderName: data.VITE_CSRF_HEADER_NAME,
    enableQueryDevtools:
      raw.VITE_ENABLE_QUERY_DEVTOOLS !== undefined
        ? data.VITE_ENABLE_QUERY_DEVTOOLS
        : appEnv === 'development',
    enableMswBrowser: data.VITE_ENABLE_MSW_BROWSER,
    isDev: appEnv === 'development',
    isProd: appEnv === 'production',
    isTest: appEnv === 'test',
  };
}

export const env: EnvConfig = parseEnv(readRawEnv());
