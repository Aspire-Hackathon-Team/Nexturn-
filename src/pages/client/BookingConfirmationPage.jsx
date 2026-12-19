import { useState } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, ArrowRight, Calendar, Copy, Check } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { SourceLabel } from '../../components/shared/SourceLabel';
import { useToast } from '../../context/ToastContext';
import { formatDisplayDate, formatTime12h } from '../../utils/formatters';

export function BookingConfirmationPage() {
  const { state: navState } = useLocation();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [copied, setCopied] = useState(false);

  const appointment = navState?.appointment;

  if (!appointment) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="rounded-2xl bg-white border border-slate-200 p-8 shadow-sm">
          <h1 className="text-xl font-semibold text-slate-900">No recent booking found</h1>
          <p className="mt-2 text-sm text-slate-600">
            Visit My Bookings to view all scheduled visits or start a new booking.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button variant="secondary" onClick={() => navigate('/my-bookings')}>My Bookings</Button>
            <Button onClick={() => navigate('/businesses')}>Explore Businesses</Button>
          </div>
        </div>
      </div>
    );
  }

  const trackingPath = `/queue/${encodeURIComponent(appointment.token)}`;
  const trackingUrl = `${window.location.origin}${trackingPath}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(trackingUrl);
      setCopied(true);
      addToast({ title: 'Tracking link copied', description: 'Open it anytime without signing in.', tone: 'success' });
      setTimeout(() => setCopied(false), 2200);
    } catch {
      addToast({ title: 'Copy failed', description: 'Please copy the link manually.', tone: 'warning' });
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      <div className="rounded-3xl bg-white border border-slate-200/90 overflow-hidden shadow-[0_18px_48px_-24px_rgba(15,23,42,0.22)]">
        <div className="bg-[#0A1120] bg-navy-grid text-white px-7 sm:px-10 py-9 text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-white/10 ring-1 ring-white/20 text-emerald-300 flex items-center justify-center mb-4">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="flex justify-center mb-2">
            <SourceLabel source={appointment.source || 'online'} full className="!text-indigo-200" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Appointment confirmed</h1>
          <p className="mt-2 text-sm text-slate-300">
            Your reservation is saved and synced with the unified live queue board.
          </p>

          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
            <div className="rounded-2xl bg-white/10 border border-white/15 p-5">
              <p className="text-xs text-slate-300">Queue token</p>
              <p className="mt-1 font-mono text-3xl font-bold tracking-tight tabular-nums text-white">
                {appointment.token}
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 p-5">
              <p className="text-xs text-slate-300">Booking reference</p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-tight tabular-nums text-white">
                {appointment.ref}
              </p>
            </div>
          </div>
        </div>

        <div className="p-7 sm:p-10 space-y-6">
          <dl className="divide-y divide-slate-100 text-sm">
            <div className="py-3.5 flex justify-between gap-4">
              <dt className="text-slate-500">Business</dt>
              <dd className="font-semibold text-slate-900 text-right">{navState?.businessName}</dd>
            </div>
            <div className="py-3.5 flex justify-between gap-4">
              <dt className="text-slate-500">Service</dt>
              <dd className="font-medium text-slate-900 text-right">{navState?.serviceName}</dd>
            </div>
            <div className="py-3.5 flex justify-between gap-4">
              <dt className="text-slate-500">Specialist</dt>
              <dd className="font-medium text-slate-900 text-right">{navState?.staffName}</dd>
            </div>
            <div className="py-3.5 flex justify-between gap-4">
              <dt className="text-slate-500">When</dt>
              <dd className="font-semibold text-[#1E3A8A] tabular-nums text-right">
                {formatDisplayDate(appointment.date)} · {formatTime12h(appointment.time)} PKT
              </dd>
            </div>
            <div className="py-3.5 flex justify-between gap-4">
              <dt className="text-slate-500">Status</dt>
              <dd className="font-medium text-emerald-700 capitalize">{appointment.status.replace('_', ' ')}</dd>
            </div>
          </dl>

          {/* QR Code + Shareable No-Login Tracking Link */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 flex flex-col sm:flex-row items-center gap-5">
            <div className="rounded-xl border border-slate-200 bg-white p-2.5 shrink-0">
              <QRCodeSVG
                value={trackingUrl}
                size={112}
                level="M"
                includeMargin={false}
                fgColor="#0A1120"
                bgColor="#FFFFFF"
              />
            </div>
            <div className="space-y-2.5 min-w-0 flex-1 text-center sm:text-left">
              <p className="text-sm font-semibold text-slate-900">Your live queue tracking pass</p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Scan the QR code or save this link to track your turn from any phone — no login required.
              </p>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                <span className="text-xs font-mono text-slate-700 truncate flex-1 select-all">
                  {trackingUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <Button size="lg" variant="indigo" onClick={() => navigate(trackingPath)}>
              Track live queue
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button variant="secondary" size="lg" onClick={() => navigate('/my-bookings')}>
              <Calendar className="h-4 w-4" />
              View My Bookings
            </Button>
          </div>

          <p className="text-center text-xs text-slate-500">
            Wait times displayed in the tracker are live estimates.{' '}
            <Link to="/businesses" className="text-[#1E3A8A] font-medium hover:underline">Book another visit</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
