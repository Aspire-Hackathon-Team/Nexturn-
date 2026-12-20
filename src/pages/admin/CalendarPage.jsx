import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../../api/client.ts';
import { useWorkspace } from '../../api/workspace.ts';
import { VisitDrawer } from '../../components/admin/VisitDrawer';
import { ApiErrorBanner } from '../../components/feedback/ApiFeedback';
import { Button } from '../../components/ui/Button';
import { VISIT_STATUSES } from '../../utils/constants';
import { addDaysISO, formatDate, formatTime, formatTime12h, todayIn, weekdayOf, zoneLabel } from '../../utils/formatters';

const HIDDEN = ['CANCELLED', 'REJECTED'];

/** The calendar needs every visit of the period, so it reads all pages. */
async function allVisits(slug, date_from, date_to) {
  const visits = [];
  for (let page = 1; ; page += 1) {
    const data = await api.get(`manage/${slug}/appointments/`, { date_from, date_to, page, page_size: 100, ordering: 'starts_at' });
    visits.push(...data.results);
    if (!data.next) return visits.filter((visit) => !HIDDEN.includes(visit.status));
  }
}

/** Walk-ins have no appointment time, so they stand at the time they checked in. */
const timeOf = (visit) => visit.starts_at ?? visit.checked_in_at;
const hourOf = (visit, timeZone) =>
  Number(new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' }).format(new Date(timeOf(visit))));

const BLOCK_STYLES = {
  IN_SERVICE: 'bg-[#0F172A] text-white border-[#0F172A]',
  CHECKED_IN: 'bg-[#1E3A8A] text-white border-[#1E3A8A]',
  CONFIRMED: 'bg-indigo-50 text-[#172554] border-indigo-200 hover:border-indigo-300',
  PENDING: 'bg-amber-50 text-amber-900 border-amber-200 hover:border-amber-300',
  COMPLETED: 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:border-emerald-300',
  CALLED: 'bg-[#1E3A8A] text-white border-[#1E3A8A]',
  SKIPPED: 'bg-rose-50 text-rose-900 border-rose-200',
  NO_SHOW: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function CalendarPage() {
  const { slug, timezone } = useWorkspace();
  const today = todayIn(timezone);
  const [view, setView] = useState('week');
  const [anchorDate, setAnchorDate] = useState(today);
  const [selected, setSelected] = useState(null);

  const visibleDates = view === 'day' ? [anchorDate] : Array.from({ length: 7 }, (_, index) => addDaysISO(anchorDate, index));
  const [from, to] = [visibleDates[0], visibleDates.at(-1)];
  const query = useQuery({
    queryKey: ['manage', slug, 'calendar', from, to],
    queryFn: () => allVisits(slug, from, to),
  });
  const visits = query.data ?? [];
  const hours = visits.map((visit) => hourOf(visit, timezone));
  const firstHour = Math.min(9, ...hours);
  const lastHour = Math.max(17, ...hours);
  const HOURS = Array.from({ length: lastHour - firstHour + 1 }, (_, index) => firstHour + index);

  const shiftDate = (delta) => setAnchorDate((d) => addDaysISO(d, view === 'day' ? delta : delta * 7));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Calendar</h1>
          <p className="mt-1 text-sm text-slate-600">
            Times in {zoneLabel(timezone)}. Click a booking to see its details.{query.isFetching && ' Loading...'}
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
          <Button variant="secondary" size="sm" onClick={() => setAnchorDate(today)}>
            Today
          </Button>
          <Button variant="secondary" size="sm" onClick={() => shiftDate(1)} aria-label="Next range">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Subtle status legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
        {Object.entries(BLOCK_STYLES).map(([status, style]) => (
          <span key={status} className="inline-flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-sm border ${style}`} aria-hidden="true" />
            {VISIT_STATUSES[status].label}
          </span>
        ))}
      </div>

      {query.isError && <ApiErrorBanner error={query.error} onRetry={query.refetch} />}

      <div className="rounded-2xl bg-white border border-slate-200/90 overflow-x-auto shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <table className={`w-full border-collapse ${view === 'week' ? 'min-w-[920px]' : 'min-w-[440px]'}`}>
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70">
              <th className="sticky left-0 z-10 bg-slate-50 w-22 p-3 text-left text-[11px] font-semibold tracking-[0.02em] text-slate-500 border-r border-slate-200/70">
                Time
              </th>
              {visibleDates.map((d) => {
                const isToday = d === today;
                return (
                  <th
                    key={d}
                    className={`p-3 text-left text-xs font-semibold border-r last:border-r-0 border-slate-100 ${
                      isToday ? 'bg-indigo-50/60 text-[#1E3A8A]' : 'text-slate-700'
                    }`}
                  >
                    <span>{weekdayOf(d)} {formatDate(d)}</span>
                    {isToday && <span className="ml-1.5 text-[10px] font-medium text-[#1E3A8A]/80">· Today</span>}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {HOURS.map((hour) => {
              return (
                <tr key={hour}>
                  <td className="sticky left-0 z-10 bg-white p-3 align-top text-xs font-mono text-slate-500 border-r border-slate-200/70 tabular-nums whitespace-nowrap">
                    {formatTime12h(`${String(hour).padStart(2, '0')}:00`)}
                  </td>
                  {visibleDates.map((date) => {
                    const items = visits.filter((visit) => visit.date === date && hourOf(visit, timezone) === hour);
                    return (
                      <td
                        key={`${date}_${hour}`}
                        className={`p-1.5 align-top border-r last:border-r-0 border-slate-100 h-18 ${
                          date === today ? 'bg-indigo-50/15' : ''
                        }`}
                      >
                        <div className="space-y-1">
                          {items.map((apt) => (
                            <button
                              key={apt.reference}
                              type="button"
                              onClick={() => setSelected(apt)}
                              className={`w-full text-left rounded-lg border px-2.5 py-1.5 text-xs transition-all hover:shadow-sm ${
                                BLOCK_STYLES[apt.status] || BLOCK_STYLES.CONFIRMED
                              }`}
                            >
                              <span className="font-mono font-semibold mr-1.5 tabular-nums">{formatTime(timeOf(apt), timezone)}</span>
                              <span className="font-medium truncate">{apt.token} {apt.customer_name}</span>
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

      <VisitDrawer visit={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
