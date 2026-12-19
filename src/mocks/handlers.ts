import { http, HttpResponse } from 'msw';
import { dispatchMockRequest } from './routeHandlers.ts';

function toParams(requestUrl: string): Record<string, string | string[]> {
  const url = new URL(requestUrl);
  const out: Record<string, string | string[]> = {};
  for (const [k, v] of url.searchParams.entries()) {
    if (k in out) {
      out[k] = Array.isArray(out[k]) ? [...(out[k] as string[]), v] : [out[k] as string, v];
    } else {
      out[k] = v;
    }
  }
  return out;
}

async function handle(request: Request) {
  const url = new URL(request.url);
  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });

  let body: unknown = undefined;
  const contentType = request.headers.get('content-type') || '';
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    if (contentType.includes('multipart/form-data')) {
      body = await request.formData();
    } else if (contentType.includes('application/json')) {
      try {
        body = await request.json();
      } catch {
        body = undefined;
      }
    }
  }

  const result = dispatchMockRequest({
    method: request.method,
    path: url.pathname,
    params: toParams(request.url),
    body,
    headers,
  });

  return HttpResponse.json(result.body as Record<string, unknown>, {
    status: result.status,
    headers: result.headers,
  });
}

/**
 * MSW v2 handlers mirroring NexTurn's full REST contract.
 * Used by both setupServer() in tests and optional setupWorker() in development.
 */
export const handlers = [
  http.all('/api/v1/*', ({ request }) => handle(request)),
  http.all('*/api/v1/*', ({ request }) => handle(request)),
];
