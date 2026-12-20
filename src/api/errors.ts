import axios from 'axios';

/** Messages per form field, as sent by the API in `error.fields`. */
export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  status: number;
  /** Stable name for programs, for example `slot_unavailable`. */
  code: string;
  fields: FieldErrors;
  retryAfterSeconds?: number;

  constructor(status: number, code: string, message: string, fields: FieldErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (axios.isCancel(error)) return new ApiError(0, 'cancelled', 'Request cancelled.');
  if (!axios.isAxiosError(error)) {
    return new ApiError(0, 'unexpected', 'Something went wrong. Please try again.');
  }
  if (!error.response) {
    return error.code === 'ECONNABORTED'
      ? new ApiError(0, 'timeout', 'The server took too long to answer. Please try again.')
      : new ApiError(0, 'network', 'We cannot reach the server. Please check your connection.');
  }

  const { status, data, headers } = error.response;
  const body = data?.error;
  const result = body?.message
    ? new ApiError(status, body.code ?? 'error', body.message, flatten(body.fields))
    : new ApiError(status, 'server_error', 'The server had a problem. Please try again shortly.');
  const wait = Number(headers?.['retry-after']);
  if (wait > 0) result.retryAfterSeconds = wait;
  return result;
}

function flatten(fields: unknown): FieldErrors {
  const result: FieldErrors = {};
  for (const [name, value] of Object.entries(fields ?? {})) {
    const messages = [value].flat(5).map((item) => (typeof item === 'string' ? item : firstText(item)));
    result[name] = messages.filter(Boolean);
  }
  return result;
}

/** Lists of rows (opening hours, shifts) return their errors nested per row. */
function firstText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object') {
    for (const item of Object.values(value)) {
      const text = firstText(item);
      if (text) return text;
    }
  }
  return '';
}

/** One readable sentence: the field message when there is one, otherwise the general message. */
export function errorText(error: unknown): string {
  const { message, fields } = toApiError(error);
  return Object.values(fields).flat()[0] ?? message;
}

/** First message per field, ready for the `error` prop of inputs. */
export function fieldErrors(error: unknown): Record<string, string> {
  if (!error) return {};
  const { fields } = toApiError(error);
  return Object.fromEntries(Object.entries(fields).map(([name, list]) => [name, list[0]]));
}
