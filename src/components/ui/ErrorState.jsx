import { AlertTriangle } from 'lucide-react';
import { Button } from './Button';

export function ErrorState({
  title = 'Unable to load this view',
  description = 'Something unexpected happened while loading the requested data.',
  onRetry,
}) {
  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-8 text-center">
      <div className="mx-auto h-11 w-11 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center mb-3">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">{description}</p>
      {onRetry && (
        <div className="mt-4">
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
