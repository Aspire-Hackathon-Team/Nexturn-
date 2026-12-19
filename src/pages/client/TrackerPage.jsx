import { Link, useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle, ArrowRight, Bell, CheckCircle2, Clock, MapPin, MessageCircle, PauseCircle, Phone,
  Search, ShieldCheck, XCircle,
} from 'lucide-react';
import { useTracker, useTrackerPreferences } from '../../api/customer.ts';
import { toApiError } from '../../api/errors.ts';
import { QueryState } from '../../components/feedback/ApiFeedback';
import { CopyField } from '../../components/shared/CopyField';
import { SourceLabel } from '../../components/shared/SourceLabel';
import { VisitStatus } from '../../components/shared/VisitStatus';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { QUEUE_STATES } from '../../utils/constants';
import { formatDate, formatTime, formatWait, formatDateTime, getTelUrl, getWhatsAppUrl } from '../../utils/formatters';

const STAGES = ['BOOKED', 'WAITING', 'CALLED', 'SERVING', 'COMPLETE'];
const STAGE_LABELS = ['Booked', 'Waiting', 'Called', 'Serving', 'Complete'];
const AMBER = 'bg-amber-50 border-amber-200 text-amber-900';
const ROSE = 'bg-rose-50 border-rose-200 text-rose-900';

/** The private page behind the link and the QR code. No sign-in needed. */
export function TrackerPage() {
  const { secret } = useParams();
  const navigate = useNavigate();
  const query = useTracker(secret);

  if (query.error && toApiError(query.error).status === 404) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-14">
        <div className="rounded-2xl bg-white border border-slate-200">
          <EmptyState
            icon={Search}
            title="This tracking link is not valid"
            description="Please open the link from your booking again, or look up your token."
            action={<Button onClick={() => navigate('/queue')}>Look up a token</Button>}
          />
        </div>
      </div>
    );
  }
  return <QueryState query={query}>{(data) => <Tracker data={data} secret={secret} offline={query.isError} />}</QueryState>;
}

function bannerFor(data) {
  const { status, queue_state, location, visit } = data;
  switch (status) {
    case 'PENDING':
      return { tone: AMBER, icon: Clock, title: 'Waiting for confirmation', text: `${location.name} has not confirmed this booking yet.` };
    case 'CALLED':
      return { tone: 'bg-indigo-50 border-indigo-200 text-[#172554]', icon: Bell, title: 'It is your turn', text: `Please go to the reception of ${location.name} now.` };
    case 'IN_SERVICE':
      return { tone: 'bg-[#0F172A] border-[#0F172A] text-white', icon: CheckCircle2, title: 'You are being served', text: visit ? `With ${visit.professional}.` : '' };
    case 'COMPLETED':
      return { tone: 'bg-emerald-50 border-emerald-200 text-emerald-900', icon: CheckCircle2, title: 'Visit completed', text: 'Thank you for visiting.' };
    case 'SKIPPED':
      return { tone: AMBER, icon: AlertTriangle, title: 'You missed your call', text: 'Please go to reception. They can put you back in the queue.' };
    case 'CANCELLED':
      return { tone: ROSE, icon: XCircle, title: 'Booking cancelled', text: 'This token is no longer active.' };
    case 'REJECTED':
      return { tone: ROSE, icon: XCircle, title: 'Booking not accepted', text: 'The business could not accept this booking.' };
    case 'NO_SHOW':
      return { tone: ROSE, icon: XCircle, title: 'Marked as not arrived', text: 'This token is no longer active.' };
    default:
  }
  if (queue_state === 'PAUSED') {
    return { tone: AMBER, icon: PauseCircle, title: 'Queue paused', text: 'No one is being called right now. Please stay nearby.' };
  }
  if (data.delay_minutes > 0) {
    return { tone: AMBER, icon: AlertTriangle, title: `Running about ${data.delay_minutes} minutes late`, text: data.delay_message };
  }
  return null;
}

