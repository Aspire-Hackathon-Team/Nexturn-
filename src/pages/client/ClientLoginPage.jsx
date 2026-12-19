import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(4, 'Password must be at least 4 characters'),
});

export function ClientLoginPage() {
  const { loginCustomer } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'tehzeeb.fatima@nexturn.pk',
      password: 'demo-password',
    },
  });

  const onSubmit = async (values) => {
    setServerError('');
    const result = await loginCustomer(values);
    if (!result.ok) {
      setServerError(result.error);
      return;
    }
    addToast({ title: `Welcome back, ${result.user.name}`, tone: 'success' });
    navigate('/my-bookings');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl bg-white border border-slate-200 p-7 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sign in to NexTurn</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Access your bookings, live queue tokens, and notification preferences.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <Input
            label="Email address"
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
          {serverError && <p className="text-xs text-rose-600">{serverError}</p>}

          <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
            Sign in
          </Button>
        </form>

        <p className="mt-5 text-xs text-slate-500 leading-relaxed">
          Demo portal: sign in with any email and 4+ character password. Default demo account matches pre-seeded bookings for Tehzeeb Fatima.
        </p>

        <div className="mt-6 pt-5 border-t border-slate-100 text-sm text-slate-600 text-center">
          New to NexTurn?{' '}
          <Link to="/register" className="font-medium text-[#1E3A8A] hover:underline">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}
