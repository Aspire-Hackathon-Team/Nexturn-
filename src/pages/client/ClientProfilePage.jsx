import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Bookmark, LogOut } from 'lucide-react';
import { logout, useAuth, useChangePassword, useUpdateProfile } from '../../api/auth.ts';
import { api } from '../../api/client.ts';
import { useSavedBusinesses } from '../../api/customer.ts';
import { errorText, fieldErrors } from '../../api/errors.ts';
import { useToast } from '../../context/ToastContext';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { formatPakistanPhone, isValidPakistanPhone } from '../../utils/formatters';
import { PK_PHONE_HINT } from '../../utils/constants';
import { PASSWORD_HINT } from '../account/RegisterPage';
import { ResendVerification } from '../account/ResendVerification';

const CARD = 'rounded-2xl bg-white border border-slate-200 p-6 space-y-4';

export function ClientProfilePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Account & profile</h1>
          <p className="mt-1 text-sm text-slate-600">{user.email}</p>
        </div>
        <Button variant="secondary" onClick={async () => { await logout(); navigate('/'); }}>
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </div>

      {!user.email_verified && <ResendVerification />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <Details user={user} />
          <EmailForm />
          <PasswordForm />
        </div>
        <div className="lg:col-span-5 space-y-6">
          <Alerts user={user} />
          <Saved />
        </div>
      </div>
    </div>
  );
}

function Details({ user }) {
  const { addToast } = useToast();
  const [name, setName] = useState(user.full_name);
  const [phone, setPhone] = useState(user.phone);
  const [phoneError, setPhoneError] = useState('');
  const save = useUpdateProfile();
  const errors = fieldErrors(save.error);

  const submit = (event) => {
    event.preventDefault();
    const changed = phone.trim() !== user.phone;
    if (changed && !isValidPakistanPhone(phone)) {
      setPhoneError('Enter a valid Pakistani mobile number (e.g. +92 300 1234567)');
      return;
    }
    setPhoneError('');
    save.mutate(
      { full_name: name.trim(), ...(changed && { phone: formatPakistanPhone(phone) }) },
      { onSuccess: (data) => { setPhone(data.phone); addToast({ title: 'Profile saved', tone: 'success' }); } }
    );
  };

  return (
    <form onSubmit={submit} className={CARD}>
      <h2 className="text-lg font-semibold text-slate-900">Personal details</h2>
      <Input label="Full name" required value={name} onChange={(e) => setName(e.target.value)} error={errors.full_name} />
      <Input label="Mobile number (+92)" type="tel" required hint={PK_PHONE_HINT} value={phone} onChange={(e) => setPhone(e.target.value)} error={phoneError || errors.phone} />
      <Button type="submit" loading={save.isPending}>Save changes</Button>
    </form>
  );
}

function EmailForm() {
  const [form, setForm] = useState({ new_email: '', password: '' });
  const change = useMutation({ mutationFn: () => api.post('me/email/', form), meta: { inline: true } });
  const errors = fieldErrors(change.error);
  return (
    <form onSubmit={(event) => { event.preventDefault(); change.mutate(); }} className={CARD}>
      <h2 className="text-lg font-semibold text-slate-900">Change email address</h2>
      {change.isSuccess ? (
        <p className="text-sm text-emerald-700">{change.data?.message ?? 'Please open the link we sent to the new address.'}</p>
      ) : (
        <>
          <Input label="New email address" type="email" required value={form.new_email} onChange={(e) => setForm({ ...form, new_email: e.target.value })} error={errors.new_email} />
          <Input label="Your password" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password ?? (change.isError && !errors.new_email ? errorText(change.error) : '')} />
          <Button type="submit" variant="secondary" loading={change.isPending}>Send confirmation link</Button>
        </>
      )}
    </form>
  );
}

function PasswordForm() {
  const { addToast } = useToast();
  const empty = { current_password: '', new_password: '' };
  const [form, setForm] = useState(empty);
  const change = useChangePassword();
  const errors = fieldErrors(change.error);
  const submit = (event) => {
    event.preventDefault();
    change.mutate(form, {
      onSuccess: () => {
        setForm(empty);
        addToast({ title: 'Password changed', description: 'Other devices are signed out.', tone: 'success' });
      },
    });
  };
  return (
    <form onSubmit={submit} className={CARD}>
      <h2 className="text-lg font-semibold text-slate-900">Change password</h2>
      <Input label="Current password" type="password" autoComplete="current-password" required value={form.current_password} onChange={(e) => setForm({ ...form, current_password: e.target.value })} error={errors.current_password} />
      <Input label="New password" type="password" autoComplete="new-password" required hint={PASSWORD_HINT} value={form.new_password} onChange={(e) => setForm({ ...form, new_password: e.target.value })} error={errors.new_password ?? (change.isError && !errors.current_password ? errorText(change.error) : '')} />
      <Button type="submit" variant="secondary" loading={change.isPending}>Change password</Button>
    </form>
  );
}

function Alerts({ user }) {
  const save = useUpdateProfile();
  const channels = [
    ['notify_email', 'Email', user.email_verified ? '' : 'Starts after you confirm your address'],
    ['notify_sms', 'SMS', 'Demo only: no real message is sent yet'],
    ['notify_whatsapp', 'WhatsApp', 'Demo only: no real message is sent yet'],
  ];
  return (
    <div className={CARD}>
      <h2 className="text-base font-semibold text-slate-900">Alerts for new bookings</h2>
      <div className="divide-y divide-slate-100 text-sm">
        {channels.map(([field, label, note]) => (
          <label key={field} className="py-3 flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-slate-800">{label}{note && <span className="block text-[11px] text-slate-500">{note}</span>}</span>
            <input type="checkbox" checked={user[field]} disabled={save.isPending} onChange={(e) => save.mutate({ [field]: e.target.checked })} className="h-4 w-4 accent-[#1E3A8A]" />
          </label>
        ))}
      </div>
    </div>
  );
}

function Saved() {
  const { list, toggle } = useSavedBusinesses();
  return (
    <div className={CARD}>
      <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
        <Bookmark className="h-4 w-4 text-[#1E3A8A]" />
        Saved locations
      </h2>
      {list.length === 0 && <p className="text-sm text-slate-500">You have not saved any businesses yet.</p>}
      <ul className="divide-y divide-slate-100">
        {list.map((business) => (
          <li key={business.slug} className="py-2.5 flex items-center justify-between gap-3 text-sm">
            <Link to={`/businesses/${business.slug}`} className="font-medium text-slate-900 hover:text-[#1E3A8A] truncate">{business.name}</Link>
            <button type="button" onClick={() => toggle.mutate({ slug: business.slug, save: false })} className="text-xs text-slate-500 hover:text-rose-700 shrink-0">Remove</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
