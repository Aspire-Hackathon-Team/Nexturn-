import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useNexTurn } from '../../context/NexTurnContext';
import { Button } from '../../components/ui/Button';
import { Drawer } from '../../components/ui/Drawer';
import { StatusText } from '../../components/ui/StatusText';
import { SourceLabel } from '../../components/shared/SourceLabel';
import { APPOINTMENT_STATUSES, TIMEZONE_OFFSET_LABEL } from '../../utils/constants';
import { getTodayISO, addDaysISO, formatDisplayDate, formatTime12h } from '../../utils/formatters';

const HOURS = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];

const BLOCK_STYLES = {
  in_service: 'bg-[#0F172A] text-white border-[#0F172A]',
  checked_in: 'bg-[#1E3A8A] text-white border-[#1E3A8A]',
  confirmed: 'bg-indigo-50 text-[#172554] border-indigo-200 hover:border-indigo-300',
  pending: 'bg-amber-50 text-amber-900 border-amber-200 hover:border-amber-300',
  completed: 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:border-emerald-300',
  no_show: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function CalendarPage() {
  const { state, activeBusinessId } = useNexTurn();
  const [view, setView] = useState('week');
  const [anchorDate, setAnchorDate] = useState(getTodayISO());
  const [selectedApt, setSelectedApt] = useState(null);

  const visibleDates = useMemo(() => {
    if (view === 'day') return [anchorDate];
    return Array.from({ length: 7 }).map((_, i) => addDaysISO(anchorDate, i));
  }, [view, anchorDate]);

  const bizAppointments = useMemo(
    () => state.appointments.filter((a) => a.businessId === activeBusinessId && a.status !== 'cancelled'),
    [state.appointments, activeBusinessId]
  );

  const shiftDate = (delta) => setAnchorDate((d) => addDaysISO(d, view === 'day' ? delta : delta * 7));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Calendar</h1>
          <p className="mt-1 text-sm text-slate-600">
            Schedule overview across day and week views ({TIMEZONE_OFFSET_LABEL}). Click any block to inspect details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/60 rounded-xl">
            <button
              type="button"
              onClick={() => setView('day')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                view === 'day' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Day
            </button>
            <button
              type="button"
              onClick={() => setView('week')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                view === 'week' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Week
            </button>
          </div>

          <Button variant="secondary" size="sm" onClick={() => shiftDate(-1)} aria-label="Previous range">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setAnchorDate(getTodayISO())}>
            Today
          </Button>
          <Button variant="secondary" size="sm" onClick={() => shiftDate(1)} aria-label="Next range">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Subtle status legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
        {[
          { label: 'In Service', swatch: 'bg-[#0F172A]' },
          { label: 'Checked In', swatch: 'bg-[#1E3A8A]' },
          { label: 'Confirmed', swatch: 'bg-indigo-200' },
          { label: 'Pending', swatch: 'bg-amber-200' },
          { label: 'Completed', swatch: 'bg-emerald-200' },
        ].map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-sm ${item.swatch}`} aria-hidden="true" />
            {item.label}
          </span>
        ))}
      </div>

      <div className="rounded-2xl bg-white border border-slate-200/90 overflow-x-auto shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <table className={`w-full border-collapse ${view === 'week' ? 'min-w-[920px]' : 'min-w-[440px]'}`}>
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70">
              <th className="sticky left-0 z-10 bg-slate-50 w-22 p-3 text-left text-[11px] font-semibold tracking-[0.02em] text-slate-500 border-r border-slate-200/70">
                Time
              </th>
              {visibleDates.map((d) => {
                const isToday = d === getTodayISO();
                return (
                  <th
                    key={d}
                    className={`p-3 text-left text-xs font-semibold border-r last:border-r-0 border-slate-100 ${
                      isToday ? 'bg-indigo-50/60 text-[#1E3A8A]' : 'text-slate-700'
                    }`}
                  >
                    <span>{formatDisplayDate(d, { weekday: 'short' })}</span>
                    {isToday && <span className="ml-1.5 text-[10px] font-medium text-[#1E3A8A]/80">· Today</span>}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {HOURS.map((hour) => {
              const hourPrefix = hour.slice(0, 2);
              return (
                <tr key={hour}>
                  <td className="sticky left-0 z-10 bg-white p-3 align-top text-xs font-mono text-slate-500 border-r border-slate-200/70 tabular-nums whitespace-nowrap">
                    {formatTime12h(hour)}
                  </td>
                  {visibleDates.map((date) => {
                    const items = bizAppointments.filter(
                      (a) => a.date === date && a.time.startsWith(hourPrefix)
                    );
                    return (
                      <td
                        key={`${date}_${hour}`}
                        className={`p-1.5 align-top border-r last:border-r-0 border-slate-100 h-18 ${
                          date === getTodayISO() ? 'bg-indigo-50/15' : ''
                        }`}
                      >
                        <div className="space-y-1">
                          {items.map((apt) => (
                            <button
                              key={apt.id}
                              type="button"
                              onClick={() => setSelectedApt(apt)}
                              className={`w-full text-left rounded-lg border px-2.5 py-1.5 text-xs transition-all hover:shadow-sm ${
                                BLOCK_STYLES[apt.status] || BLOCK_STYLES.confirmed
                              }`}
                            >
                              <span className="font-mono font-semibold mr-1.5 tabular-nums">{apt.token}</span>
                              <span className="font-medium truncate">{apt.customerName}</span>
                            </button>
                          ))}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Drawer
        open={Boolean(selectedApt)}
        onClose={() => setSelectedApt(null)}
        title={selectedApt ? `${selectedApt.token} · ${selectedApt.customerName}` : ''}
        subtitle={selectedApt ? selectedApt.ref : ''}
      >
        {selectedApt && (() => {
          const svc = state.services.find((s) => s.id === selectedApt.serviceId);
          const stf = state.staff.find((s) => s.id === selectedApt.staffId);
          const meta = APPOINTMENT_STATUSES[selectedApt.status] || APPOINTMENT_STATUSES.confirmed;
          return (
            <dl className="divide-y divide-slate-100 text-sm">
              <div className="py-3 flex justify-between"><dt className="text-slate-500">Status</dt><dd><StatusText status={selectedApt.status} label={meta.label} tone={meta.tone} /></dd></div>
              <div className="py-3 flex justify-between"><dt className="text-slate-500">Source</dt><dd><SourceLabel source={selectedApt.source || 'online'} full /></dd></div>
              <div className="py-3 flex justify-between"><dt className="text-slate-500">Service</dt><dd className="font-medium text-slate-900">{svc?.name}</dd></div>
              <div className="py-3 flex justify-between"><dt className="text-slate-500">Staff</dt><dd className="text-slate-900">{stf?.name}</dd></div>
              <div className="py-3 flex justify-between"><dt className="text-slate-500">Date & Time</dt><dd className="tabular-nums text-slate-900">{formatDisplayDate(selectedApt.date)} · {formatTime12h(selectedApt.time)} PKT</dd></div>
              <div className="py-3 flex justify-between"><dt className="text-slate-500">Duration</dt><dd className="tabular-nums text-slate-900">{selectedApt.duration} min</dd></div>
            </dl>
          );
        })()}
      </Drawer>
    </div>
  );
}
