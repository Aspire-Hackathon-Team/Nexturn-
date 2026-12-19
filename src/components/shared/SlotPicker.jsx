import { useSlots } from '../../api/customer.ts';
import { addDaysISO, dateIn, formatDayMonth, formatTime, todayIn, weekdayOf, zoneLabel } from '../../utils/formatters';
import { LoadingState, ApiErrorBanner } from '../feedback/ApiFeedback';

const REASONS = { PASSED: 'Passed', BOOKED: 'Booked', BREAK: 'Break', TOO_SOON: 'Too soon' };

/**
 * Days and times of one professional. The server decides what is free; `value` is the exact
 * `starts_at` it sent, so it can be posted back unchanged.
 */
export function SlotPicker({ slug, service, professional, timezone, date, onDate, value, onChange, maxDays = 30, reception = false }) {
  const query = useSlots(slug, service, professional, date);
  const today = todayIn(timezone);
  const firstDay = date > addDaysISO(today, 6) ? addDaysISO(date, -3) : today;
  // Reception may book closer to the start than customers.
  const isOpen = (slot) => slot.available || (reception && slot.reason === 'TOO_SOON');
  const slots = query.data?.slots ?? [];

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center justify-between gap-3 mb-2.5">
          <p className="text-xs font-semibold text-slate-700">Select date</p>
          <input
            type="date"
            aria-label="Choose another date"
            min={today}
            max={addDaysISO(today, maxDays)}
            value={date}
            onChange={(event) => event.target.value && onDate(event.target.value)}
            className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
          />
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
          {Array.from({ length: Math.min(7, maxDays + 1) }, (_, index) => addDaysISO(firstDay, index)).map((day) => (
            <button
              key={day}
              type="button"
              aria-pressed={day === date}
              onClick={() => onDate(day)}
              className={`rounded-xl border px-2 py-2.5 text-center transition-all ${
                day === date
                  ? 'bg-[#0F172A] text-white border-[#0F172A] shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span className="block text-[11px] opacity-75">{weekdayOf(day)}</span>
              <span className="block text-sm font-bold mt-0.5 tabular-nums">{formatDayMonth(day)}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2.5">
          <p className="text-xs font-semibold text-slate-700">Times · {zoneLabel(timezone)}</p>
          {query.data && <p className="text-xs text-slate-400">{slots.filter(isOpen).length} available</p>}
        </div>
        {query.isLoading ? (
          <LoadingState label="Loading times..." />
        ) : query.isError ? (
          <ApiErrorBanner error={query.error} onRetry={query.refetch} />
        ) : query.data?.closed_reason ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-sm text-amber-800">
            {query.data.closed_reason}. Please choose another date.
          </p>
        ) : slots.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">No times on this day.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {slots.map((slot) => {
              const open = isOpen(slot);
              const active = open && value === slot.starts_at && dateIn(value, timezone) === date;
              return (
                <button
                  key={slot.starts_at}
                  type="button"
                  disabled={!open}
                  aria-pressed={active}
                  onClick={() => onChange(slot.starts_at)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold tabular-nums transition-all ${
                    !open
                      ? 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed'
                      : active
                        ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-[#1E3A8A] hover:bg-indigo-50/40'
                  }`}
                >
                  <span className={open ? '' : 'line-through'}>{formatTime(slot.starts_at, timezone)}</span>
                  {!open && <span className="block text-[10px] font-normal mt-0.5">{REASONS[slot.reason] ?? ''}</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
