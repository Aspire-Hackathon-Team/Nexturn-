import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Calendar, ArrowRight } from 'lucide-react';
import { useNexTurn } from '../../context/NexTurnContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getAvailableTimeSlots } from '../../services/bookingService';
import { Button } from '../../components/ui/Button';
import { StatusText } from '../../components/ui/StatusText';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { APPOINTMENT_STATUSES } from '../../utils/constants';
import { formatDisplayDate, formatTime12h, getTodayISO, addDaysISO } from '../../utils/formatters';

export function MyBookingsPage() {
  const { state, updateAppointment } = useNexTurn();
  const { customerUser } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('upcoming');
  const [query, setQuery] = useState('');
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [newDate, setNewDate] = useState(getTodayISO());
  const [newTime, setNewTime] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);

  const myAppointments = useMemo(() => {
    const email = (customerUser?.email || '').toLowerCase();
    return state.appointments.filter((apt) => {
      if (email && apt.customerEmail.toLowerCase() === email) return true;
      if (!customerUser) return false;
      return apt.customerId === customerUser.id;
    });
  }, [state.appointments, customerUser]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return myAppointments
      .filter((apt) => {
        if (tab === 'upcoming' && !['pending', 'confirmed', 'checked_in', 'in_service'].includes(apt.status)) return false;
        if (tab === 'past' && !['completed', 'no_show'].includes(apt.status)) return false;
        if (tab === 'cancelled' && apt.status !== 'cancelled') return false;
        if (q) {
          const biz = state.businesses.find((b) => b.id === apt.businessId)?.name || '';
          const svc = state.services.find((s) => s.id === apt.serviceId)?.name || '';
          const text = `${biz} ${svc} ${apt.ref} ${apt.token}`.toLowerCase();
          if (!text.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  }, [myAppointments, tab, query, state.businesses, state.services]);

  const rescheduleSlots = useMemo(() => {
    if (!rescheduleTarget) return { closedReason: '', slots: [] };
    return getAvailableTimeSlots({
      state,
      businessId: rescheduleTarget.businessId,
      serviceId: rescheduleTarget.serviceId,
      staffId: rescheduleTarget.staffId,
      dateISO: newDate,
      excludeAppointmentId: rescheduleTarget.id,
    });
  }, [rescheduleTarget, newDate, state]);

  const openReschedule = (apt) => {
    setRescheduleTarget(apt);
    setNewDate(apt.date || addDaysISO(getTodayISO(), 1));
    setNewTime(apt.time || '');
  };

  const handleConfirmReschedule = () => {
    if (!rescheduleTarget || !newDate || !newTime) return;
    updateAppointment(rescheduleTarget.id, { date: newDate, time: newTime, status: 'confirmed' }, 'Customer Portal');
    addToast({
      title: 'Appointment rescheduled',
      description: `Moved to ${formatDisplayDate(newDate)} at ${formatTime12h(newTime)} PKT.`,
      tone: 'success',
    });
    setRescheduleTarget(null);
  };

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
          {[
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'past', label: 'Completed' },
            { id: 'cancelled', label: 'Cancelled' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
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
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reference or token"
            aria-label="Search bookings"
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-xs shadow-2xs focus:border-[#1E3A8A] outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <EmptyState
            icon={Calendar}
            title={`No ${tab} bookings`}
            description="Your scheduled visits appear here as soon as you confirm a slot."
            action={<Button variant="secondary" onClick={() => navigate('/businesses')}>Explore businesses</Button>}
          />
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((apt) => {
            const biz = state.businesses.find((b) => b.id === apt.businessId);
            const svc = state.services.find((s) => s.id === apt.serviceId);
            const stf = state.staff.find((s) => s.id === apt.staffId);
            const meta = APPOINTMENT_STATUSES[apt.status] || APPOINTMENT_STATUSES.confirmed;
            const canModify = ['pending', 'confirmed', 'checked_in'].includes(apt.status);

            return (
              <div
                key={apt.id}
                className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 transition-colors"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-mono text-sm font-bold text-[#1E3A8A] tabular-nums">
                      {apt.token}
                    </span>
                    <span className="text-xs font-mono text-slate-400">{apt.ref}</span>
                    <StatusText status={apt.status} label={meta.label} tone={meta.tone} />
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {biz?.name || 'Business'} — {svc?.name || 'Service'}
                  </h2>
                  <p className="text-sm text-slate-600 tabular-nums">
                    {formatDisplayDate(apt.date)} at {formatTime12h(apt.time)} PKT
                    {stf ? ` · ${stf.name}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {apt.token && (
                    <Link to={`/queue/${encodeURIComponent(apt.token)}`}>
                      <Button variant="primary" size="sm">
                        Live queue
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  )}
                  {canModify && (
                    <>
                      <Button variant="secondary" size="sm" onClick={() => openReschedule(apt)}>
                        Reschedule
                      </Button>
                      <Button variant="dangerOutline" size="sm" onClick={() => setCancelTarget(apt)}>
                        Cancel
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule appointment"
        description={rescheduleTarget ? `Booking ${rescheduleTarget.ref}` : ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRescheduleTarget(null)}>Cancel</Button>
            <Button disabled={!newTime} onClick={handleConfirmReschedule}>Save new time</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">New date</label>
            <input
              type="date"
              min={getTodayISO()}
              value={newDate}
              onChange={(e) => {
                setNewDate(e.target.value);
                setNewTime('');
              }}
              className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm focus:border-[#1E3A8A] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Available time slots (PKT)</label>
            {rescheduleSlots.closedReason ? (
              <p className="text-sm text-amber-700">{rescheduleSlots.closedReason}</p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {rescheduleSlots.slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => setNewTime(slot.time)}
                    className={`rounded-lg border px-2 py-2 text-xs font-semibold tabular-nums transition-all ${
                      !slot.available
                        ? 'bg-slate-50 border-slate-100 text-slate-400 cursor-not-allowed line-through'
                        : newTime === slot.time
                          ? 'bg-[#1E3A8A] border-[#1E3A8A] text-white'
                          : 'bg-white border-slate-200 text-slate-800 hover:border-[#1E3A8A]'
                    }`}
                  >
                    {formatTime12h(slot.time)}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* Cancel Confirm */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel this booking?"
        message={
          cancelTarget
            ? `Cancelling ${cancelTarget.ref} (${cancelTarget.token}) will release your reserved slot immediately.`
            : ''
        }
        confirmLabel="Yes, cancel booking"
        variant="danger"
        onConfirm={() => {
          if (cancelTarget) {
            updateAppointment(cancelTarget.id, { status: 'cancelled' }, 'Customer Portal');
            addToast({ title: `Cancelled ${cancelTarget.ref}`, tone: 'info' });
          }
        }}
      />
    </div>
  );
}
