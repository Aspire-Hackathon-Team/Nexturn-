import { useState } from 'react';
import { rows } from '../../api/customer.ts';
import { errorText, fieldErrors } from '../../api/errors.ts';
import { useManage, useManageAction, useWorkspace } from '../../api/workspace.ts';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDuration, formatPakistanPhone, isValidPakistanPhone, todayIn } from '../../utils/formatters';
import { PK_PHONE_HINT } from '../../utils/constants';
import { SlotPicker } from '../shared/SlotPicker';
import { Button } from '../ui/Button';
import { Input, Select, Textarea } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { useOffers } from './WalkInModal';

/** Reception books for a customer: somebody already known, or a new name and phone number. */
export function BookModal({ onClose, onBooked }) {
  const { slug, timezone } = useWorkspace();
  const { addToast } = useToast();
  const [form, setForm] = useState({ full_name: '', phone: '', email: '', service: '', professional: '', notes: '' });
  const [customer, setCustomer] = useState(null);
  const [date, setDate] = useState(todayIn(timezone));
  const [time, setTime] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const book = useManageAction({ inline: true });
  const settings = useManage('settings/').data;
  const { services, eligible } = useOffers(form.service);
  const errors = fieldErrors(book.error);

  const search = useDebounce(form.full_name.trim(), 300);
  const known = rows(useManage('customers/', { params: { search, page_size: 5 }, enabled: !customer && search.length > 1 }).data);

  const set = (changes) => setForm((previous) => ({ ...previous, ...changes }));
  const field = (key) => ({ value: form[key], onChange: (event) => set({ [key]: event.target.value }), error: errors[key] });

  const submit = (event) => {
    event.preventDefault();
    const valid = customer || isValidPakistanPhone(form.phone);
    setPhoneError(valid ? '' : 'Enter a valid mobile number, for example +92 300 1234567.');
    if (!valid) return;
    const person = customer
      ? { customer_id: customer.id }
      : { full_name: form.full_name, phone: formatPakistanPhone(form.phone), email: form.email };
    book.mutate(
      {
        path: 'appointments/',
        body: { ...person, service: Number(form.service), professional: Number(form.professional), starts_at: time, notes: form.notes },
      },
      {
        onSuccess: (visit) => {
          addToast({ title: `Booked: token ${visit.token}`, tone: 'success' });
          onBooked(visit);
        },
        onError: () => setTime(''),
      }
    );
  };

  return (
    <Modal
      open
      size="lg"
      onClose={onClose}
      title="New appointment"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="book-form" disabled={!time} loading={book.isPending}>Book</Button>
        </>
      }
    >
      <form id="book-form" onSubmit={submit} className="space-y-4">
        {book.isError && Object.keys(errors).length === 0 && <p role="alert" className="text-sm text-rose-600">{errorText(book.error)}</p>}
        {customer ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
            <span><span className="font-semibold text-slate-900">{customer.full_name}</span> · {customer.phone}</span>
            <Button size="sm" variant="ghost" onClick={() => setCustomer(null)}>Change</Button>
          </div>
        ) : (
          <>
            <div>
              <Input label="Customer name" required autoFocus autoComplete="off" hint="Type to find a customer, or enter a new name." {...field('full_name')} />
              {known.length > 0 && (
                <ul className="mt-1.5 rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
                  {known.map((item) => (
                    <li key={item.id}>
                      <button type="button" onClick={() => setCustomer(item)} className="w-full px-3.5 py-2 text-left text-sm hover:bg-slate-50">
                        {item.full_name} <span className="text-slate-500">· {item.phone}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Mobile number (+92)" type="tel" required hint={PK_PHONE_HINT} {...field('phone')} error={phoneError || errors.phone} />
              <Input label="Email (optional)" type="email" {...field('email')} />
            </div>
          </>
        )}
        <div className="grid sm:grid-cols-2 gap-4">
          <Select label="Service" required {...field('service')} onChange={(event) => { set({ service: event.target.value, professional: '' }); setTime(''); }}>
            <option value="">Choose...</option>
            {services.map((item) => <option key={item.id} value={item.id}>{item.name} ({formatDuration(item.duration_minutes)})</option>)}
          </Select>
          <Select label="Staff member" required disabled={!form.service} {...field('professional')} onChange={(event) => { set({ professional: event.target.value }); setTime(''); }}>
            <option value="">Choose...</option>
            {eligible.map((item) => <option key={item.id} value={item.id}>{item.display_name}</option>)}
          </Select>
        </div>
        {form.professional && (
          <SlotPicker reception slug={slug} service={Number(form.service)} professional={Number(form.professional)} timezone={timezone} maxDays={settings?.max_advance_days} date={date} onDate={(next) => { setDate(next); setTime(''); }} value={time} onChange={setTime} />
        )}
        <Textarea label="Notes" rows={2} {...field('notes')} />
      </form>
    </Modal>
  );
}
