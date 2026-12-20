import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Calendar, ArrowRight, Star } from 'lucide-react';
import {
  useBusiness, useCancelBooking, useMyAppointments, useRateVisit, useRescheduleBooking,
} from '../../api/customer.ts';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { QueryState } from '../../components/feedback/ApiFeedback';
import { SlotPicker } from '../../components/shared/SlotPicker';
import { VisitStatus } from '../../components/shared/VisitStatus';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { dateIn, formatDateTime, formatVisitTime, trackingPath } from '../../utils/formatters';

const PAGE_SIZE = 10;
const TABS = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

export function MyBookingsPage() {
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [tab, setTab] = useState('upcoming');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const search = useDebounce(query.trim(), 300);
  const bookings = useMyAppointments({ tab, search, page, page_size: PAGE_SIZE });
  const cancel = useCancelBooking();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">My bookings</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Track live tokens, reschedule open slots, or review past visits.
          </p>
        </div>
        <Button onClick={() => navigate('/businesses')}>Book new visit</Button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/60 rounded-xl w-fit">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => { setTab(item.id); setPage(1); }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                tab === item.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Search reference or token"
            aria-label="Search bookings"
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-xs shadow-2xs focus:border-[#1E3A8A] outline-none"
          />
        </div>
      </div>

      <QueryState query={bookings}>
        {(data) =>
          data.count === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200/90">
              <EmptyState
                icon={Calendar}
                title={`No ${tab} bookings`}
                description="Your visits appear here as soon as you book."
                action={<Button variant="secondary" onClick={() => navigate('/businesses')}>Explore businesses</Button>}
              />
            </div>
          ) : (
            <div className="space-y-4">
              {data.results.map((visit) => (
                <div
                  key={visit.reference}
                  className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5 hover:border-slate-300 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-mono text-sm font-bold text-[#1E3A8A] tabular-nums">{visit.token}</span>
                      <span className="text-xs font-mono text-slate-400">{visit.reference}</span>
                      <VisitStatus status={visit.status} />
                    </div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      <Link to={`/businesses/${visit.business.slug}`} className="hover:text-[#1E3A8A]">{visit.business.name}</Link> — {visit.service.name}
                    </h2>
                    <p className="text-sm text-slate-600 tabular-nums">
                      {formatVisitTime(visit, visit.business.timezone)} · {visit.professional.display_name}
                    </p>
                    {visit.cancel_reason && <p className="text-xs text-slate-500">Reason: {visit.cancel_reason}</p>}
                    {visit.can_rate && <RateVisit visit={visit} />}
                  </div>

                  {tab === 'upcoming' && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Link to={trackingPath(visit.tracking_url)}>
                        <Button size="sm">Live queue <ArrowRight className="h-3.5 w-3.5" /></Button>
                      </Link>
                      {visit.can_change && (
                        <>
                          <Button variant="secondary" size="sm" onClick={() => setRescheduleTarget(visit)}>Reschedule</Button>
                          <Button variant="dangerOutline" size="sm" onClick={() => setCancelTarget(visit)}>Cancel</Button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ))}
              <Pagination page={page} totalPages={Math.ceil(data.count / PAGE_SIZE)} totalItems={data.count} pageSize={PAGE_SIZE} onPageChange={setPage} />
            </div>
          )
        }
      </QueryState>

      {rescheduleTarget && <RescheduleModal visit={rescheduleTarget} onClose={() => setRescheduleTarget(null)} />}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel this booking?"
        message={`Your place at ${cancelTarget?.business.name} (${cancelTarget?.token}) will be given free. This cannot be undone.`}
        confirmLabel="Yes, cancel booking"
        cancelLabel="Keep it"
        onConfirm={async () => {
          await cancel.mutateAsync(cancelTarget.reference);
          addToast({ title: `Booking ${cancelTarget.token} cancelled`, tone: 'info' });
        }}
      />
    </div>
  );
}

function RescheduleModal({ visit, onClose }) {
  const { addToast } = useToast();
  const { timezone, slug } = visit.business;
  const business = useBusiness(slug);
  const [date, setDate] = useState(dateIn(visit.starts_at, timezone));
  const [time, setTime] = useState('');
  const move = useRescheduleBooking();

  const save = () =>
    move.mutate(
      { reference: visit.reference, starts_at: time },
      {
        onSuccess: (moved) => {
          addToast({
            title: 'Booking moved',
            description: `${formatDateTime(moved.starts_at, timezone)}. Token ${moved.token}.`,
            tone: 'success',
          });
          onClose();
        },
        onError: () => setTime(''),
      }
    );

  return (
    <Modal
      open
      size="lg"
      onClose={onClose}
      title="Reschedule appointment"
      description={`Now: ${formatDateTime(visit.starts_at, timezone)}. Moving to another day gives you a new token.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button disabled={!time} loading={move.isPending} onClick={save}>Save new time</Button>
        </>
      }
    >
      <SlotPicker
        slug={slug}
        service={visit.service.id}
        professional={visit.professional.id}
        timezone={timezone}
        maxDays={business.data?.booking_rules.max_advance_days}
        date={date}
        onDate={(next) => { setDate(next); setTime(''); }}
        value={time}
        onChange={setTime}
      />
    </Modal>
  );
}

function RateVisit({ visit }) {
  const rate = useRateVisit();
  const { addToast } = useToast();
  return (
    <div className="flex items-center gap-1 pt-1" role="group" aria-label="Rate this visit">
      {[1, 2, 3, 4, 5].map((stars) => (
        <button
          key={stars}
          type="button"
          disabled={rate.isPending}
          aria-label={`${stars} of 5 stars`}
          aria-pressed={visit.rating === stars}
          onClick={() =>
            rate.mutate(
              { reference: visit.reference, rating: stars },
              { onSuccess: () => addToast({ title: 'Thank you for your rating', tone: 'success' }) }
            )
          }
        >
          <Star className={`h-5 w-5 ${stars <= (visit.rating ?? 0) ? 'text-amber-500 fill-amber-500' : 'text-slate-300 hover:text-amber-400'}`} />
        </button>
      ))}
      <span className="ml-2 text-xs text-slate-500">{visit.rating ? 'Your rating' : 'Rate this visit'}</span>
    </div>
  );
}
