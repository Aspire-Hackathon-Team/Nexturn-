import { useState, useMemo, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Check, Calendar, Clock, User } from 'lucide-react';
import { useNexTurn } from '../../context/NexTurnContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getAvailableTimeSlots } from '../../services/bookingService';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  formatCurrency,
  formatDuration,
  formatDisplayDate,
  formatDayMonth,
  formatWeekdayShort,
  formatTime12h,
  formatShift12h,
  getTodayISO,
  addDaysISO,
  getInitials,
  isValidPakistanPhone,
  formatPakistanPhone,
} from '../../utils/formatters';
import { TIMEZONE_OFFSET_LABEL, PK_PHONE_HINT } from '../../utils/constants';

const customerSchema = z.object({
  customerName: z.string().min(2, 'Enter your full name'),
  customerEmail: z.string().email('Enter a valid email address'),
  customerPhone: z
    .string()
    .refine((val) => isValidPakistanPhone(val), {
      message: 'Enter a valid Pakistani mobile number (e.g. +92 300 1234567 or 0300-1234567)',
    }),
  notes: z.string().max(300, 'Keep notes under 300 characters').optional(),
});

const STEPS = [
  { id: 1, label: 'Service' },
  { id: 2, label: 'Staff' },
  { id: 3, label: 'Date & Time' },
  { id: 4, label: 'Details' },
  { id: 5, label: 'Confirm' },
];

