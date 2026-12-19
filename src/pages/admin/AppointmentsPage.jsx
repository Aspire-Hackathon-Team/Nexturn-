import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, UserPlus } from 'lucide-react';
import { rows } from '../../api/customer.ts';
import { useConsole, useManage, useWorkspace } from '../../api/workspace.ts';
import { useDebounce } from '../../hooks/useDebounce';
import { BookModal } from '../../components/admin/BookModal';
import { VisitDrawer } from '../../components/admin/VisitDrawer';
import { ApiErrorBanner } from '../../components/feedback/ApiFeedback';
import { SourceLabel } from '../../components/shared/SourceLabel';
import { VisitStatus } from '../../components/shared/VisitStatus';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { Pagination } from '../../components/ui/Pagination';
import { BOOKING_SOURCES, VISIT_STATUSES } from '../../utils/constants';
import { formatVisitTime } from '../../utils/formatters';

const PAGE_SIZE = 15;
const SELECT = 'h-10 rounded-xl border border-slate-200 px-3 text-sm bg-white';

export function AppointmentsPage() {
  const { timezone, isFrontDesk } = useWorkspace();
  const setWalkInOpen = useConsole((state) => state.setWalkInOpen);
  const [query, setQuery] = useState(useSearchParams()[0].get('search') ?? '');
  const [filters, setFilters] = useState({ status: '', source: '', professional: '', date_from: '', date_to: '' });
  const [sort, setSort] = useState({ key: null, dir: 'asc' });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [booking, setBooking] = useState(false);

  const search = useDebounce(query.trim(), 300);
  const list = useManage('appointments/', {
    params: { ...filters, search, page, page_size: PAGE_SIZE, ordering: sort.key && `${sort.dir === 'desc' ? '-' : ''}${sort.key}` },
  });
  const people = rows(useManage('professionals/', { params: { page_size: 100 }, enabled: isFrontDesk }).data);

  const filter = (changes) => {
    setFilters((previous) => ({ ...previous, ...changes }));
    setPage(1);
  };
  const handleSort = (key) => {
    setSort((previous) => ({ key, dir: previous.key === key && previous.dir === 'asc' ? 'desc' : 'asc' }));
    setPage(1);
  };

  const columns = [
    {
      key: 'token', label: 'Token / Ref', sortable: true,
      render: (visit) => (
        <div>
          <span className="font-mono font-semibold text-[#1E3A8A] tabular-nums">{visit.token}</span>
          <span className="block text-[11px] font-mono text-slate-500">{visit.reference}</span>
        </div>
      ),
    },
    {
      key: 'customer', label: 'Customer', sortable: true,
      render: (visit) => (
        <div>
          <span className="font-medium text-slate-900">{visit.customer_name}</span>
          <span className="block text-xs text-slate-500 tabular-nums">{visit.customer?.phone}</span>
        </div>
      ),
    },
    { key: 'source', label: 'Source', render: (visit) => <SourceLabel source={visit.source} /> },
    {
      key: 'service', label: 'Service / Staff',
      render: (visit) => (
        <div>
          <span className="text-slate-900">{visit.service.name}</span>
          <span className="block text-xs text-slate-500">{visit.professional.display_name}</span>
        </div>
      ),
    },
    {
      key: 'date', label: 'Date & Time', sortable: true,
      render: (visit) => <span className="tabular-nums whitespace-nowrap">{formatVisitTime(visit, timezone)}</span>,
    },
    { key: 'status', label: 'Status', sortable: true, render: (visit) => <VisitStatus status={visit.status} /> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Appointments</h1>
          <p className="mt-1 text-sm text-slate-600">
            {isFrontDesk ? 'Find, confirm, check in, move or cancel bookings.' : 'Your own appointments.'}
          </p>
        </div>
        {isFrontDesk && (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => setWalkInOpen(true)}>
              <UserPlus className="h-4 w-4" />
              Add walk-in
            </Button>
            <Button onClick={() => setBooking(true)}>
              <Plus className="h-4 w-4" />
              New appointment
            </Button>
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(event) => { setQuery(event.target.value); setPage(1); }}
            placeholder="Search name, reference or token..."
            aria-label="Search appointments"
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <select value={filters.status} onChange={(event) => filter({ status: event.target.value })} aria-label="Filter by status" className={SELECT}>
          <option value="">All statuses</option>
          {Object.entries(VISIT_STATUSES).map(([key, meta]) => <option key={key} value={key}>{meta.label}</option>)}
        </select>
        <select value={filters.source} onChange={(event) => filter({ source: event.target.value })} aria-label="Filter by source" className={SELECT}>
          <option value="">All sources</option>
          {Object.entries(BOOKING_SOURCES).map(([key, meta]) => <option key={key} value={key}>{meta.fullLabel}</option>)}
        </select>
        {isFrontDesk && (
          <select value={filters.professional} onChange={(event) => filter({ professional: event.target.value })} aria-label="Filter by staff" className={SELECT}>
            <option value="">All staff</option>
            {people.map((person) => <option key={person.id} value={person.id}>{person.display_name}</option>)}
          </select>
        )}
        <input type="date" aria-label="From date" value={filters.date_from} onChange={(event) => filter({ date_from: event.target.value })} className={SELECT} />
        <input type="date" aria-label="To date" value={filters.date_to} onChange={(event) => filter({ date_to: event.target.value })} className={SELECT} />
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
        {list.isError && !list.data ? (
          <ApiErrorBanner error={list.error} onRetry={list.refetch} />
        ) : (
          <DataTable columns={columns} rows={list.data?.results} loading={list.isPending} keyField="reference" sortKey={sort.key} sortDir={sort.dir} onSort={handleSort} onRowClick={setSelected} />
        )}
        {list.data && (
          <Pagination page={page} totalPages={Math.ceil(list.data.count / PAGE_SIZE)} totalItems={list.data.count} pageSize={PAGE_SIZE} onPageChange={setPage} />
        )}
      </div>

      {booking && <BookModal onClose={() => setBooking(false)} onBooked={(visit) => { setBooking(false); setSelected(visit); }} />}
      <VisitDrawer visit={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
