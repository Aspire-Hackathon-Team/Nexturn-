import { useState } from 'react';
import { errorText, fieldErrors } from '../../api/errors.ts';
import { useManage, useManageAction, useWorkspace } from '../../api/workspace.ts';
import { useToast } from '../../context/ToastContext';
import { QueryState } from '../../components/feedback/ApiFeedback';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

const GROUPS = [
  {
    title: 'Queue',
    numbers: [
      ['buffer_minutes', 'Minutes between customers', 0, 60],
      ['auto_skip_minutes', 'Skip after a call without answer (minutes)', 1, 120],
    ],
    switches: [
      ['allow_walk_ins', 'Accept walk-in customers'],
      ['allow_priority', 'Reception may give priority'],
    ],
  },
  {
    title: 'Booking rules',
    numbers: [
      ['min_lead_minutes', 'Book at least this long before (minutes)', 0, 10080],
      ['max_advance_days', 'Book at most this far ahead (days)', 1, 365],
      ['cancel_window_hours', 'Customers may cancel until (hours before)', 0, 168],
    ],
    switches: [['auto_confirm', 'Confirm online bookings at once']],
  },
  {
    title: 'Alerts',
    numbers: [['approaching_tokens', 'Send “your turn is near” when this many are ahead', 1, 20]],
    switches: [
      ['sms_enabled', 'Offer SMS (demo only: no real message is sent)'],
      ['whatsapp_enabled', 'Offer WhatsApp (demo only: no real message is sent)'],
    ],
  },
];

export function SettingsPage() {
  const query = useManage('settings/');
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-600">Rules for the queue, bookings and alerts.</p>
      </div>
      <QueryState query={query}>{(settings) => <SettingsForm settings={settings} />}</QueryState>
    </div>
  );
}

function SettingsForm({ settings }) {
  const { isOwner } = useWorkspace();
  const { addToast } = useToast();
  const [form, setForm] = useState(settings);
  const save = useManageAction({ inline: true });
  const errors = fieldErrors(save.error);
  const submit = (event) => {
    event.preventDefault();
    save.mutate({ method: 'patch', path: 'settings/', body: form }, { onSuccess: () => addToast({ title: 'Settings saved', tone: 'success' }) });
  };
  return (
    <form onSubmit={submit}>
      <fieldset disabled={!isOwner} className="space-y-6">
        {!isOwner && <p className="text-sm text-slate-500">Only the owner can change these settings.</p>}
        {GROUPS.map((group) => (
          <div key={group.title} className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">{group.title}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {group.numbers.map(([key, label, min, max]) => (
                <Input key={key} label={label} type="number" required min={min} max={max} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} error={errors[key]} />
              ))}
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              {group.switches.map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.checked })} className="h-4 w-4 accent-[#1E3A8A]" />
                  {label}
                </label>
              ))}
            </div>
          </div>
        ))}
        {save.isError && Object.keys(errors).length === 0 && <p role="alert" className="text-sm text-rose-600">{errorText(save.error)}</p>}
        {isOwner && <Button type="submit" size="lg" loading={save.isPending}>Save settings</Button>}
      </fieldset>
    </form>
  );
}
