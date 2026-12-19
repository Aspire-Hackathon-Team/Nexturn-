import { QRCodeSVG } from 'qrcode.react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Calendar, CheckCircle2, Hourglass } from 'lucide-react';
import { useMyAppointment } from '../../api/customer.ts';
import { QueryState } from '../../components/feedback/ApiFeedback';
import { CopyField } from '../../components/shared/CopyField';
import { SourceLabel } from '../../components/shared/SourceLabel';
import { VisitStatus } from '../../components/shared/VisitStatus';
import { Button } from '../../components/ui/Button';
import { formatMoney, formatVisitTime, trackingPath } from '../../utils/formatters';

export function BookingConfirmationPage() {
  const { reference } = useParams();
  return <QueryState query={useMyAppointment(reference)}>{(visit) => <Confirmation visit={visit} />}</QueryState>;
}

function Confirmation({ visit }) {
  const navigate = useNavigate();
  const pending = visit.status === 'PENDING';
  const Icon = pending ? Hourglass : CheckCircle2;
  const { business } = visit;
  const rows = [
    ['Business', business.name],
    ['Service', `${visit.service.name} (${formatMoney(visit.price, business.currency)})`],
    ['Specialist', visit.professional.display_name],
    ['When', formatVisitTime(visit, business.timezone)],
  ];

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      <div className="rounded-3xl bg-white border border-slate-200/90 overflow-hidden shadow-[0_18px_48px_-24px_rgba(15,23,42,0.22)]">
        <div className="bg-[#0A1120] bg-navy-grid text-white px-7 sm:px-10 py-9 text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-white/10 ring-1 ring-white/20 text-emerald-300 flex items-center justify-center mb-4">
            <Icon className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="flex justify-center mb-2">
            <SourceLabel source={visit.source} full className="!text-indigo-200" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {pending ? 'Request sent' : 'Appointment booked'}
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            {pending
              ? `${business.name} will confirm your booking. We will send you a message.`
              : 'Your place is reserved. Please check in at reception when you arrive.'}
          </p>
          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
            <div className="rounded-2xl bg-white/10 border border-white/15 p-5">
              <p className="text-xs text-slate-300">Queue token</p>
              <p className="mt-1 font-mono text-3xl font-bold tracking-tight tabular-nums">{visit.token}</p>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 p-5">
              <p className="text-xs text-slate-300">Booking reference</p>
              <p className="mt-1 font-mono text-xl font-bold tracking-tight tabular-nums break-all">{visit.reference}</p>
            </div>
          </div>
        </div>

        <div className="p-7 sm:p-10 space-y-6">
          <dl className="divide-y divide-slate-100 text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="py-3.5 flex justify-between gap-4">
                <dt className="text-slate-500">{label}</dt>
                <dd className="font-medium text-slate-900 text-right tabular-nums">{value}</dd>
              </div>
            ))}
            <div className="py-3.5 flex justify-between gap-4">
              <dt className="text-slate-500">Status</dt>
              <dd><VisitStatus status={visit.status} /></dd>
            </div>
          </dl>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 flex flex-col sm:flex-row items-center gap-5">
            <div className="rounded-xl border border-slate-200 bg-white p-2.5 shrink-0">
              <QRCodeSVG value={visit.tracking_url} size={112} level="M" fgColor="#0A1120" bgColor="#FFFFFF" />
            </div>
            <div className="space-y-2.5 min-w-0 flex-1 text-center sm:text-left">
              <p className="text-sm font-semibold text-slate-900">Your live queue pass</p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Show this QR code at reception to check in. The link follows your turn from any phone without signing in.
              </p>
              <CopyField value={visit.tracking_url} label="Tracking link" />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <Button size="lg" variant="indigo" onClick={() => navigate(trackingPath(visit.tracking_url))}>
              Track live queue
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button variant="secondary" size="lg" onClick={() => navigate('/my-bookings')}>
              <Calendar className="h-4 w-4" />
              View My Bookings
            </Button>
          </div>
          <p className="text-center text-xs text-slate-500">
            Waiting times are estimates.{' '}
            <Link to="/businesses" className="text-[#1E3A8A] font-medium hover:underline">Book another visit</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
