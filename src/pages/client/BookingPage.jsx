import { useState } from 'react';
import { useParams, useSearchParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Check, Calendar, Clock, User } from 'lucide-react';
import { useAuth } from '../../api/auth.ts';
import { useBook, useBusiness } from '../../api/customer.ts';
import { toApiError } from '../../api/errors.ts';
import { useToast } from '../../context/ToastContext';
import { QueryState } from '../../components/feedback/ApiFeedback';
import { SlotPicker } from '../../components/shared/SlotPicker';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import {
  formatMoney,
  formatDate,
  formatDateTime,
  formatDuration,
  formatShifts,
  getInitials,
  isValidPakistanPhone,
  formatPakistanPhone,
  todayIn,
} from '../../utils/formatters';
import { PK_PHONE_HINT } from '../../utils/constants';

const customerSchema = z.object({
  full_name: z.string().trim().min(2, 'Enter your full name'),
  phone: z.string().refine(isValidPakistanPhone, {
    message: 'Enter a valid Pakistani mobile number (e.g. +92 300 1234567 or 0300-1234567)',
  }),
  notes: z.string().max(1000, 'Keep notes under 1000 characters').optional(),
});

const STEPS = [
  { id: 1, label: 'Service' },
  { id: 2, label: 'Staff' },
  { id: 3, label: 'Date & Time' },
  { id: 4, label: 'Details' },
  { id: 5, label: 'Confirm' },
];

export function BookingPage() {
  const { slug } = useParams();
  const { isLoading } = useAuth();
  const query = useBusiness(slug);
  // The form starts with the details of the signed-in person, so wait for them.
  return (
    <QueryState query={isLoading ? { isPending: true } : query}>
      {(business) => <BookingForm business={business} />}
    </QueryState>
  );
}

