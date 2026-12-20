import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../api/client.ts';
import { errorText } from '../../api/errors.ts';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { AccountCard, linkStyle } from './AccountCard';
import { PASSWORD_HINT } from './RegisterPage';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const send = useMutation({
    mutationFn: () => api.post('auth/password/forgot/', { email: email.trim() }),
    meta: { inline: true },
  });

  if (send.isSuccess) {
    return (
      <AccountCard title="Check your email" text={send.data.message}>
        <Link to="/login" className={linkStyle}>Back to sign in</Link>
      </AccountCard>
    );
  }
  return (
    <AccountCard title="Forgot your password?" text="We will send you a link to choose a new one.">
      <form onSubmit={(event) => { event.preventDefault(); send.mutate(); }} className="space-y-4">
        <Input label="Email address" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={send.isError ? errorText(send.error) : ''} />
        <Button type="submit" size="lg" loading={send.isPending} className="w-full">Send the link</Button>
      </form>
    </AccountCard>
  );
}

/** Opened from the email: /reset-password?uid=...&token=... */
export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const [password, setPassword] = useState('');
  const save = useMutation({
    mutationFn: () =>
      api.post('auth/password/reset/', {
        uid: params.get('uid'),
        token: params.get('token'),
        new_password: password,
      }),
    meta: { inline: true },
  });

  if (save.isSuccess) {
    return (
      <AccountCard title="Password changed" text="Please sign in with your new password.">
        <Link to="/login"><Button size="lg" className="w-full">Sign in</Button></Link>
      </AccountCard>
    );
  }
  if (!params.get('uid') || !params.get('token')) {
    return (
      <AccountCard title="This link is not complete" text="Please open the link from the email again, or ask for a new one.">
        <Link to="/forgot-password" className={linkStyle}>Ask for a new link</Link>
      </AccountCard>
    );
  }
  return (
    <AccountCard title="Choose a new password">
      <form onSubmit={(event) => { event.preventDefault(); save.mutate(); }} className="space-y-4">
        <Input label="New password" type="password" autoComplete="new-password" required hint={PASSWORD_HINT} value={password} onChange={(e) => setPassword(e.target.value)} error={save.isError ? errorText(save.error) : ''} />
        <Button type="submit" size="lg" loading={save.isPending} className="w-full">Save password</Button>
        {save.isError && (
          <p className="text-sm"><Link to="/forgot-password" className={linkStyle}>Ask for a new link</Link></p>
        )}
      </form>
    </AccountCard>
  );
}
