import axios, { AxiosError, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { dispatchMockRequest } from './routeHandlers.ts';

function parseQueryParams(url: string, configParams?: unknown): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {};
  const queryIdx = url.indexOf('?');
  if (queryIdx !== -1) {
    const sp = new URLSearchParams(url.slice(queryIdx + 1));
    for (const [k, v] of sp.entries()) {
      if (k in out) {
        out[k] = Array.isArray(out[k]) ? [...(out[k] as string[]), v] : [out[k] as string, v];
      } else {
        out[k] = v;
      }
    }
  }
  if (configParams && typeof configParams === 'object') {
    for (const [k, v] of Object.entries(configParams as Record<string, unknown>)) {
      if (v === undefined || v === null || v === '') continue;
      if (Array.isArray(v)) out[k] = v.map(String);
      else out[k] = String(v);
    }
  }
  return out;
}

function parseBody(data: unknown): unknown {
  if (typeof data === 'string') {
    try {
      return JSON.parse(data);
    } catch {
      return data;
    }
  }
  return data;
}

function normalizeHeaders(headers: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!headers || typeof headers !== 'object') return out;
  const candidate = headers as { toJSON?: () => Record<string, unknown> };
  const raw = typeof candidate.toJSON === 'function' ? candidate.toJSON() : (headers as Record<string, unknown>);
  for (const [k, v] of Object.entries(raw)) {
    if (v !== undefined && v !== null) out[k.toLowerCase()] = String(v);
  }
  return out;
}

/**
 * In-process Axios adapter used in mock mode so NexTurn runs reliably
 * in iframes, offline, and static Vite builds without needing a Service Worker.
 */
export function createMockAxiosAdapter(delayMs = 0): AxiosAdapter {
  return async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
    if (config.signal?.aborted) {
      throw new axios.CanceledError('Request cancelled', config);
    }

    if (delayMs > 0) {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, delayMs);
        config.signal?.addEventListener?.(
          'abort',
          () => {
            clearTimeout(timer);
            reject(new axios.CanceledError('Request cancelled', config));
          },
          { once: true }
        );
      });
    }

    const fullPath = config.url ?? '/';
    const result = dispatchMockRequest({
      method: config.method ?? 'GET',
      path: fullPath,
      params: parseQueryParams(fullPath, config.params),
      body: parseBody(config.data),
      headers: normalizeHeaders(config.headers),
    });

    const response: AxiosResponse = {
      data: result.body,
      status: result.status,
      statusText: result.status >= 400 ? 'Error' : 'OK',
      headers: result.headers ?? {},
      config,
    };

    if (result.status >= 400) {
      throw new AxiosError(
        `Request failed with status code ${result.status}`,
        result.status >= 500 ? 'ERR_BAD_RESPONSE' : 'ERR_BAD_REQUEST',
        config,
        undefined,
        response
      );
    }

    return response;
  };
}
