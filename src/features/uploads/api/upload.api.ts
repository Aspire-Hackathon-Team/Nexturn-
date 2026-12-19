import { apiUpload } from '../../../lib/api/client.ts';
import { UPLOAD_ENDPOINTS } from '../../../lib/api/endpoints.ts';
import { ApiError } from '../../../lib/api/errors.ts';
import type { ApiResponse, ProgressEventInfo, UploadResponse } from '../../../lib/api/types.ts';

export const DEFAULT_MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const DEFAULT_ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

export interface UploadValidationOptions {
  maxBytes?: number;
  allowedTypes?: string[];
}

export function validateUploadFile(file: File, options?: UploadValidationOptions): void {
  const maxBytes = options?.maxBytes ?? DEFAULT_MAX_FILE_BYTES;
  const allowed = options?.allowedTypes ?? DEFAULT_ALLOWED_TYPES;
  if (file.size > maxBytes) {
    throw new ApiError({
      status: 413,
      code: 'FILE_TOO_LARGE',
      message: `${file.name} exceeds the ${(maxBytes / (1024 * 1024)).toFixed(0)} MB limit.`,
      isRetryable: false,
    });
  }
  if (allowed.length > 0 && !allowed.includes(file.type)) {
    throw new ApiError({
      status: 422,
      code: 'UNSUPPORTED_FILE_TYPE',
      message: `${file.name} has an unsupported file format.`,
      isRetryable: false,
    });
  }
}

export const uploadApi = {
  uploadSingle: (
    file: File,
    options?: UploadValidationOptions & {
      signal?: AbortSignal;
      onProgress?: (event: ProgressEventInfo) => void;
    }
  ) => {
    validateUploadFile(file, options);
    const formData = new FormData();
    formData.append('file', file);
    return apiUpload<ApiResponse<UploadResponse>>(UPLOAD_ENDPOINTS.SINGLE, formData, {
      signal: options?.signal,
      onProgress: options?.onProgress,
    }).then((res) => res.data);
  },

  uploadMultiple: (
    files: File[],
    options?: UploadValidationOptions & {
      signal?: AbortSignal;
      onProgress?: (event: ProgressEventInfo) => void;
    }
  ) => {
    files.forEach((file) => validateUploadFile(file, options));
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    return apiUpload<ApiResponse<UploadResponse[]>>(UPLOAD_ENDPOINTS.MULTIPLE, formData, {
      signal: options?.signal,
      onProgress: options?.onProgress,
    }).then((res) => res.data);
  },
};
