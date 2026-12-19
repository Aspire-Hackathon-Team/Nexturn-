export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  requestId?: string;
  timestamp?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  nextCursor?: string | null;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  cursor?: string;
}

export interface SearchParams {
  search?: string;
}

export interface SortParams {
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export type FilterValue = string | number | boolean | null | undefined | Array<string | number>;

export type FilterParams = Record<string, FilterValue>;

export interface ListQueryParams extends PaginationParams, SearchParams, SortParams {
  [key: string]: FilterValue;
}

export type ValidationErrors = Record<string, string[]>;

export interface ApiErrorResponseBody {
  message?: string;
  error?: string;
  code?: string;
  errors?: Record<string, string[] | string>;
  requestId?: string;
  retryAfter?: number;
}

export interface UploadResponse {
  id: string;
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface ProgressEventInfo {
  loaded: number;
  total?: number;
  percent: number;
}

export interface RequestMetaConfig {
  /** Skip automatic auth header attachment */
  skipAuth?: boolean;
  /** Disable 401 refresh & replay (e.g. login/register/refresh calls) */
  skipAuthRefresh?: boolean;
  /** Mark a mutation as safe to replay after a 401 refresh (default: true only for GET/HEAD/OPTIONS) */
  allowAuthRetry?: boolean;
  /** Mark a request as idempotent for retry eligibility */
  idempotent?: boolean;
  /** Suppress automatic error toast handling */
  silent?: boolean;
  /** Optional custom toast deduplication key */
  toastId?: string;
}
