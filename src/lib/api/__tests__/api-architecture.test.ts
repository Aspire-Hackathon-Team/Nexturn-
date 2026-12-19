import test from 'node:test';
import assert from 'node:assert/strict';
import axios, { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { parseEnv } from '../../../config/env.ts';
import {
  ApiError,
  computeRetryDelay,
  normalizeApiError,
  shouldRetryApiError,
} from '../errors.ts';
import {
  apiClient,
  apiGet,
  apiPost,
  configureAuthHandlers,
  publicApiClient,
  serializeParams,
  setApiAdapter,
} from '../client.ts';
import { AUTH_ENDPOINTS, BUSINESS_ENDPOINTS, QUEUE_ENDPOINTS } from '../endpoints.ts';
import { createQueryClient, clearPrivateCaches } from '../../query/queryClient.ts';
import { appointmentKeys, businessKeys, queueKeys } from '../../query/queryKeys.ts';
import { dispatchMockRequest } from '../../../mocks/routeHandlers.ts';

test('env validation defaults safely to Vite mock mode without VITE_API_URL', () => {
  const cfg = parseEnv({ MODE: 'development', VITE_API_URL: '' });
  assert.equal(cfg.appEnv, 'development');
  assert.equal(cfg.apiMode, 'mock');
  assert.equal(cfg.apiUrl, '/api/v1');
  assert.equal(cfg.apiTimeoutMs, 15_000);
});

test('env validation switches to live mode when VITE_API_URL is set', () => {
  const cfg = parseEnv({ MODE: 'production', VITE_API_URL: 'https://api.nexturn.pk/v1/' });
  assert.equal(cfg.appEnv, 'production');
  assert.equal(cfg.apiMode, 'live');
  assert.equal(cfg.apiUrl, 'https://api.nexturn.pk/v1');
});

test('query parameter serialization skips empty values and expands arrays', () => {
  const out = serializeParams({ city: 'Karachi', empty: '', tags: ['a', 'b'], nil: null });
  assert.equal(out, 'city=Karachi&tags=a&tags=b');
});

test('normalizeApiError handles HTTP statuses, validation errors, timeouts, and cancellation', () => {
  const cancelled = normalizeApiError(new axios.CanceledError('aborted'));
  assert.equal(cancelled.isCancelled, true);
  assert.equal(shouldRetryApiError(0, cancelled), false);

  const timeout = normalizeApiError(new AxiosError('timeout of 5000ms exceeded', 'ECONNABORTED'));
  assert.equal(timeout.isTimeout, true);
  assert.equal(shouldRetryApiError(0, timeout), true);

  const reqCfg = { headers: {} } as InternalAxiosRequestConfig;
  const valErr = normalizeApiError(
    new AxiosError('Validation', 'ERR_BAD_REQUEST', reqCfg, undefined, {
      status: 422,
      statusText: 'Unprocessable Entity',
      headers: { 'x-request-id': 'req-123' },
      data: { code: 'VALIDATION_ERROR', message: 'Invalid input', errors: { phone: ['Enter PK mobile'] } },
      config: reqCfg,
    })
  );
  assert.equal(valErr.status, 422);
  assert.equal(valErr.requestId, 'req-123');
  assert.deepEqual(valErr.validationErrors, { phone: ['Enter PK mobile'] });
  assert.equal(shouldRetryApiError(0, valErr), false);

  const rateLimited = new ApiError({ status: 429, code: 'TOO_MANY_REQUESTS', message: 'Slow down', isRetryable: true, retryAfterMs: 4000 });
  assert.equal(shouldRetryApiError(0, rateLimited), true);
  assert.equal(computeRetryDelay(0, rateLimited), 4000);
});

test('single-flight 401 refresh queues concurrent GET requests and replays each once', async () => {
  let accessToken = 'expired-token';
  let refreshCalls = 0;
  let sessionExpiredCalls = 0;

  configureAuthHandlers({
    getAccessToken: () => accessToken,
    getRefreshToken: () => 'valid-refresh',
    setTokens: (tokens) => {
      accessToken = tokens.accessToken;
    },
    onSessionExpired: () => {
      sessionExpiredCalls += 1;
    },
  });

  const adapter: AxiosAdapter = async (config) => {
    if (config.url === AUTH_ENDPOINTS.REFRESH) {
      refreshCalls += 1;
      await new Promise((r) => setTimeout(r, 25));
      return {
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
        data: { data: { accessToken: 'fresh-token', refreshToken: 'fresh-refresh' } },
      };
    }

    const authHeader = config.headers?.Authorization;
    if (authHeader !== 'Bearer fresh-token') {
      throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        data: { message: 'Token expired' },
        config,
      });
    }

    return {
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
      data: { success: true, data: { ok: true, url: config.url } },
    };
  };

  setApiAdapter(adapter);

  const [r1, r2, r3] = await Promise.all([
    apiGet<{ data: { ok: boolean } }>('/appointments'),
    apiGet<{ data: { ok: boolean } }>('/customers'),
    apiGet<{ data: { ok: boolean } }>('/notifications'),
  ]);

  assert.equal(refreshCalls, 1, 'Only one refresh request should be sent for concurrent 401s');
  assert.equal(sessionExpiredCalls, 0);
  assert.equal(r1.data.ok, true);
  assert.equal(r2.data.ok, true);
  assert.equal(r3.data.ok, true);
  assert.equal(accessToken, 'fresh-token');
});

