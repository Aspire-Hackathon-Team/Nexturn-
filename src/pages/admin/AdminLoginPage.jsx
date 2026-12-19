import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { BrandMark } from '../../components/ui/BrandMark';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

const adminLoginSchema = z.object({
  email: z.string().email('Enter a valid work email'),
  password: z.string().min(4, 'Password must be at least 4 characters'),
});

export function AdminLoginPage() {
  const { loginAdmin } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');

  const fromPath = location.state?.from?.pathname || '/admin';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
      email: 'ops@shifacare.pk',
      password: 'admin-demo',
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    const result = await loginAdmin(values);
    if (!result.ok) {
      setServerError(result.error);
      return;
    }
    addToast({ title: 'Signed in to Admin Console', description: 'Demo operations session active.', tone: 'success' });
    navigate(fromPath.startsWith('/admin') ? fromPath : '/admin', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#0A1120] bg-navy-grid flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md animate-scale-in">
        <div className="flex justify-center mb-8">
          <BrandMark inverted />
        </div>

        <div className="rounded-3xl bg-white border border-slate-200/90 p-7 sm:p-9 shadow-[0_32px_72px_-20px_rgba(0,0,0,0.55)]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1E3A8A] mb-2">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Protected Operations Console</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin sign in</h1>
          <p className="mt-1 text-sm text-slate-600">
            Access live queues, schedules, staff availability, and analytics.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <Input
              label="Work email"
              type="email"
              required
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Password"
              type="password"
              required
              error={errors.password?.message}
              {...register('password')}
            />
            {serverError && <p className="text-xs font-medium text-rose-600">{serverError}</p>}

            <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
              Sign in to Console
            </Button>
          </form>

          <p className="mt-5 text-xs text-slate-500 leading-relaxed">
            Demo access: pre-filled credentials work out of the box (any valid email and 4+ character password). Separate from customer portal accounts.
          </p>
        </div>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to Customer Portal
          </Link>
        </div>
      </div>
    </div>
  );
}
