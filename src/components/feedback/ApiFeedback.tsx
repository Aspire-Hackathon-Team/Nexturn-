import { Loader2, RefreshCw, AlertCircle, X } from 'lucide-react';
import { isApiError } from '../../lib/api/errors.ts';

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-10 text-sm text-slate-600" role="status">
      <Loader2 className="h-4 w-4 animate-spin text-[#1E3A8A]" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function PageLoader({ label = 'Loading NexTurn...' }: { label?: string }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-600" role="status">
      <Loader2 className="h-6 w-6 animate-spin text-[#1E3A8A]" aria-hidden="true" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function RetryButton({
  onRetry,
  loading = false,
  label = 'Try again',
}: {
  onRetry: () => void;
  loading?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onRetry}
      disabled={loading}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition-colors"
    >
      <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
      {label}
    </button>
  );
}

export function ApiErrorBanner({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry?: () => void;
}) {
  if (!error) return null;
  const apiErr = isApiError(error) ? error : null;
  if (apiErr?.isCancelled) return null;
  const message =
    apiErr?.message || (error instanceof Error ? error.message : 'Something went wrong. Please try again.');

  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-200 bg-rose-50/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-2.5 text-sm text-rose-900">
        <AlertCircle className="h-4 w-4 text-rose-600 mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-medium">{message}</p>
          {apiErr?.requestId && (
            <p className="text-xs text-rose-700/80 mt-0.5 tabular-nums">Ref: {apiErr.requestId.slice(0, 8)}</p>
          )}
        </div>
      </div>
      {onRetry && <RetryButton onRetry={onRetry} />}
    </div>
  );
}

export function UploadProgress({
  filename,
  percent,
  onCancel,
}: {
  filename: string;
  percent: number;
  onCancel?: () => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-slate-800 truncate">{filename}</span>
        <div className="flex items-center gap-2 shrink-0">
          <span className="tabular-nums text-slate-600">{percent}%</span>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Cancel upload"
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
        <div
          className="h-full rounded-full bg-[#1E3A8A] transition-all duration-150"
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
    </div>
  );
}