test('non-idempotent POST is not silently replayed after 401 refresh', async () => {
  let accessToken = 'expired-token';
  configureAuthHandlers({
    getAccessToken: () => accessToken,
    getRefreshToken: () => 'valid-refresh',
    setTokens: (tokens) => {
      accessToken = tokens.accessToken;
    },
    onSessionExpired: () => undefined,
  });

  const adapter: AxiosAdapter = async (config) => {
    if (config.url === AUTH_ENDPOINTS.REFRESH) {
      return {
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
        data: { data: { accessToken: 'new-token' } },
      };
    }
    throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
      status: 401,
      statusText: 'Unauthorized',
      headers: {},
      data: { message: 'Token expired' },
      config,
    });
  };
  setApiAdapter(adapter);

  await assert.rejects(
    () => apiPost('/appointments', { test: true }),
    (err: unknown) => err instanceof ApiError && err.code === 'RETRY_BLOCKED_NON_IDEMPOTENT'
  );
});

test('clearPrivateCaches removes private feature data while keeping public businesses', async () => {
  const qc = createQueryClient();
  qc.setQueryData(businessKeys.lists(), [{ id: 'biz_shifa_care' }]);
  qc.setQueryData(appointmentKeys.lists(), [{ id: 'apt_101' }]);
  qc.setQueryData(queueKeys.track('S-103'), { token: 'S-103' });

  await clearPrivateCaches(qc);

  assert.ok(qc.getQueryData(businessKeys.lists()), 'Public business cache should remain');
  assert.equal(qc.getQueryData(appointmentKeys.lists()), undefined, 'Private appointments should be cleared');
  assert.equal(qc.getQueryData(queueKeys.track('S-103')), undefined, 'Queue cache should be cleared');
});

test('mock route dispatcher serves NexTurn businesses, queue tracking, and auth validation', () => {
  const bizRes = dispatchMockRequest({ method: 'GET', path: BUSINESS_ENDPOINTS.LIST, params: { city: 'Karachi' } });
  assert.equal(bizRes.status, 200);
  const bizBody = bizRes.body as { success: boolean; data: { items: Array<{ city: string }> } };
  assert.equal(bizBody.success, true);
  assert.ok(bizBody.data.items.length >= 1);
  assert.equal(bizBody.data.items[0].city, 'Karachi');

  const trackRes = dispatchMockRequest({ method: 'GET', path: QUEUE_ENDPOINTS.TRACK_TOKEN('S-103') });
  assert.equal(trackRes.status, 200);

  const badLogin = dispatchMockRequest({ method: 'POST', path: AUTH_ENDPOINTS.LOGIN_CUSTOMER, body: { email: 'bad', password: '12' } });
  assert.equal(badLogin.status, 422);

  assert.equal(typeof publicApiClient.get, 'function');
  assert.equal(typeof apiClient.get, 'function');
});
