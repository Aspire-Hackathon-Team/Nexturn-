import { useCallback, useRef, useState } from 'react';
import type { ProgressEventInfo, UploadResponse } from '../../../lib/api/types.ts';
import { normalizeApiError } from '../../../lib/api/errors.ts';
import { uploadApi, type UploadValidationOptions } from '../api/upload.api.ts';

export function useFileUpload(validation?: UploadValidationOptions) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<ProgressEventInfo>({ loaded: 0, percent: 0 });
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setUploading(false);
  }, []);

  const upload = useCallback(
    async (file: File): Promise<UploadResponse | null> => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setError(null);
      setUploading(true);
      setProgress({ loaded: 0, total: file.size, percent: 0 });
      try {
        const result = await uploadApi.uploadSingle(file, {
          ...validation,
          signal: controller.signal,
          onProgress: setProgress,
        });
        return result;
      } catch (err) {
        const normalized = normalizeApiError(err);
        if (!normalized.isCancelled) setError(normalized.message);
        return null;
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
          setUploading(false);
        }
      }
    },
    [validation]
  );

  return { upload, cancel, uploading, progress, error };
}
