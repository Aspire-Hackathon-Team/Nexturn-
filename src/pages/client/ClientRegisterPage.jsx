import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { isValidPakistanPhone, formatPakistanPhone } from '../../utils/formatters';
import { PK_PHONE_HINT } from '../../utils/constants';

const registerSchema = z.object({
  name: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email address'),
  phone: z
    .string()
    .refine((val) => isValidPakistanPhone(val), {
      message: 'Enter a valid Pakistani mobile number (e.g. +92 300 1234567)',
    }),
  password: z.string().min(6, 'Use at least 6 characters'),
});

export function ClientRegisterPage() {
  const { registerCustomer } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values) => {
    setServerError('');
    const result = await registerCustomer({
      ...values,
      phone: formatPakistanPhone(values.phone),
    });
    if (!result.ok) {
      setServerError(result.error);
      return;
    }
    addToast({ title: 'Account created', description: 'Welcome to NexTurn.', tone: 'success' });
    navigate('/profile');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl bg-white border border-slate-200 p-7 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Create your account</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Save favorite clinics and salons and keep every booking token in one place.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <Input label="Full name" required placeholder="e.g. Ali Raza" error={errors.name?.message} {...register('name')} />
          <Input label="Email address" type="email" required placeholder="you@example.pk" error={errors.email?.message} {...register('email')} />
          <Input
            label="Mobile number (+92)"
            type="tel"
            inputMode="tel"
            required
            placeholder="+92 300 1234567"
            hint={PK_PHONE_HINT}
            error={errors.phone?.message}
            {...register('phone')}
          />
          <Input label="Password" type="password" required error={errors.password?.message} {...register('password')} />
          {serverError && <p className="text-xs text-rose-600">{serverError}</p>}

          <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
            Create account
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 text-sm text-slate-600 text-center">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-[#1E3A8A] hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
