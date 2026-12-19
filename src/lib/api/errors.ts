import axios from 'axios';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import type { ApiErrorResponseBody, ValidationErrors } from './types.ts';

export interface ApiErrorOptions {
  status: number;
  message: string;
  code: string;
  validationErrors?: ValidationErrors;
  requestId?: string;
  isNetworkError?: boolean;
  isTimeout?: boolean;
  isCancelled?: boolean;
  isRetryable?: boolean;
  retryAfterMs?: number;
  isSessionExpired?: boolean;
}

const HTTP_STATUS_DEFAULTS: Record<number, { code: string; message: string; retryable: boolean }> = {
  400: { code: 'BAD_REQUEST', message: 'The request could not be processed. Please review your details and try again.', retryable: false },
  401: { code: 'UNAUTHORIZED', message: 'Your session has expired. Please sign in again.', retryable: false },
  403: { code: 'FORBIDDEN', message: 'You do not have permission to perform this action.', retryable: false },
  404: { code: 'NOT_FOUND', message: 'The requested record could not be found.', retryable: false },
  405: { code: 'METHOD_NOT_ALLOWED', message: 'This action is not supported by the server.', retryable: false },
  408: { code: 'REQUEST_TIMEOUT', message: 'The request took too long to complete. Please try again.', retryable: true },
  409: { code: 'CONFLICT', message: 'This action conflicts with existing data. Please refresh and try again.', retryable: false },
  413: { code: 'PAYLOAD_TOO_LARGE', message: 'The uploaded file or data exceeds the maximum allowed size.', retryable: false },
  422: { code: 'VALIDATION_ERROR', message: 'Please check the highlighted fields and try again.', retryable: false },
  429: { code: 'TOO_MANY_REQUESTS', message: 'Too many requests. Please wait a moment before trying again.', retryable: true },
  500: { code: 'INTERNAL_SERVER_ERROR', message: 'Something went wrong on the server. Please try again shortly.', retryable: true },
  502: { code: 'BAD_GATEWAY', message: 'The service is temporarily unreachable. Please try again.', retryable: true },
  503: { code: 'SERVICE_UNAVAILABLE', message: 'The service is temporarily unavailable. Please try again shortly.', retryable: true },
  504: { code: 'GATEWAY_TIMEOUT', message: 'The server took too long to respond. Please try again.', retryable: true },
};

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly validationErrors: ValidationErrors;
  public readonly requestId?: string;
  public readonly isNetworkError: boolean;
  public readonly isTimeout: boolean;
  public readonly isCancelled: boolean;
  public readonly isRetryable: boolean;
  public readonly retryAfterMs?: number;
  public readonly isSessionExpired: boolean;

  constructor(options: ApiErrorOptions) {
    super(options.message);
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code;
    this.validationErrors = options.validationErrors ?? {};
    this.requestId = options.requestId;
    this.isNetworkError = Boolean(options.isNetworkError);
    this.isTimeout = Boolean(options.isTimeout);
    this.isCancelled = Boolean(options.isCancelled);
    this.isRetryable = Boolean(options.isRetryable);
    this.retryAfterMs = options.retryAfterMs;
    this.isSessionExpired = Boolean(options.isSessionExpired);
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

function normalizeValidationErrors(
  rawErrors?: Record<string, string[] | string>
): ValidationErrors {
  if (!rawErrors || typeof rawErrors !== 'object') return {};
  const normalized: ValidationErrors = {};
  for (const [field, value] of Object.entries(rawErrors)) {
    if (Array.isArray(value)) {
      const cleaned = value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
      if (cleaned.length > 0) normalized[field] = cleaned;
    } else if (typeof value === 'string' && value.trim().length > 0) {
      normalized[field] = [value.trim()];
    }
  }
  return normalized;
}

function parseRetryAfterMs(headerValue: unknown, bodyRetryAfter?: number): number | undefined {
  if (typeof bodyRetryAfter === 'number' && Number.isFinite(bodyRetryAfter) && bodyRetryAfter > 0) {
    return bodyRetryAfter * 1000;
  }
  if (typeof headerValue === 'string') {
    const seconds = Number(headerValue);
    if (Number.isFinite(seconds) && seconds > 0) return seconds * 1000;
    const dateMs = Date.parse(headerValue);
    if (Number.isFinite(dateMs)) return Math.max(0, dateMs - Date.now());
  }
  return undefined;
}

function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export function normalizeApiError(error: unknown): ApiError {
  if (isApiError(error)) return error;

  if (axios.isCancel(error)) {
    return new ApiError({
      status: 0,
      code: 'REQUEST_CANCELLED',
      message: 'Request cancelled.',
      isCancelled: true,
      isRetryable: false,
    });
  }

  if (error instanceof DOMException && error.name === 'AbortError') {
    return new ApiError({
      status: 0,
      code: 'REQUEST_CANCELLED',
      message: 'Request cancelled.',
      isCancelled: true,
      isRetryable: false,
    });
  }

  if (axios.isAxiosError<ApiErrorResponseBody>(error)) {
    const code = error.code ?? '';
    if (code === 'ERR_CANCELED') {
      return new ApiError({
        status: 0,
        code: 'REQUEST_CANCELLED',
        message: 'Request cancelled.',
        isCancelled: true,
        isRetryable: false,
      });
    }

    if (code === 'ECONNABORTED' || code === 'ETIMEDOUT' || /timeout/i.test(error.message)) {
      return new ApiError({
        status: 408,
        code: 'TIMEOUT',
        message: 'The request timed out. Please check your connection and try again.',
        isTimeout: true,
        isRetryable: true,
      });
    }

    if (!error.response) {
      return new ApiError({
        status: 0,
        code: isOffline() ? 'OFFLINE' : 'NETWORK_ERROR',
        message: isOffline()
          ? 'You appear to be offline. Please check your internet connection.'
          : 'Unable to reach the server. Please check your connection and try again.',
        isNetworkError: true,
        isRetryable: true,
      });
    }

    const { status, data, headers } = error.response;
    const statusDefaults = HTTP_STATUS_DEFAULTS[status] ?? {
      code: status >= 500 ? 'SERVER_ERROR' : 'REQUEST_ERROR',
      message: status >= 500
        ? 'An unexpected server error occurred. Please try again.'
        : 'The request could not be completed.',
      retryable: status >= 500,
    };

    const safeBody = data && typeof data === 'object' ? data : {};
    const requestIdHeader = headers?.['x-request-id'];
    const requestId =
      typeof safeBody.requestId === 'string'
        ? safeBody.requestId
        : typeof requestIdHeader === 'string'
          ? requestIdHeader
          : undefined;

    const serverMsg =
      typeof safeBody.message === 'string' && safeBody.message.trim().length > 0 && safeBody.message.length < 280
        ? safeBody.message.trim()
        : typeof safeBody.error === 'string' && safeBody.error.trim().length > 0 && safeBody.error.length < 280
          ? safeBody.error.trim()
          : statusDefaults.message;

    // Never leak stack traces or raw HTML error pages
    const sanitizedMessage = /<\/?[a-z][\s\S]*>/i.test(serverMsg) || /\bat\s+\S+\s+\(/.test(serverMsg)
      ? statusDefaults.message
      : serverMsg;

    return new ApiError({
      status,
      code: typeof safeBody.code === 'string' ? safeBody.code : statusDefaults.code,
      message: sanitizedMessage,
      validationErrors: normalizeValidationErrors(safeBody.errors),
      requestId,
      isRetryable: statusDefaults.retryable,
      retryAfterMs: parseRetryAfterMs(headers?.['retry-after'], safeBody.retryAfter),
      isSessionExpired: status === 401,
    });
  }

  return new ApiError({
    status: 500,
    code: 'UNEXPECTED_ERROR',
    message: 'An unexpected error occurred. Please try again.',
    isRetryable: false,
  });
}

/**
 * Maps normalized backend validation errors directly onto React Hook Form fields.
 * Returns true if at least one field error was mapped.
 */
export function mapValidationErrorsToForm<TFieldValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TFieldValues>,
  fieldMap?: Record<string, Path<TFieldValues>>
): boolean {
  if (!isApiError(error)) return false;
  const entries = Object.entries(error.validationErrors);
  if (entries.length === 0) return false;

  for (const [field, messages] of entries) {
    const firstMsg = messages[0];
    if (!firstMsg) continue;
    const mappedField = (fieldMap?.[field] ?? field) as Path<TFieldValues>;
    setError(mappedField, { type: 'server', message: firstMsg });
  }
  return true;
}

export function shouldRetryApiError(failureCount: number, error: unknown, maxRetries = 2): boolean {
  if (failureCount >= maxRetries) return false;
  const apiError = normalizeApiError(error);
  if (apiError.isCancelled) return false;
  if ([400, 401, 403, 404, 405, 409, 413, 422].includes(apiError.status)) return false;
  return apiError.isRetryable || apiError.isNetworkError || apiError.isTimeout;
}

export function computeRetryDelay(attemptIndex: number, error: unknown): number {
  const apiError = normalizeApiError(error);
  if (apiError.retryAfterMs && apiError.retryAfterMs > 0) {
    return Math.min(apiError.retryAfterMs, 30_000);
  }
  return Math.min(1000 * 2 ** attemptIndex, 10_000);
}
