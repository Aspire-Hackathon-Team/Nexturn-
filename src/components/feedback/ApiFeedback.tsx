import { type ReactNode, useEffect, useState } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { errorText } from '../../api/errors.ts';

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-10 text-sm text-slate-600" role="status">
      <Loader2 className="h-4 w-4 animate-spin text-[#1E3A8A]" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

/** The free server sleeps when unused. After a few seconds, say so instead of looking broken. */
export function PageLoader() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3 text-slate-600" role="status">
      <Loader2 className="h-6 w-6 animate-spin text-[#1E3A8A]" aria-hidden="true" />
      <p className="text-sm font-medium">{slow ? 'The server is waking up. This can take a minute...' : 'Loading...'}</p>
    </div>
  );
}

export function ApiErrorBanner({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  if (!error) return null;
  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-200 bg-rose-50/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <p className="flex items-start gap-2.5 text-sm font-medium text-rose-900">
        <AlertCircle className="h-4 w-4 text-rose-600 mt-0.5 shrink-0" aria-hidden="true" />
        {errorText(error)}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Try again
        </button>
      )}
    </div>
  );
}

/** Shows the loader or the error until there is data, then calls `children(data)`. */
export function QueryState<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.isError) {
    return (
      <div className="max-w-2xl mx-auto w-full py-10">
        <ApiErrorBanner error={query.error} onRetry={() => void query.refetch()} />
      </div>
    );
  }
  return <PageLoader />;
}
