import { useState } from 'react';
import { CheckCircle2, UserPlus } from 'lucide-react';
import { rows } from '../../api/customer.ts';
import { errorText, fieldErrors } from '../../api/errors.ts';
import { useManage, useManageAction, useWorkspace } from '../../api/workspace.ts';
import { formatDuration, formatPakistanPhone, isValidPakistanPhone } from '../../utils/formatters';
import { PK_PHONE_HINT } from '../../utils/constants';
import { Button } from '../ui/Button';
import { Input, Select, Textarea } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { TrackingPassCard } from '../shared/TrackingPassCard';

const EMPTY = {
  full_name: '', phone: '', email: '', service: '', professional: '', notes: '',
  is_priority: false, priority_reason: '', notify_sms: false, notify_whatsapp: false,
};

/** Services that can be booked now, and who can do the chosen one. */
export function useOffers(serviceId) {
  const params = { page_size: 100 };
  const people = rows(useManage('professionals/', { params }).data).filter((person) => person.is_active);
  const services = rows(useManage('services/', { params }).data).filter(
    (service) => service.is_active && people.some((person) => person.service_ids.includes(service.id))
  );
  const eligible = people.filter((person) => person.service_ids.includes(Number(serviceId)));
  return { services, eligible };
}

export function WalkInModal({ onClose }) {
  const { name } = useWorkspace();
  const [form, setForm] = useState(EMPTY);
  const [phoneError, setPhoneError] = useState('');
  const add = useManageAction({ inline: true });
  const settings = useManage('settings/').data;
  const { services, eligible } = useOffers(form.service);
  const errors = fieldErrors(add.error);
  const visit = add.data;

  const set = (changes) => setForm((previous) => ({ ...previous, ...changes }));
  const field = (key) => ({ value: form[key], onChange: (event) => set({ [key]: event.target.value }), error: errors[key] });
  const check = (key) => ({ type: 'checkbox', checked: form[key], onChange: (event) => set({ [key]: event.target.checked }), className: 'h-4 w-4 accent-[#1E3A8A]' });

  const submit = (event) => {
    event.preventDefault();
    const valid = isValidPakistanPhone(form.phone);
    setPhoneError(valid ? '' : 'Enter a valid mobile number, for example +92 300 1234567.');
    if (!valid) return;
    add.mutate({
      path: 'queue/walk-ins/',
      body: { ...form, phone: formatPakistanPhone(form.phone), service: Number(form.service), professional: Number(form.professional) },
    });
  };

  if (visit) {
    return (
      <Modal
        open
        onClose={onClose}
        size="lg"
        title={`Walk-in added · ${visit.token}`}
        description="The customer can follow their turn with this code or link. No account is needed."
        footer={
          <>
            <Button variant="secondary" onClick={() => { add.reset(); setForm(EMPTY); }}>Add another</Button>
            <Button onClick={onClose}>Done</Button>
          </>
        }
      >
        <p className="mb-4 flex items-center gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200/80 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          {visit.customer_name} is now in the line of {visit.professional.display_name}.
        </p>
        <TrackingPassCard visit={visit} businessName={name} onNavigate={onClose} />
      </Modal>
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Add walk-in customer"
      description={`Adds a visitor to today's live queue of ${name}.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="walk-in-form" loading={add.isPending}>
            <UserPlus className="h-4 w-4" />
            Give token
          </Button>
        </>
      }
    >
      <form id="walk-in-form" onSubmit={submit} className="space-y-4">
        {add.isError && Object.keys(errors).length === 0 && <p role="alert" className="text-sm text-rose-600">{errorText(add.error)}</p>}
        <div className="grid sm:grid-cols-2 gap-4">
          <Input label="Customer name" required autoFocus {...field('full_name')} />
          <Input label="Mobile number (+92)" type="tel" required hint={PK_PHONE_HINT} {...field('phone')} error={phoneError || errors.phone} />
          <Select label="Service" required {...field('service')} onChange={(event) => set({ service: event.target.value, professional: '' })}>
            <option value="">Choose...</option>
            {services.map((item) => <option key={item.id} value={item.id}>{item.name} ({formatDuration(item.duration_minutes)})</option>)}
          </Select>
          <Select label="Staff member" required disabled={!form.service} {...field('professional')}>
            <option value="">Choose...</option>
            {eligible.map((item) => <option key={item.id} value={item.id}>{item.display_name}</option>)}
          </Select>
        </div>
        <Input label="Email (optional, for alerts)" type="email" {...field('email')} />
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-700">
          {settings?.sms_enabled && <label className="flex items-center gap-2"><input {...check('notify_sms')} /> SMS (demo only)</label>}
          {settings?.whatsapp_enabled && <label className="flex items-center gap-2"><input {...check('notify_whatsapp')} /> WhatsApp (demo only)</label>}
          {settings?.allow_priority && <label className="flex items-center gap-2"><input {...check('is_priority')} /> Priority</label>}
        </div>
        {form.is_priority && <Input label="Reason for priority" required placeholder="e.g. Needs help walking" {...field('priority_reason')} />}
        <Textarea label="Notes for the staff (optional)" rows={2} {...field('notes')} />
      </form>
    </Modal>
  );
}
