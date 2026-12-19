import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Clock,
  MapPin,
  Phone,
  Bell,
  RefreshCw,
  AlertTriangle,
  PauseCircle,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Search,
  Copy,
  Check,
  ShieldCheck,
  MessageSquare,
  MessageCircle,
} from 'lucide-react';
import { useNexTurn } from '../../context/NexTurnContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { StatusText } from '../../components/ui/StatusText';
import { EmptyState } from '../../components/ui/EmptyState';
import { SourceLabel } from '../../components/shared/SourceLabel';
import { QUEUE_STATUSES, QUEUE_RUN_STATES } from '../../utils/constants';
import { formatTimestampTime, formatWaitRange, getWhatsAppUrl, getTelUrl } from '../../utils/formatters';

export function LiveQueuePage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { state, trackToken, stepDemoSimulation, sendDemoChannelNotification, lastSyncedAt } = useNexTurn();
  const { addToast } = useToast();

  const [lookupInput, setLookupInput] = useState(token || '');
  const [inAppEnabled, setInAppEnabled] = useState(true);
  const [smsFuture, setSmsFuture] = useState(false);
  const [whatsappFuture, setWhatsappFuture] = useState(false);
  const [pushFuture, setPushFuture] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [alertPhone, setAlertPhone] = useState('');

  const details = trackToken(token);
  const trackingUrl = `${window.location.origin}/queue/${encodeURIComponent(details?.entry?.token || token || '')}`;

  const handleCopyTrackingLink = async () => {
    try {
      await navigator.clipboard.writeText(trackingUrl);
      setCopiedLink(true);
      addToast({ title: 'Tracking link copied', description: 'Share or bookmark this link — no account required.', tone: 'success' });
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      addToast({ title: 'Copy failed', description: 'Select the URL manually to copy.', tone: 'warning' });
    }
  };

  const handleLookup = (e) => {
    e.preventDefault();
    const cleaned = lookupInput.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/queue/${encodeURIComponent(cleaned)}`);
  };

  if (!details) {
    const sampleTokens = state.queueEntries
      .filter((q) => q.status === 'waiting' || q.status === 'in_service' || q.status === 'called')
      .slice(0, 5);
    return (
      <div className="max-w-2xl mx-auto px-4 py-14">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm">
          <EmptyState
            icon={Search}
            title={`Token “${token}” not found`}
            description="Check your booking confirmation reference or choose an active sample token below to view the live tracker."
          />
          <form onSubmit={handleLookup} className="mt-2 flex gap-2 max-w-sm mx-auto">
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder="Enter token (e.g. S-103)"
              className="flex-1 h-10 rounded-xl border border-slate-200 px-3.5 text-sm font-mono uppercase focus:border-[#1E3A8A] outline-none"
            />
            <Button type="submit">Track</Button>
          </form>
          {sampleTokens.length > 0 && (
            <div className="mt-6 pt-5 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-500 mb-3">Active demo tokens</p>
              <div className="flex flex-wrap justify-center gap-2">
                {sampleTokens.map((t) => (
                  <Link
                    key={t.id}
                    to={`/queue/${encodeURIComponent(t.token)}`}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:border-[#1E3A8A] hover:bg-indigo-50/40 text-xs font-mono font-semibold text-slate-800 transition-colors"
                  >
                    {t.token}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const { entry, business, service, staffMember, summary, peopleAhead, waitRange, progressPct } = details;
  const entryMeta = QUEUE_STATUSES[entry.status] || QUEUE_STATUSES.waiting;
  const runStatus = summary.queueState.status;
  const runMeta = QUEUE_RUN_STATES[runStatus] || QUEUE_RUN_STATES.idle;

  const isTerminal = ['completed', 'cancelled', 'no_show'].includes(entry.status);
  const isPaused = runStatus === 'paused' && !isTerminal;
  const isDelayed = runStatus === 'delayed' && !isTerminal;

  const stageIndex =
    entry.status === 'completed'
      ? 4
      : entry.status === 'in_service'
        ? 3
        : entry.status === 'called'
          ? 2
          : entry.status === 'waiting'
            ? 1
            : 0;

  const stages = ['Checked In', 'Waiting', 'Called', 'Serving', 'Complete'];

  const stateBanner = () => {
    if (entry.status === 'called') {
      return {
        tone: 'bg-indigo-50 border-indigo-200 text-[#172554]',
        icon: Bell,
        title: 'Your token has been called',
        desc: `Please proceed to the front desk at ${business?.name || 'the location'} now.`,
      };
    }
    if (entry.status === 'in_service') {
      return {
        tone: 'bg-[#0F172A] border-[#0F172A] text-white',
        icon: CheckCircle2,
        title: 'You are currently being served',
        desc: staffMember ? `With ${staffMember.name}.` : 'Service is underway.',
      };
    }
    if (entry.status === 'completed') {
      return {
        tone: 'bg-emerald-50 border-emerald-200 text-emerald-900',
        icon: CheckCircle2,
        title: 'Visit completed',
        desc: 'Thank you for visiting. Your queue session has concluded.',
      };
    }
    if (entry.status === 'cancelled') {
      return {
        tone: 'bg-rose-50 border-rose-200 text-rose-900',
        icon: XCircle,
        title: 'Booking cancelled',
        desc: 'This token is no longer active in the queue.',
      };
    }
    if (entry.status === 'skipped') {
      return {
        tone: 'bg-amber-50 border-amber-200 text-amber-900',
        icon: AlertTriangle,
        title: 'Your token was temporarily skipped',
        desc: 'Please check in at the front desk to be recalled into the active queue.',
      };
    }
    if (isPaused) {
      return {
        tone: 'bg-amber-50 border-amber-200 text-amber-900',
        icon: PauseCircle,
        title: 'Queue temporarily paused',
        desc: 'The desk has paused calling new tokens briefly. Estimates will refresh when resumed.',
      };
    }
    if (isDelayed) {
      return {
        tone: 'bg-amber-50 border-amber-200 text-amber-900',
        icon: AlertTriangle,
        title: 'Queue experiencing a short delay',
        desc: summary.queueState.delayMessage || 'Service is running a few minutes behind schedule.',
      };
    }
    return null;
  };

  const banner = stateBanner();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Top Switcher Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Live queue tracker
          </h1>
          <p className="text-xs text-slate-500 mt-1 tabular-nums flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
              <ShieldCheck className="h-3.5 w-3.5" />
              No account required
            </span>
            <span>·</span>
            <span>Last synced {formatTimestampTime(lastSyncedAt, true)} · Shared demo state</span>
          </p>
        </div>
        <form onSubmit={handleLookup} className="flex items-center gap-2">
          <input
            type="text"
            value={lookupInput}
            onChange={(e) => setLookupInput(e.target.value)}
            placeholder="Lookup token"
            aria-label="Lookup another queue token"
            className="h-9 w-36 rounded-xl border border-slate-200 bg-white px-3 text-xs font-mono uppercase shadow-2xs focus:border-[#1E3A8A] outline-none"
          />
          <Button type="submit" variant="secondary" size="sm">Switch</Button>
        </form>
      </div>

      {/* Status Alert Banner */}
      {banner && (
        <div className={`rounded-2xl border px-5 py-4 mb-6 flex items-start gap-3 animate-fade-in ${banner.tone}`}>
          <banner.icon className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold">{banner.title}</p>
            <p className="text-xs opacity-90 mt-0.5">{banner.desc}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Tracker Card */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-3xl bg-white border border-slate-200/90 overflow-hidden shadow-[0_12px_32px_-20px_rgba(15,23,42,0.18)]">
            <div className="relative bg-[#0A1120] bg-navy-grid text-white p-7 sm:p-9 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
              <div>
                <div className="flex flex-wrap items-center gap-3 mb-1.5">
                  <p className="text-xs font-medium text-slate-300 tracking-[0.02em]">Your token number</p>
                  <SourceLabel
                    source={entry.source || 'online'}
                    full
                    className={entry.source === 'walk_in' ? '!text-amber-300' : '!text-indigo-200'}
                  />
                </div>
                <p className="font-mono text-5xl sm:text-6xl font-bold tracking-tight tabular-nums">
                  {entry.token}
                </p>
                <p className="mt-2.5 text-sm text-slate-300">
                  {entry.customerName}
                  {service ? ` · ${service.name}` : ''}
                </p>
              </div>
              <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-white/10 pt-4 sm:pt-0 sm:pl-7">
                <p className="text-xs text-slate-300 mb-1">Currently serving</p>
                <p className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-white">
                  {summary.activeCurrent?.token || '—'}
                </p>
                <p className="text-xs text-slate-400 mt-1.5">
                  Queue: <span className="text-slate-200 font-medium">{runMeta.label}</span>
                </p>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-7">
              {/* KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 pb-6 border-b border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">Current status</p>
                  <div className="mt-2">
                    <StatusText status={entry.status} label={entryMeta.label} tone={entryMeta.tone} className="text-sm font-semibold" />
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-500">People ahead</p>
                  <p className="mt-1 text-3xl font-bold text-slate-900 tabular-nums">
                    {isTerminal ? 0 : peopleAhead}
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-xs text-slate-500">Estimated wait range*</p>
                  <p className="mt-1 text-3xl font-bold text-[#1E3A8A] tabular-nums">
                    {isTerminal
                      ? 'Done'
                      : isPaused
                        ? 'Paused'
                        : entry.status === 'in_service'
                          ? 'Now'
                          : formatWaitRange(waitRange.min, waitRange.max)}
                  </p>
                </div>
              </div>

              {/* Stage Rail & Progress Track */}
              <div className="space-y-4">
                <div className="hidden sm:grid grid-cols-5 gap-2">
                  {stages.map((label, idx) => {
                    const reached = !['cancelled', 'no_show', 'skipped'].includes(entry.status) && idx <= stageIndex;
                    return (
                      <div key={label} className="text-center">
                        <span className={`text-[11px] font-semibold ${reached ? 'text-[#0F172A]' : 'text-slate-400'}`}>
                          {label}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ease-out ${
                      entry.status === 'cancelled'
                        ? 'bg-rose-400'
                        : entry.status === 'completed'
                          ? 'bg-emerald-600'
                          : isPaused
                            ? 'bg-amber-500'
                            : 'bg-gradient-to-r from-[#0F172A] to-[#1E3A8A]'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Progress</span>
                  <span className="tabular-nums font-semibold text-slate-700">{progressPct}%</span>
                </div>
              </div>

              <div className="pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <p className="text-xs text-slate-500 leading-relaxed max-w-md">
                  *Wait times are live estimates based on current service pace and active staff — never exact guarantees.
                </p>
                {business && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      stepDemoSimulation(business.id);
                      addToast({
                        title: 'Demo queue stepped forward',
                        description: 'Updates reflect across Admin and Customer views.',
                        tone: 'info',
                      });
                    }}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Simulate next update
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Upcoming Lineup */}
          <div className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <h2 className="text-base font-semibold text-slate-900 mb-4">Active queue snapshot</h2>
            <div className="divide-y divide-slate-100">
              {summary.activeCurrent && (
                <div className="py-3.5 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-4">
                    <span className="font-mono font-bold text-[#1E3A8A] w-16 tabular-nums">
                      {summary.activeCurrent.token}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {summary.activeCurrent.token === entry.token ? 'You' : 'Guest'}
                    </span>
                  </div>
                  <StatusText
                    status={summary.activeCurrent.status}
                    label={summary.activeCurrent.status === 'called' ? 'Called' : 'Serving now'}
                    tone="indigo"
                  />
                </div>
              )}
              {summary.waiting.slice(0, 5).map((item, idx) => {
                const isYou = item.token === entry.token;
                return (
                  <div
                    key={item.id}
                    className={`py-3.5 px-2 -mx-2 rounded-xl flex items-center justify-between text-sm transition-colors ${
                      isYou ? 'bg-indigo-50/55' : ''
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span className="font-mono font-semibold text-slate-800 w-16 tabular-nums">
                        {item.token}
                      </span>
                      <span className={isYou ? 'font-semibold text-[#1E3A8A]' : 'text-slate-600'}>
                        {isYou ? 'You (your position)' : `Waiting #${idx + 1}`}
                        {item.priority && ' · Priority'}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-slate-500 tabular-nums">
                      {idx === 0 ? 'Up next' : `${idx} ahead`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Location & Notification Preferences */}
        <aside className="lg:col-span-4 space-y-6">
          {business && (
            <div className="rounded-2xl bg-white border border-slate-200/90 p-6 space-y-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <h2 className="text-base font-semibold text-slate-900">{business.name}</h2>
              <p className="text-xs text-slate-500">{business.subcategory}</p>
              <div className="space-y-2.5 pt-2 text-sm text-slate-600">
                <p className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                  <span>{business.address}</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                  <a href={getTelUrl(business.phone)} className="hover:text-[#1E3A8A] tabular-nums transition-colors">
                    {business.phone}
                  </a>
                </p>
                {staffMember && (
                  <p className="flex items-center gap-2.5">
                    <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                    <span>Assigned: {staffMember.name}</span>
                  </p>
                )}
              </div>
              {getWhatsAppUrl(business.phone, `Hello ${business.name}, I am tracking token ${entry.token}.`) && (
                <a
                  href={getWhatsAppUrl(business.phone, `Hello ${business.name}, I am tracking token ${entry.token}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 h-9 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Chat on WhatsApp
                </a>
              )}
              <div className="pt-3.5 border-t border-slate-100">
                <Link
                  to={`/businesses/${business.id}`}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[#1E3A8A] hover:underline underline-offset-4"
                >
                  Business details
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}

          {/* QR Code & No-Account Link Card */}
          <div className="rounded-2xl bg-white border border-slate-200/90 p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Share or save pass</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Walk-in and online guests can reopen this tracker anytime with zero account needed.
              </p>
            </div>
            <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="rounded-lg bg-white p-2 border border-slate-200/80">
                <QRCodeSVG
                  value={trackingUrl}
                  size={128}
                  level="M"
                  includeMargin={false}
                  fgColor="#0A1120"
                  bgColor="#FFFFFF"
                />
              </div>
              <p className="mt-2 text-[11px] font-medium text-slate-500 font-mono">{entry.token}</p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <span className="text-[11px] font-mono text-slate-700 truncate flex-1 select-all">
                {trackingUrl}
              </span>
              <button
                type="button"
                onClick={handleCopyTrackingLink}
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedLink ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/90 p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Alert preferences</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                SMS and WhatsApp alerts run in <strong className="font-semibold text-slate-700">Demo mode</strong> until backend providers are connected.
              </p>
            </div>

            <div>
              <label htmlFor="queue-alert-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                Mobile number for demo alerts
              </label>
              <input
                id="queue-alert-phone"
                type="tel"
                inputMode="tel"
                value={alertPhone || entry.customerPhone || ''}
                onChange={(e) => setAlertPhone(e.target.value)}
                placeholder="+92 300 1234567"
                className="w-full h-9 rounded-xl border border-slate-200 px-3 text-xs tabular-nums focus:border-[#1E3A8A] outline-none"
              />
            </div>

            <div className="divide-y divide-slate-100 text-sm">
              <label className="py-3 flex items-center justify-between gap-3 cursor-pointer">
                <span className="font-medium text-slate-800">In-app updates</span>
                <input
                  type="checkbox"
                  checked={inAppEnabled}
                  onChange={(e) => {
                    setInAppEnabled(e.target.checked);
                    addToast({ title: e.target.checked ? 'In-app alerts enabled' : 'In-app alerts paused', tone: 'info' });
                  }}
                  className="h-4 w-4 accent-[#1E3A8A]"
                />
              </label>

              <label className="py-3 flex items-center justify-between gap-3 text-slate-700 cursor-pointer">
                <span className="flex items-start gap-2">
                  <MessageSquare className="h-4 w-4 text-indigo-700 mt-0.5 shrink-0" />
                  <span>
                    SMS alerts <span className="text-xs text-amber-700">(Demo)</span>
                    <span className="block text-[11px] text-slate-400">Simulated delivery logged in Admin</span>
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={smsFuture}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setSmsFuture(checked);
                    if (checked && business) {
                      sendDemoChannelNotification({
                        businessId: business.id,
                        token: entry.token,
                        channel: 'sms',
                        phone: alertPhone || entry.customerPhone || '',
                        source: entry.source || 'online',
                      });
                    }
                    addToast({
                      title: checked ? 'SMS (Demo) alert enabled' : 'SMS (Demo) alert paused',
                      description: 'Connect an SMS backend for live delivery.',
                      tone: checked ? 'success' : 'info',
                    });
                  }}
                  className="h-4 w-4 accent-[#1E3A8A]"
                />
              </label>

              <label className="py-3 flex items-center justify-between gap-3 text-slate-700 cursor-pointer">
                <span className="flex items-start gap-2">
                  <MessageCircle className="h-4 w-4 text-emerald-700 mt-0.5 shrink-0" />
                  <span>
                    WhatsApp alerts <span className="text-xs text-amber-700">(Demo)</span>
                    <span className="block text-[11px] text-slate-400">Simulated delivery logged in Admin</span>
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={whatsappFuture}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setWhatsappFuture(checked);
                    if (checked && business) {
                      sendDemoChannelNotification({
                        businessId: business.id,
                        token: entry.token,
                        channel: 'whatsapp',
                        phone: alertPhone || entry.customerPhone || '',
                        source: entry.source || 'online',
                      });
                    }
                    addToast({
                      title: checked ? 'WhatsApp (Demo) alert enabled' : 'WhatsApp (Demo) alert paused',
                      description: 'Connect WhatsApp Business API for live delivery.',
                      tone: checked ? 'success' : 'info',
                    });
                  }}
                  className="h-4 w-4 accent-[#1E3A8A]"
                />
              </label>

              <label className="py-3 flex items-center justify-between gap-3 text-slate-600 cursor-pointer">
                <span>
                  Browser push
                  <span className="block text-[11px] text-slate-400">Future backend integration</span>
                </span>
                <input
                  type="checkbox"
                  checked={pushFuture}
                  onChange={(e) => {
                    setPushFuture(e.target.checked);
                    addToast({ title: 'Saved preference (requires push backend)', tone: 'info' });
                  }}
                  className="h-4 w-4 accent-[#1E3A8A]"
                />
              </label>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
