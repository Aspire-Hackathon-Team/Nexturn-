import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../api/client.ts';
import { fieldErrors, toApiError } from '../../api/errors.ts';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { formatPakistanPhone, isValidPakistanPhone } from '../../utils/formatters';
import { PK_PHONE_HINT } from '../../utils/constants';
import { AccountCard, linkStyle } from './AccountCard';

export const PASSWORD_HINT = 'At least 10 characters, not only numbers and not a common password.';

export function RegisterPage() {
  const from = useLocation().state?.from;
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '' });
  const [phoneError, setPhoneError] = useState('');
  const create = useMutation({
    mutationFn: (body) => api.post('auth/register/', body),
    meta: { inline: true },
  });
  const errors = fieldErrors(create.error);
  const field = (name) => ({
    value: form[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
    error: errors[name],
  });

  const submit = (event) => {
    event.preventDefault();
    const valid = isValidPakistanPhone(form.phone);
    setPhoneError(valid ? '' : 'Enter a valid Pakistani mobile number (e.g. +92 300 1234567)');
    if (valid) create.mutate({ ...form, email: form.email.trim(), phone: formatPakistanPhone(form.phone) });
  };

  if (create.isSuccess) {
    return (
      <AccountCard title="Check your email" text={create.data.message}>
        <p className="text-sm text-slate-600">
          You can already sign in and book. Confirm your address so that alerts reach you.
        </p>
        <Link to="/login" state={{ from }}>
          <Button size="lg" className="w-full">Continue to sign in</Button>
        </Link>
      </AccountCard>
    );
  }

  return (
    <AccountCard title="Create your account" text="Keep every booking and token in one place.">
      <form onSubmit={submit} className="space-y-4">
        <Input label="Full name" autoComplete="name" required placeholder="e.g. Ali Raza" {...field('full_name')} />
        <Input label="Email address" type="email" autoComplete="email" required placeholder="you@example.pk" {...field('email')} />
        <Input label="Mobile number (+92)" type="tel" autoComplete="tel" required placeholder="+92 300 1234567" hint={PK_PHONE_HINT} {...field('phone')} error={phoneError || errors.phone} />
        <Input label="Password" type="password" autoComplete="new-password" required hint={PASSWORD_HINT} {...field('password')} />
        {create.isError && Object.keys(errors).length === 0 && (
          <p role="alert" className="text-xs text-rose-600">{toApiError(create.error).message}</p>
        )}
        <Button type="submit" size="lg" loading={create.isPending} className="w-full">Create account</Button>
      </form>
      <p className="pt-5 border-t border-slate-100 text-sm text-slate-600 text-center">
        Already have an account? <Link to="/login" state={{ from }} className={linkStyle}>Sign in</Link>
      </p>
    </AccountCard>
  );
}
