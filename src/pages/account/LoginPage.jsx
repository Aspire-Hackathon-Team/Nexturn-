import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import { login, useAuth } from '../../api/auth.ts';
import { errorText } from '../../api/errors.ts';
import { BrandMark } from '../../components/ui/BrandMark';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { AccountCard, linkStyle } from './AccountCard';

/** One account works everywhere. `console` only changes the look and where you go next. */
export function LoginPage({ console: forConsole = false }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const next = from ?? (forConsole ? '/admin' : '/my-bookings');
  if (user && !busy) return <Navigate to={next} replace />;

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const person = await login(email.trim(), password);
      navigate(from ?? (person.memberships.length > 0 ? '/admin' : next), { replace: true });
    } catch (problem) {
      setError(errorText(problem));
      setBusy(false);
    }
  };

  const form = (
    <form onSubmit={submit} className="space-y-4">
      <Input label="Email address" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <Input label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <p role="alert" className="text-xs font-medium text-rose-600">{error}</p>}
      <Button type="submit" size="lg" loading={busy} className="w-full">
        {forConsole ? 'Sign in to console' : 'Sign in'}
      </Button>
      <p className="text-sm text-center">
        <Link to="/forgot-password" className={linkStyle}>Forgot your password?</Link>
      </p>
    </form>
  );

  if (!forConsole) {
    return (
      <AccountCard title="Sign in to NexTurn" text="See your bookings, live queue tokens and messages.">
        {form}
        <p className="pt-5 border-t border-slate-100 text-sm text-slate-600 text-center">
          New to NexTurn?{' '}
          <Link to="/register" state={{ from }} className={linkStyle}>Create an account</Link>
        </p>
      </AccountCard>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A1120] bg-navy-grid flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md animate-scale-in">
        <div className="flex justify-center mb-8">
          <BrandMark inverted />
        </div>
        <div className="rounded-3xl bg-white border border-slate-200/90 p-7 sm:p-9 shadow-[0_32px_72px_-20px_rgba(0,0,0,0.55)]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1E3A8A] mb-2">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>For business teams</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Console sign in</h1>
          <p className="mt-1 mb-6 text-sm text-slate-600">Live queue, schedule, staff and reports.</p>
          {form}
          <p className="mt-5 text-sm text-slate-600 text-center">
            New business? <Link to="/register-business" className={linkStyle}>Register it here</Link>
          </p>
        </div>
        <div className="mt-6 text-center">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-white transition-colors">
            <ArrowLeft className="h-4 w-4" />
            Back to the customer website
          </Link>
        </div>
      </div>
    </div>
  );
}
