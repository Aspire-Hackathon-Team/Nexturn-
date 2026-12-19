import { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useNexTurn } from '../../context/NexTurnContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { DAYS_OF_WEEK, DAY_LABELS, PK_CITIES, TIMEZONE_OFFSET_LABEL, PK_PHONE_HINT } from '../../utils/constants';
import {
  generateId,
  formatDisplayDate,
  formatTime12h,
  isValidPakistanPhone,
  formatPakistanPhone,
} from '../../utils/formatters';

export function BusinessProfilePage() {
  const { activeBusiness, updateBusiness } = useNexTurn();
  const { addToast } = useToast();

  const [form, setForm] = useState(null);
  const [newHolidayLabel, setNewHolidayLabel] = useState('');
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newBreakLabel, setNewBreakLabel] = useState('');
  const [newBreakStart, setNewBreakStart] = useState('12:30');
  const [newBreakEnd, setNewBreakEnd] = useState('13:00');

  useEffect(() => {
    if (activeBusiness) {
      setForm({
        name: activeBusiness.name,
        subcategory: activeBusiness.subcategory,
        location: activeBusiness.location,
        city: activeBusiness.city,
        address: activeBusiness.address,
        phone: activeBusiness.phone,
        email: activeBusiness.email,
        description: activeBusiness.description,
        openingHours: activeBusiness.openingHours,
        breaks: activeBusiness.breaks || [],
        holidays: activeBusiness.holidays || [],
      });
    }
  }, [activeBusiness]);

  if (!form || !activeBusiness) return null;

  const updateHour = (day, field, value) => {
    setForm((prev) => ({
      ...prev,
      openingHours: {
        ...prev.openingHours,
        [day]: { ...prev.openingHours[day], [field]: value },
      },
    }));
  };

  const addBreak = () => {
    if (!newBreakLabel.trim()) return;
    setForm((prev) => ({
      ...prev,
      breaks: [...prev.breaks, { id: generateId('brk'), label: newBreakLabel.trim(), start: newBreakStart, end: newBreakEnd }],
    }));
    setNewBreakLabel('');
  };

  const addHoliday = () => {
    if (!newHolidayLabel.trim() || !newHolidayDate) return;
    setForm((prev) => ({
      ...prev,
      holidays: [...prev.holidays, { id: generateId('hol'), label: newHolidayLabel.trim(), date: newHolidayDate }],
    }));
    setNewHolidayLabel('');
    setNewHolidayDate('');
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (form.phone.trim() && !isValidPakistanPhone(form.phone, { allowLandline: true })) {
      addToast({
        title: 'Enter a valid Pakistani phone number',
        description: PK_PHONE_HINT,
        tone: 'error',
      });
      return;
    }
    updateBusiness(activeBusiness.id, {
      ...form,
      phone: form.phone.trim() ? formatPakistanPhone(form.phone) : '',
    });
    addToast({
      title: 'Business profile saved',
      description: 'Opening hours (PKT), breaks, and holidays immediately apply to booking slots.',
      tone: 'success',
    });
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Business profile</h1>
          <p className="mt-1 text-sm text-slate-600">Details, opening hours, daily breaks, and closure holidays.</p>
        </div>
        <Button type="submit">Save profile</Button>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">General information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Business name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Input label="Specialty / subtitle" value={form.subcategory} onChange={(e) => setForm({ ...form, subcategory: e.target.value })} />
          <Input
            label="Phone (+92)"
            type="tel"
            inputMode="tel"
            placeholder="+92 300 1234567"
            hint={PK_PHONE_HINT}
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Area / neighborhood" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          <div>
            <Input
              label="City"
              list="pk-cities"
              placeholder="Karachi"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
            <datalist id="pk-cities">
              {PK_CITIES.map((city) => (
                <option key={city} value={city} />
              ))}
            </datalist>
          </div>
        </div>
        <Input label="Street address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        <Textarea label="Public description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </div>

      {/* Opening Hours */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">Opening hours</h2>
          <span className="text-xs font-medium text-slate-500">{TIMEZONE_OFFSET_LABEL}</span>
        </div>
        <div className="divide-y divide-slate-100">
          {DAYS_OF_WEEK.map((day) => {
            const h = form.openingHours?.[day] || { open: '09:00', close: '17:00', closed: false };
            return (
              <div key={day} className="py-3 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                <div className="flex items-center gap-4 min-w-[160px]">
                  <span className="text-sm font-medium text-slate-900 w-24">{DAY_LABELS[day]}</span>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                    <input type="checkbox" checked={Boolean(h.closed)} onChange={(e) => updateHour(day, 'closed', e.target.checked)} className="h-4 w-4 accent-[#1E3A8A]" />
                    Closed
                  </label>
                </div>
                {!h.closed && (
                  <div className="flex items-center gap-2 text-sm">
                    <input type="time" value={h.open} onChange={(e) => updateHour(day, 'open', e.target.value)} className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums" />
                    <span className="text-slate-400">to</span>
                    <input type="time" value={h.close} onChange={(e) => updateHour(day, 'close', e.target.value)} className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Breaks & Holidays */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Daily breaks</h2>
          <ul className="divide-y divide-slate-100">
            {form.breaks.length === 0 && <li className="text-xs text-slate-500 py-2">No scheduled daily breaks.</li>}
            {form.breaks.map((brk) => (
              <li key={brk.id} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium text-slate-900">{brk.label}</p>
                  <p className="text-xs text-slate-500 tabular-nums">{formatTime12h(brk.start)} – {formatTime12h(brk.end)} PKT</p>
                </div>
                <button type="button" onClick={() => setForm((p) => ({ ...p, breaks: p.breaks.filter((x) => x.id !== brk.id) }))} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg" aria-label={`Remove break ${brk.label}`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <input type="text" placeholder="Break label (e.g. Lunch)" value={newBreakLabel} onChange={(e) => setNewBreakLabel(e.target.value)} className="w-full h-9 rounded-lg border border-slate-200 px-3 text-xs" />
            <div className="flex items-center gap-2">
              <input type="time" value={newBreakStart} onChange={(e) => setNewBreakStart(e.target.value)} className="h-9 flex-1 rounded-lg border border-slate-200 px-2.5 text-xs" />
              <input type="time" value={newBreakEnd} onChange={(e) => setNewBreakEnd(e.target.value)} className="h-9 flex-1 rounded-lg border border-slate-200 px-2.5 text-xs" />
              <Button type="button" variant="secondary" size="sm" onClick={addBreak}>
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Holidays & closures</h2>
          <ul className="divide-y divide-slate-100">
            {form.holidays.length === 0 && <li className="text-xs text-slate-500 py-2">No upcoming closures.</li>}
            {form.holidays.map((hol) => (
              <li key={hol.id} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium text-slate-900">{hol.label}</p>
                  <p className="text-xs text-slate-500 tabular-nums">{formatDisplayDate(hol.date)}</p>
                </div>
                <button type="button" onClick={() => setForm((p) => ({ ...p, holidays: p.holidays.filter((x) => x.id !== hol.id) }))} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg" aria-label={`Remove holiday ${hol.label}`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <input type="text" placeholder="Holiday label" value={newHolidayLabel} onChange={(e) => setNewHolidayLabel(e.target.value)} className="w-full h-9 rounded-lg border border-slate-200 px-3 text-xs" />
            <div className="flex items-center gap-2">
              <input type="date" value={newHolidayDate} onChange={(e) => setNewHolidayDate(e.target.value)} className="h-9 flex-1 rounded-lg border border-slate-200 px-2.5 text-xs" />
              <Button type="button" variant="secondary" size="sm" onClick={addHoliday}>
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