/** Service, specialist, date and time are kept in the address, so signing in does not lose them. */
function BookingForm({ business }) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { addToast } = useToast();
  const book = useBook();

  const choose = (changes) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const [name, value] of Object.entries(changes)) {
          if (value) next.set(name, value);
          else next.delete(name);
        }
        return next;
      },
      { replace: true }
    );

  // Only services that somebody can do may be booked.
  const services = business.services.filter((item) =>
    business.professionals.some((person) => person.service_ids.includes(item.id))
  );
  const selectedService = services.find((item) => item.id === Number(params.get('service')));
  const eligibleStaff = business.professionals.filter((person) => person.service_ids.includes(selectedService?.id));
  const selectedStaff = eligibleStaff.find((person) => person.id === Number(params.get('professional')));
  const date = params.get('date') || todayIn(business.timezone);
  const startsAt = params.get('time') || '';

  const [step, setStep] = useState(user && selectedService && selectedStaff && startsAt ? 4 : 1);
  const [customerDetails, setCustomerDetails] = useState(null);
  const { register, handleSubmit, setError, formState: { errors } } = useForm({
    resolver: zodResolver(customerSchema),
    defaultValues: { full_name: user?.full_name ?? '', phone: user?.phone ?? '', notes: '' },
  });

  const continueToDetails = () => {
    if (user) setStep(4);
    else navigate('/login', { state: { from: location.pathname + location.search } });
  };

  const onDetailsSubmit = (data) => {
    setCustomerDetails({ ...data, phone: formatPakistanPhone(data.phone) });
    setStep(5);
  };

  const handleConfirmBooking = () =>
    book.mutate(
      {
        business: business.slug,
        service: selectedService.id,
        professional: selectedStaff.id,
        starts_at: startsAt,
        ...customerDetails,
      },
      {
        onSuccess: (visit) => {
          addToast({ title: `Token ${visit.token} is yours`, tone: 'success' });
          navigate(`/booking-confirmation/${visit.reference}`, { replace: true });
        },
        onError: (error) => {
          const { status, fields } = toApiError(error);
          const invalid = ['full_name', 'phone', 'notes'].filter((name) => fields[name]);
          invalid.forEach((name) => setError(name, { message: fields[name][0] }));
          if (invalid.length > 0) setStep(4);
          else if (status === 409) {
            // Somebody else took this time, or the hours changed.
            choose({ time: '' });
            setStep(3);
          }
        },
      }
    );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to={`/businesses/${business.slug}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to {business.name}
      </Link>

      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Book an appointment</h1>
        <p className="text-sm text-slate-600 mt-1">{[business.name, business.neighborhood, business.city].filter(Boolean).join(' · ')}</p>
      </div>

      {/* Stepper */}
      <div className="rounded-2xl bg-white border border-slate-200/85 px-4 sm:px-6 py-4 mb-8 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <ol className="flex items-center justify-between gap-2 overflow-x-auto" aria-label="Booking progress">
          {STEPS.map((s) => {
            const done = step > s.id;
            const active = step === s.id;
            return (
              <li key={s.id} className="flex items-center gap-2 shrink-0 flex-1 last:flex-initial">
                <button
                  type="button"
                  disabled={s.id > step && !done}
                  onClick={() => {
                    if (s.id < step) setStep(s.id);
                  }}
                  className={`inline-flex items-center gap-2.5 text-xs font-semibold transition-colors ${
                    active ? 'text-[#0F172A]' : done ? 'text-[#1E3A8A]' : 'text-slate-400'
                  }`}
                >
                  <span
                    className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-semibold tabular-nums transition-all ${
                      done
                        ? 'bg-[#1E3A8A] text-white'
                        : active
                          ? 'bg-[#0F172A] text-white ring-4 ring-slate-900/10'
                          : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {done ? <Check className="h-3.5 w-3.5" /> : s.id}
                  </span>
                  <span className="whitespace-nowrap">{s.label}</span>
                </button>
                {s.id < STEPS.length && (
                  <span className={`hidden sm:block flex-1 h-[2px] mx-2 rounded-full ${done ? 'bg-[#1E3A8A]' : 'bg-slate-100'}`} />
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 rounded-2xl bg-white border border-slate-200/90 p-6 sm:p-7 shadow-[0_1px_2px_rgba(15,23,42,0.03)] animate-fade-up" key={step}>
          {/* Step 1: Service */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">1. Select a service</h2>
                <p className="text-xs text-slate-500 mt-0.5">Choose the appointment type you would like to book.</p>
              </div>
              {services.length === 0 && (
                <p className="text-sm text-slate-500">This business has no services to book online yet.</p>
              )}
              <div className="space-y-3 pt-1">
                {services.map((svc) => {
                  const selected = svc.id === selectedService?.id;
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => choose({ service: svc.id, professional: '', time: '' })}
                      className={`w-full text-left rounded-xl border p-4.5 transition-all flex items-center justify-between gap-4 ${
                        selected
                          ? 'border-[#1E3A8A] bg-indigo-50/45 ring-2 ring-[#1E3A8A]/12'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900">{svc.name}</p>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{svc.description}</p>
                        <p className="text-xs text-slate-500 mt-2 tabular-nums">
                          {[svc.service_type, formatDuration(svc.duration_minutes)].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <span className="text-base font-semibold text-slate-900 tabular-nums">
                          {formatMoney(svc.price, business.currency)}
                        </span>
                        <span
                          className={`h-5 w-5 rounded-full border flex items-center justify-center transition-colors ${
                            selected ? 'bg-[#1E3A8A] border-[#1E3A8A] text-white' : 'border-slate-300'
                          }`}
                        >
                          {selected && <Check className="h-3 w-3" />}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="pt-5 flex justify-end border-t border-slate-100">
                <Button disabled={!selectedService} size="lg" onClick={() => setStep(2)}>
                  Continue to staff
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Staff */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">2. Choose a specialist</h2>
                <p className="text-xs text-slate-500 mt-0.5">Available professionals assigned to {selectedService?.name}.</p>
              </div>
              <div className="space-y-3 pt-1">
                {eligibleStaff.map((member) => {
                  const selected = member.id === selectedStaff?.id;
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => choose({ professional: member.id, time: '' })}
                      className={`w-full text-left rounded-xl border p-4.5 transition-all flex items-center justify-between gap-4 ${
                        selected
                          ? 'border-[#1E3A8A] bg-indigo-50/45 ring-2 ring-[#1E3A8A]/12'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="h-11 w-11 rounded-xl bg-[#0F172A] text-white text-sm font-semibold flex items-center justify-center shrink-0">
                          {getInitials(member.display_name)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">{member.display_name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {[member.title, formatShifts(member.shifts)].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="pt-5 flex items-center justify-between border-t border-slate-100">
                <Button variant="secondary" onClick={() => setStep(1)}>Back</Button>
                <Button disabled={!selectedStaff} size="lg" onClick={() => setStep(3)}>
                  Continue to date & time
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Date & Slot */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">3. Pick a date and open time slot</h2>
                <p className="text-xs text-slate-500 mt-0.5">Breaks, holidays, past times and booked times cannot be chosen.</p>
              </div>

              <SlotPicker
                slug={business.slug}
                service={selectedService?.id}
                professional={selectedStaff?.id}
                timezone={business.timezone}
                maxDays={business.booking_rules.max_advance_days}
                date={date}
                onDate={(next) => choose({ date: next, time: '' })}
                value={startsAt}
                onChange={(time) => choose({ date, time })}
              />

              <div className="pt-5 flex items-center justify-between border-t border-slate-100">
                <Button variant="secondary" onClick={() => setStep(2)}>Back</Button>
                <Button disabled={!startsAt} size="lg" onClick={continueToDetails}>
                  {user ? 'Continue to details' : 'Sign in to continue'}
                </Button>
              </div>
            </div>
          )}

          {/* Step 4: Customer Details */}
          {step === 4 && (
            <form onSubmit={handleSubmit(onDetailsSubmit)} className="space-y-4">
              <div className="mb-2">
                <h2 className="text-lg font-semibold text-slate-900">4. Your details</h2>
                <p className="text-xs text-slate-500 mt-0.5">Used to generate your booking reference and live queue updates.</p>
              </div>
              <Input label="Full name" required error={errors.full_name?.message} {...register('full_name')} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Email address" value={user?.email ?? ''} disabled hint="From your account. Change it on your profile page." />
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
              </div>
              <Textarea
                label="Notes for the desk (optional)"
                placeholder="Accessibility needs, symptoms, or styling preferences..."
                error={errors.notes?.message}
                {...register('notes')}
              />
              <div className="pt-5 flex items-center justify-between border-t border-slate-100">
                <Button variant="secondary" onClick={() => setStep(3)}>Back</Button>
                <Button type="submit" size="lg">Review booking</Button>
              </div>
            </form>
          )}

          {/* Step 5: Confirm */}
          {step === 5 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">5. Review and confirm</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {business.booking_rules.auto_confirm ? 'Your booking is confirmed at once.' : 'The business confirms your booking first.'}
                </p>
              </div>

              <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-5 bg-slate-50/40">
                <div className="py-3.5 flex justify-between gap-4 text-sm">
                  <dt className="text-slate-500">Business</dt>
                  <dd className="font-semibold text-slate-900 text-right">{business.name}</dd>
                </div>
                <div className="py-3.5 flex justify-between gap-4 text-sm">
                  <dt className="text-slate-500">Service</dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {selectedService?.name} ({formatMoney(selectedService?.price, business.currency)})
                  </dd>
                </div>
                <div className="py-3.5 flex justify-between gap-4 text-sm">
                  <dt className="text-slate-500">Specialist</dt>
                  <dd className="font-medium text-slate-900 text-right">{selectedStaff?.display_name}</dd>
                </div>
                <div className="py-3.5 flex justify-between gap-4 text-sm">
                  <dt className="text-slate-500">Date & time</dt>
                  <dd className="font-semibold text-[#1E3A8A] tabular-nums text-right">
                    {formatDateTime(startsAt, business.timezone)}
                  </dd>
                </div>
                <div className="py-3.5 flex justify-between gap-4 text-sm">
                  <dt className="text-slate-500">Customer</dt>
                  <dd className="font-medium text-slate-900 text-right">{customerDetails?.full_name}</dd>
                </div>
                <div className="py-3.5 flex justify-between gap-4 text-sm">
                  <dt className="text-slate-500">Contact</dt>
                  <dd className="text-slate-700 text-right">{user?.email} · {customerDetails?.phone}</dd>
                </div>
              </dl>

              <div className="pt-3 flex items-center justify-between">
                <Button variant="secondary" onClick={() => setStep(4)}>Back</Button>
                <Button variant="indigo" size="lg" loading={book.isPending} onClick={handleConfirmBooking}>
                  Confirm booking
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Summary Sidebar */}
        <aside className="lg:col-span-4 rounded-2xl bg-white border border-slate-200/90 p-6 space-y-5 sticky top-24 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">Booking summary</h3>
            {selectedService && (
              <span className="text-sm font-bold text-slate-900 tabular-nums">
                {formatMoney(selectedService.price, business.currency)}
              </span>
            )}
          </div>
          <div className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Service</p>
                <p className="font-medium text-slate-900">{selectedService?.name || 'Not selected'}</p>
                {selectedService && (
                  <p className="text-xs text-slate-500 tabular-nums mt-0.5">{formatDuration(selectedService.duration_minutes)}</p>
                )}
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                <User className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Specialist</p>
                <p className="font-medium text-slate-900">{selectedStaff?.display_name || 'Choose specialist'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                <Calendar className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Date & time</p>
                <p className="font-medium text-slate-900 tabular-nums">
                  {startsAt ? formatDateTime(startsAt, business.timezone) : formatDate(date)}
                </p>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
            You can cancel or reschedule in My Bookings until {business.booking_rules.cancel_window_hours ? `${business.booking_rules.cancel_window_hours} h before` : 'the start of'} the appointment.
          </div>
        </aside>
      </div>
    </div>
  );
}