export function BookingPage() {
  const { businessId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { state, createAppointment } = useNexTurn();
  const { customerUser } = useAuth();
  const { addToast } = useToast();

  const business = state.businesses.find((b) => b.id === businessId);
  const services = useMemo(
    () => state.services.filter((s) => s.businessId === businessId && s.active),
    [state.services, businessId]
  );

  const [step, setStep] = useState(1);
  const [selectedServiceId, setSelectedServiceId] = useState(searchParams.get('serviceId') || services[0]?.id || '');
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => getTodayISO());
  const [selectedTime, setSelectedTime] = useState('');
  const [customerDetails, setCustomerDetails] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      customerName: customerUser?.name || '',
      customerEmail: customerUser?.email || '',
      customerPhone: customerUser?.phone || '',
      notes: '',
    },
  });

  const eligibleStaff = useMemo(() => {
    const allBizStaff = state.staff.filter((s) => s.businessId === businessId);
    if (!selectedServiceId) return allBizStaff;
    const assigned = allBizStaff.filter((s) => (s.serviceIds || []).includes(selectedServiceId));
    return assigned.length > 0 ? assigned : allBizStaff;
  }, [state.staff, businessId, selectedServiceId]);

  useEffect(() => {
    if (!eligibleStaff.some((s) => s.id === selectedStaffId)) {
      setSelectedStaffId(eligibleStaff[0]?.id || '');
    }
  }, [eligibleStaff, selectedStaffId]);

  const dateOptions = useMemo(() => {
    const today = getTodayISO();
    return Array.from({ length: 7 }).map((_, i) => addDaysISO(today, i));
  }, []);

  const slotResult = useMemo(() => {
    if (!businessId || !selectedServiceId || !selectedDate) {
      return { closedReason: '', slots: [] };
    }
    return getAvailableTimeSlots({
      state,
      businessId,
      serviceId: selectedServiceId,
      staffId: selectedStaffId,
      dateISO: selectedDate,
    });
  }, [state, businessId, selectedServiceId, selectedStaffId, selectedDate]);

  useEffect(() => {
    if (selectedTime && !slotResult.slots.some((s) => s.time === selectedTime && s.available)) {
      setSelectedTime('');
    }
  }, [slotResult, selectedTime]);

  if (!business) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="rounded-2xl bg-white border border-slate-200">
          <EmptyState
            title="Business unavailable"
            description="We could not locate this business to start a booking."
            action={<Button onClick={() => navigate('/businesses')}>Explore businesses</Button>}
          />
        </div>
      </div>
    );
  }

  const selectedService = services.find((s) => s.id === selectedServiceId);
  const selectedStaff = eligibleStaff.find((s) => s.id === selectedStaffId);

  const onDetailsSubmit = (data) => {
    setCustomerDetails({
      ...data,
      customerPhone: formatPakistanPhone(data.customerPhone),
    });
    setStep(5);
  };

  const handleConfirmBooking = async () => {
    if (!selectedService || !selectedStaff || !selectedDate || !selectedTime || !customerDetails) {
      addToast({ title: 'Incomplete booking details', tone: 'error' });
      return;
    }
    const check = getAvailableTimeSlots({
      state,
      businessId: business.id,
      serviceId: selectedService.id,
      staffId: selectedStaff.id,
      dateISO: selectedDate,
    });
    const stillOpen = check.slots.some((s) => s.time === selectedTime && s.available);
    if (!stillOpen) {
      addToast({
        title: 'Slot no longer available',
        description: 'Please select another open time slot.',
        tone: 'error',
      });
      setStep(3);
      return;
    }

    const created = await createAppointment({
      businessId: business.id,
      serviceId: selectedService.id,
      staffId: selectedStaff.id,
      date: selectedDate,
      time: selectedTime,
      duration: selectedService.duration,
      customerName: customerDetails.customerName,
      customerEmail: customerDetails.customerEmail,
      customerPhone: customerDetails.customerPhone,
      notes: customerDetails.notes || '',
      actor: 'Customer Portal',
    });

    if (created) {
      addToast({
        title: `Booking confirmed (${created.token})`,
        description: `Reference ${created.ref} saved.`,
        tone: 'success',
      });
      navigate('/booking-confirmation', {
        state: {
          appointment: created,
          businessName: business.name,
          serviceName: selectedService.name,
          staffName: selectedStaff.name,
        },
      });
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to={`/businesses/${business.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to {business.name}
      </Link>

      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Book an appointment</h1>
        <p className="text-sm text-slate-600 mt-1">{business.name} · {business.location}, {business.city}</p>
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
              <div className="space-y-3 pt-1">
                {services.map((svc) => {
                  const selected = svc.id === selectedServiceId;
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => setSelectedServiceId(svc.id)}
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
                          {svc.category} · {formatDuration(svc.duration)}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <span className="text-base font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(svc.price)}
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
                <Button disabled={!selectedServiceId} size="lg" onClick={() => setStep(2)}>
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
                  const selected = member.id === selectedStaffId;
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => setSelectedStaffId(member.id)}
                      className={`w-full text-left rounded-xl border p-4.5 transition-all flex items-center justify-between gap-4 ${
                        selected
                          ? 'border-[#1E3A8A] bg-indigo-50/45 ring-2 ring-[#1E3A8A]/12'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="h-11 w-11 rounded-xl bg-[#0F172A] text-white text-sm font-semibold flex items-center justify-center shrink-0">
                          {getInitials(member.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">{member.name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {member.role} · Shift {formatShift12h(member.shift)}
                          </p>
                        </div>
                      </div>
                      <span className={`text-xs font-medium whitespace-nowrap ${member.available ? 'text-emerald-700' : 'text-slate-500'}`}>
                        {member.available ? 'Available' : 'Off duty today'}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="pt-5 flex items-center justify-between border-t border-slate-100">
                <Button variant="secondary" onClick={() => setStep(1)}>Back</Button>
                <Button disabled={!selectedStaffId} size="lg" onClick={() => setStep(3)}>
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
                <p className="text-xs text-slate-500 mt-0.5">Breaks, holidays, past times, and booked slots are disabled automatically.</p>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2.5">Select date</p>
                <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
                  {dateOptions.map((d) => {
                    const active = d === selectedDate;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          setSelectedDate(d);
                          setSelectedTime('');
                        }}
                        className={`rounded-xl border px-2 py-3 text-center transition-all ${
                          active
                            ? 'bg-[#0F172A] text-white border-[#0F172A] shadow-sm'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <span className="block text-[11px] opacity-75">{formatWeekdayShort(d)}</span>
                        <span className="block text-sm font-bold mt-0.5 tabular-nums">{formatDayMonth(d)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <p className="text-xs font-semibold text-slate-700">Open time slots · {TIMEZONE_OFFSET_LABEL}</p>
                  <p className="text-xs text-slate-400">
                    {slotResult.slots.filter((s) => s.available).length} available
                  </p>
                </div>

                {slotResult.closedReason ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-sm text-amber-800">
                    {slotResult.closedReason} Please choose another date.
                  </div>
                ) : slotResult.slots.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4">No slots configured for this day.</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {slotResult.slots.map((slot) => {
                      const active = selectedTime === slot.time && slot.available;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setSelectedTime(slot.time)}
                          className={`rounded-xl border px-3 py-2.5 text-xs font-semibold tabular-nums transition-all ${
                            !slot.available
                              ? 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed line-through'
                              : active
                                ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white shadow-sm'
                                : 'border-slate-200 bg-white text-slate-800 hover:border-[#1E3A8A] hover:bg-indigo-50/40'
                          }`}
                        >
                          <span>{formatTime12h(slot.time)}</span>
                          {!slot.available && slot.reason && (
                            <span className="block text-[10px] font-normal no-underline mt-0.5">{slot.reason}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-5 flex items-center justify-between border-t border-slate-100">
                <Button variant="secondary" onClick={() => setStep(2)}>Back</Button>
                <Button disabled={!selectedTime} size="lg" onClick={() => setStep(4)}>
                  Continue to details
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
              <Input
                label="Full name"
                required
                placeholder="Tehzeeb Fatima"
                error={errors.customerName?.message}
                {...register('customerName')}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Email address"
                  type="email"
                  required
                  placeholder="you@example.pk"
                  error={errors.customerEmail?.message}
                  {...register('customerEmail')}
                />
                <Input
                  label="Mobile number (+92)"
                  type="tel"
                  inputMode="tel"
                  required
                  placeholder="+92 300 1234567"
                  hint={PK_PHONE_HINT}
                  error={errors.customerPhone?.message}
                  {...register('customerPhone')}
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
                  Confirming issues a demo booking reference and live queue token stored in your browser.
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
                    {selectedService?.name} ({formatCurrency(selectedService?.price)})
                  </dd>
                </div>
                <div className="py-3.5 flex justify-between gap-4 text-sm">
                  <dt className="text-slate-500">Specialist</dt>
                  <dd className="font-medium text-slate-900 text-right">{selectedStaff?.name}</dd>
                </div>
                <div className="py-3.5 flex justify-between gap-4 text-sm">
                  <dt className="text-slate-500">Date & time</dt>
                  <dd className="font-semibold text-[#1E3A8A] tabular-nums text-right">
                    {formatDisplayDate(selectedDate)} · {formatTime12h(selectedTime)} PKT
                  </dd>
                </div>
                <div className="py-3.5 flex justify-between gap-4 text-sm">
                  <dt className="text-slate-500">Customer</dt>
                  <dd className="font-medium text-slate-900 text-right">{customerDetails?.customerName}</dd>
                </div>
                <div className="py-3.5 flex justify-between gap-4 text-sm">
                  <dt className="text-slate-500">Contact</dt>
                  <dd className="text-slate-700 text-right">{customerDetails?.customerEmail} · {customerDetails?.customerPhone}</dd>
                </div>
              </dl>

              <div className="pt-3 flex items-center justify-between">
                <Button variant="secondary" onClick={() => setStep(4)}>Back</Button>
                <Button variant="indigo" size="lg" onClick={handleConfirmBooking}>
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
                {formatCurrency(selectedService.price)}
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
                  <p className="text-xs text-slate-500 tabular-nums mt-0.5">{formatDuration(selectedService.duration)}</p>
                )}
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                <User className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Specialist</p>
                <p className="font-medium text-slate-900">{selectedStaff?.name || 'Choose specialist'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                <Calendar className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Date & time</p>
                <p className="font-medium text-slate-900 tabular-nums">
                  {selectedDate ? formatDisplayDate(selectedDate) : 'Choose date'}
                  {selectedTime ? ` at ${formatTime12h(selectedTime)} PKT` : ''}
                </p>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
            Wait-time estimates update live after check-in. You can cancel or reschedule from My Bookings anytime.
          </div>
        </aside>
      </div>
    </div>
  );
}
