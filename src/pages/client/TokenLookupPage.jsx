import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useTokenLookup } from '../../api/customer.ts';
import { toApiError } from '../../api/errors.ts';
import { ApiErrorBanner, LoadingState } from '../../components/feedback/ApiFeedback';
import { VisitStatus } from '../../components/shared/VisitStatus';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { QUEUE_STATES } from '../../utils/constants';
import { formatWait } from '../../utils/formatters';

/** A typed token shows only anonymous information. Personal details need the private link. */
export function TokenLookupPage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const [input, setInput] = useState(token);
  const query = useTokenLookup(token);
  const missing = query.error && toApiError(query.error).status === 404;

  const submit = (event) => {
    event.preventDefault();
    const cleaned = input.trim().toUpperCase();
    if (cleaned) navigate(`/queue/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Find your place in the queue</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Enter today's token. For your full details, open the link or QR code of your booking.
        </p>
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="e.g. SC-12"
          aria-label="Queue token"
          className="flex-1 h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-mono uppercase focus:border-[#1E3A8A] outline-none"
        />
        <Button type="submit" size="lg">Track</Button>
      </form>

      {token && query.isPending && <LoadingState label="Looking for your token..." />}
      {missing && (
        <div className="rounded-2xl bg-white border border-slate-200">
          <EmptyState icon={Search} title={`Token “${token}” not found today`} description="Please check the letters and the number. Tokens are only valid on the day of the visit." />
        </div>
      )}
      {query.error && !missing && !query.data && <ApiErrorBanner error={query.error} onRetry={query.refetch} />}
      {query.data && !missing && <Result data={query.data} />}
    </div>
  );
}

function Result({ data }) {
  const facts = [
    ['People ahead', data.people_ahead ?? '—'],
    ['Estimated wait', formatWait(data.wait)],
    ['Now serving', data.serving_token ?? '—'],
  ];
  return (
    <div className="rounded-3xl bg-white border border-slate-200/90 overflow-hidden" aria-live="polite">
      <div className="bg-[#0A1120] bg-navy-grid text-white p-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-300">Token</p>
          <p className="font-mono text-5xl font-bold tracking-tight tabular-nums">{data.token}</p>
        </div>
        <div className="text-sm text-slate-300 sm:text-right">
          <Link to={`/businesses/${data.business_slug}`} className="text-white font-semibold hover:underline">{data.business}</Link>
          <p>Queue: {QUEUE_STATES[data.queue_state].label}</p>
        </div>
      </div>
      <div className="p-7 space-y-5">
        <VisitStatus status={data.status} className="text-sm" />
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-slate-500">This page updates by itself. Waiting times are estimates.</p>
      </div>
    </div>
  );
}
