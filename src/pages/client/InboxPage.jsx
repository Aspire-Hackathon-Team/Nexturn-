import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import { useInbox, useMarkRead } from '../../api/customer.ts';
import { QueryState } from '../../components/feedback/ApiFeedback';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { formatRelative } from '../../utils/formatters';

const PAGE_SIZE = 20;

export function InboxPage() {
  const [page, setPage] = useState(1);
  const query = useInbox({ page, page_size: PAGE_SIZE });
  const read = useMarkRead();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Messages</h1>
          <p className="mt-1.5 text-sm text-slate-600">News about your bookings and your place in the queue.</p>
        </div>
        {query.data?.unread_count > 0 && (
          <Button variant="secondary" size="sm" loading={read.isPending} onClick={() => read.mutate('all')}>
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </Button>
        )}
      </div>
      <QueryState query={query}>
        {(data) => (
          <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100">
            {data.count === 0 && <EmptyState title="No messages yet" description="You get a message when a booking changes or your turn is near." />}
            {data.results.map((item) => (
              <div key={item.id} className={`p-5 flex items-start justify-between gap-4 ${item.read_at ? '' : 'bg-indigo-50/25'}`}>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-slate-900">{item.title}</h2>
                  <p className="text-sm text-slate-600 mt-1 break-words">{item.body}</p>
                  <p className="text-xs text-slate-500 mt-1.5">
                    {formatRelative(item.created_at)}
                    {item.reference && <> · <Link to={`/booking-confirmation/${item.reference}`} className="text-[#1E3A8A] hover:underline">Open booking</Link></>}
                  </p>
                </div>
                {!item.read_at && <Button size="sm" variant="ghost" onClick={() => read.mutate(item.id)}>Mark read</Button>}
              </div>
            ))}
          </div>
        )}
      </QueryState>
      {query.data && <Pagination page={page} totalPages={Math.ceil(query.data.count / PAGE_SIZE)} totalItems={query.data.count} pageSize={PAGE_SIZE} onPageChange={setPage} />}
    </div>
  );
}
