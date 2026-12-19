import { WEEKDAYS } from '../../utils/constants';

/**
 * One time range per weekday. `value` is a list of { weekday, [start], [end] }; a missing day is
 * free or closed. Used for opening hours and for the shifts of a staff member.
 */
export function WeekEditor({ value, onChange, start, end, offLabel = 'Closed', disabled = false }) {
  const set = (weekday, changes) => onChange(value.map((row) => (row.weekday === weekday ? { ...row, ...changes } : row)));
  const toggle = (weekday, off) =>
    onChange(
      off
        ? value.filter((row) => row.weekday !== weekday)
        : [...value, { weekday, [start]: '09:00', [end]: '17:00' }].sort((a, b) => a.weekday - b.weekday)
    );

  return (
    <div className="divide-y divide-slate-100">
      {WEEKDAYS.map((day, weekday) => {
        const row = value.find((item) => item.weekday === weekday);
        const input = (key, label) => (
          <input
            type="time"
            required
            disabled={disabled}
            aria-label={`${day}: ${label}`}
            value={row[key].slice(0, 5)}
            onChange={(event) => set(weekday, { [key]: event.target.value })}
            className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums"
          />
        );
        return (
          <div key={day} className="py-2.5 flex flex-wrap items-center justify-between gap-3 min-h-[56px]">
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-slate-900 w-24">{day}</span>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                <input type="checkbox" disabled={disabled} checked={!row} onChange={(event) => toggle(weekday, event.target.checked)} className="h-4 w-4 accent-[#1E3A8A]" />
                {offLabel}
              </label>
            </div>
            {row && (
              <div className="flex items-center gap-2 text-sm">
                {input(start, 'from')}
                <span className="text-slate-400">to</span>
                {input(end, 'to')}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