function Tracker({ data, secret, offline }) {
  const { visit, location, snapshot, preferences } = data;
  const banner = bannerFor(data);
  const stage = STAGES.indexOf(data.stage);
  const active = !['COMPLETE', 'ENDED'].includes(data.stage);
  const link = `${window.location.origin}/track/${secret}`;
  const whatsApp = getWhatsAppUrl(location.phone, `Hello ${location.name}, I am tracking token ${data.token}.`);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Live queue tracker</h1>
        <p className="text-xs text-slate-500 mt-1 tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
            <ShieldCheck className="h-3.5 w-3.5" />
            No account required
          </span>
          <span>·</span>
          <span className={offline ? 'text-rose-600 font-medium' : ''}>
            {offline ? 'Connection lost. Last update' : 'Updated'} {formatTime(data.updated_at, location.timezone)}
          </span>
        </p>
      </div>

      {banner && (
        <div role="status" className={`rounded-2xl border px-5 py-4 mb-6 flex items-start gap-3 animate-fade-in ${banner.tone}`}>
          <banner.icon className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold">{banner.title}</p>
            {banner.text && <p className="text-xs opacity-90 mt-0.5">{banner.text}</p>}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-3xl bg-white border border-slate-200/90 overflow-hidden shadow-[0_12px_32px_-20px_rgba(15,23,42,0.18)]">
            <div className="relative bg-[#0A1120] bg-navy-grid text-white p-7 sm:p-9 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
              <div>
                <div className="flex flex-wrap items-center gap-3 mb-1.5">
                  <p className="text-xs font-medium text-slate-300">Your token number</p>
                  {visit && <SourceLabel source={visit.source} full className={visit.source === 'WALK_IN' ? '!text-amber-300' : '!text-indigo-200'} />}
                </div>
                <p className="font-mono text-5xl sm:text-6xl font-bold tracking-tight tabular-nums">{data.token}</p>
                {visit && <p className="mt-2.5 text-sm text-slate-300">{visit.customer_name} · {visit.service}</p>}
              </div>
              <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-white/10 pt-4 sm:pt-0 sm:pl-7">
                <p className="text-xs text-slate-300 mb-1">Currently serving</p>
                <p className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums">{data.serving_token ?? '—'}</p>
                <p className="text-xs text-slate-400 mt-1.5">
                  Queue: <span className="text-slate-200 font-medium">{QUEUE_STATES[data.queue_state].label}</span>
                </p>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-7">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 pb-6 border-b border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">Current status</p>
                  <div className="mt-2"><VisitStatus status={data.status} className="text-sm font-semibold" /></div>
                </div>
                <div>
                  <p className="text-xs text-slate-500">People ahead</p>
                  <p className="mt-1 text-3xl font-bold text-slate-900 tabular-nums">{active ? (data.people_ahead ?? '—') : '—'}</p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-xs text-slate-500">Estimated wait*</p>
                  <p className="mt-1 text-3xl font-bold text-[#1E3A8A] tabular-nums">
                    {data.status === 'IN_SERVICE' || data.status === 'CALLED' ? 'Now' : active ? formatWait(data.wait) : '—'}
                  </p>
                </div>
              </div>

              {data.stage !== 'ENDED' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-5 gap-2">
                    {STAGE_LABELS.map((label, index) => (
                      <span key={label} className={`text-center text-[11px] font-semibold ${index <= stage ? 'text-[#0F172A]' : 'text-slate-400'}`}>{label}</span>
                    ))}
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden" role="progressbar" aria-label="Progress" aria-valuenow={data.progress} aria-valuemin={0} aria-valuemax={100}>
                    <div
                      className={`h-full rounded-full transition-all duration-500 ease-out ${data.stage === 'COMPLETE' ? 'bg-emerald-600' : 'bg-gradient-to-r from-[#0F172A] to-[#1E3A8A]'}`}
                      style={{ width: `${data.progress}%` }}
                    />
                  </div>
                </div>
              )}
              <p className="text-xs text-slate-500 leading-relaxed">
                *An estimate based on the current pace, not a promise. {data.status === 'CONFIRMED' && 'Please check in at reception when you arrive. '}
                {active && 'This page updates by itself.'}
              </p>
            </div>
          </div>

          {snapshot.length > 0 && (
            <div className="rounded-2xl bg-white border border-slate-200/90 p-6">
              <h2 className="text-base font-semibold text-slate-900 mb-4">Your line now</h2>
              <ol className="divide-y divide-slate-100">
                {snapshot.map((item) => (
                  <li key={item.position} className={`py-3.5 px-2 -mx-2 rounded-xl flex items-center justify-between text-sm ${item.is_you ? 'bg-indigo-50/55' : ''}`}>
                    <span className="flex items-center gap-4">
                      <span className="font-mono font-semibold text-slate-800 w-8 tabular-nums">{item.position}</span>
                      <span className={item.is_you ? 'font-semibold text-[#1E3A8A]' : 'text-slate-600'}>
                        {item.is_you ? 'You' : 'Guest'}{item.is_priority && ' · Priority'}
                      </span>
                    </span>
                    <VisitStatus status={item.status} />
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200/90 p-6 space-y-3 text-sm text-slate-600">
            <h2 className="text-base font-semibold text-slate-900">{location.name}</h2>
            <p className="flex items-start gap-2.5"><MapPin className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />{location.address}, {location.city}</p>
            <p className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 text-slate-400 shrink-0" />
              <a href={getTelUrl(location.phone)} className="hover:text-[#1E3A8A] tabular-nums">{location.phone}</a>
            </p>
            <p className="flex items-center gap-2.5 tabular-nums">
              <Clock className="h-4 w-4 text-slate-400 shrink-0" />
              {visit?.starts_at ? formatDateTime(visit.starts_at, location.timezone) : formatDate(data.date)}
            </p>
            {visit && <p>With {visit.professional} · Ref <span className="font-mono text-xs">{visit.reference}</span></p>}
            {whatsApp && (
              <a href={whatsApp} target="_blank" rel="noopener noreferrer" className="w-full inline-flex items-center justify-center gap-2 h-9 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors">
                <MessageCircle className="h-3.5 w-3.5" />
                Chat on WhatsApp
              </a>
            )}
            <Link to={`/businesses/${location.slug}`} className="inline-flex items-center gap-1 pt-2 text-sm font-semibold text-[#1E3A8A] hover:underline">
              Business details <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {active && (
            <div className="rounded-2xl bg-white border border-slate-200/90 p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Your pass</h2>
                <p className="text-xs text-slate-500 mt-0.5">Show it at reception to check in. Anyone with this link can see your booking, so keep it private.</p>
              </div>
              <div className="flex justify-center rounded-xl border border-slate-200 p-4">
                <QRCodeSVG value={link} size={128} level="M" fgColor="#0A1120" bgColor="#FFFFFF" />
              </div>
              <CopyField value={link} label="Tracking link" />
            </div>
          )}

          {active && preferences && <Preferences secret={secret} preferences={preferences} />}
        </aside>
      </div>
    </div>
  );
}

const CHANNELS = [
  ['email', 'notify_email', 'Email'],
  ['sms', 'notify_sms', 'SMS'],
  ['whatsapp', 'notify_whatsapp', 'WhatsApp'],
];

function Preferences({ secret, preferences }) {
  const save = useTrackerPreferences(secret);
  return (
    <div className="rounded-2xl bg-white border border-slate-200/90 p-6">
      <h2 className="text-base font-semibold text-slate-900 mb-2">Alerts for this visit</h2>
      <div className="divide-y divide-slate-100 text-sm">
        {CHANNELS.map(([channel, field, label]) => (
          <label key={field} className="py-3 flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-slate-800">
              {label}
              {preferences.simulated_channels.includes(channel) && (
                <span className="block text-[11px] text-amber-700">Demo only: no real message is sent yet</span>
              )}
            </span>
            <input
              type="checkbox"
              checked={save.isPending && field in save.variables ? save.variables[field] : preferences[field]}
              disabled={save.isPending}
              onChange={(event) => save.mutate({ [field]: event.target.checked })}
              className="h-4 w-4 accent-[#1E3A8A]"
            />
          </label>
        ))}
      </div>
    </div>
  );
}
