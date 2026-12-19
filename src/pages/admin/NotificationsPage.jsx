import { useState, useMemo, useEffect } from 'react';
import { CheckCheck, MessageCircle, MessageSquare, Bell, Save } from 'lucide-react';
import { useNexTurn } from '../../context/NexTurnContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/Input';
import { EmptyState } from '../../components/ui/EmptyState';
import { SourceLabel } from '../../components/shared/SourceLabel';
import { NOTIFICATION_TYPES } from '../../utils/constants';
import { formatRelativeMinutes } from '../../utils/formatters';

const CHANNEL_META = {
  in_app: { label: 'In-app', icon: Bell, className: 'text-slate-600' },
  sms_demo: { label: 'SMS (Demo)', icon: MessageSquare, className: 'text-indigo-700' },
  whatsapp_demo: { label: 'WhatsApp (Demo)', icon: MessageCircle, className: 'text-emerald-700' },
};

export function NotificationsPage() {
  const { state, activeBusiness, activeBusinessId, updateBusiness, markNotificationRead, markAllNotificationsRead } = useNexTurn();
  const { addToast } = useToast();

  const [filterType, setFilterType] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');

  const prefs = activeBusiness?.notificationPrefs || {};
  const [smsDemoEnabled, setSmsDemoEnabled] = useState(Boolean(prefs.smsDemoEnabled));
  const [whatsappDemoEnabled, setWhatsappDemoEnabled] = useState(Boolean(prefs.whatsappDemoEnabled));
  const [confirmationTemplate, setConfirmationTemplate] = useState(
    prefs.confirmationTemplate ||
      'Confirmed: Your {business} token is {token} ({source}). Track live without login: {link}'
  );
  const [turnUpdateTemplate, setTurnUpdateTemplate] = useState(
    prefs.turnUpdateTemplate ||
      'NexTurn Alert: Token {token}, your turn at {business} is approaching (~{wait}, PKT). Please head toward the desk.'
  );

  useEffect(() => {
    const p = activeBusiness?.notificationPrefs || {};
    setSmsDemoEnabled(Boolean(p.smsDemoEnabled));
    setWhatsappDemoEnabled(Boolean(p.whatsappDemoEnabled));
    setConfirmationTemplate(
      p.confirmationTemplate ||
        'Confirmed: Your {business} token is {token} ({source}). Track live without login: {link}'
    );
    setTurnUpdateTemplate(
      p.turnUpdateTemplate ||
        'NexTurn Alert: Token {token}, your turn at {business} is approaching (~{wait}, PKT). Please head toward the desk.'
    );
  }, [activeBusinessId]);

  const saveChannelConfig = (overrides = {}) => {
    const nextPrefs = {
      ...prefs,
      inApp: true,
      smsDemoEnabled,
      whatsappDemoEnabled,
      confirmationTemplate,
      turnUpdateTemplate,
      ...overrides,
    };
    updateBusiness(activeBusinessId, { notificationPrefs: nextPrefs });
    addToast({
      title: 'Notification settings saved',
      description: 'Demo channel preferences updated for this location.',
      tone: 'success',
    });
  };

  const items = useMemo(
    () =>
      state.notifications.filter((n) => {
        if (n.businessId !== activeBusinessId) return false;
        if (filterType !== 'all' && n.type !== filterType) return false;
        if (channelFilter !== 'all' && (n.channel || 'in_app') !== channelFilter) return false;
        return true;
      }),
    [state.notifications, activeBusinessId, filterType, channelFilter]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-600">
            Unified booking confirmations and live queue updates across in-app, SMS (Demo), and WhatsApp (Demo).
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => markAllNotificationsRead(activeBusinessId)}>
          <CheckCheck className="h-4 w-4" />
          Mark all read
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg ${filterType === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
          >
            All events
          </button>
          {Object.entries(NOTIFICATION_TYPES).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilterType(k)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap ${filterType === k ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
            >
              {label}
            </button>
          ))}
        </div>

        <select
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value)}
          aria-label="Filter by delivery channel"
          className="h-9 rounded-xl border border-slate-200 px-3 text-xs font-medium bg-white text-slate-700"
        >
          <option value="all">All channels</option>
          <option value="in_app">In-app only</option>
          <option value="sms_demo">SMS (Demo)</option>
          <option value="whatsapp_demo">WhatsApp (Demo)</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Notifications Feed */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/90 divide-y divide-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          {items.length === 0 ? (
            <EmptyState title="No notifications" description="Booking confirmations and queue updates will appear here." />
          ) : (
            items.map((n) => {
              const ch = CHANNEL_META[n.channel || 'in_app'] || CHANNEL_META.in_app;
              const ChIcon = ch.icon;
              return (
                <div
                  key={n.id}
                  className={`p-5 flex items-start justify-between gap-4 ${n.read ? 'opacity-75' : 'bg-indigo-50/25'}`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <span className="text-[#1E3A8A] font-medium">
                        {NOTIFICATION_TYPES[n.type] || 'Update'}
                        {n.token ? ` · ${n.token}` : ''}
                      </span>
                      <span className={`inline-flex items-center gap-1 font-medium ${ch.className}`}>
                        <ChIcon className="h-3 w-3" />
                        {ch.label}
                      </span>
                      {n.source && <SourceLabel source={n.source} className="!text-[11px]" />}
                    </div>
                    <h2 className="text-sm font-semibold text-slate-900 mt-1">{n.title}</h2>
                    <p className="text-sm text-slate-600 mt-1">{n.message}</p>
                    <p className="text-xs text-slate-400 mt-1.5 tabular-nums">
                      {formatRelativeMinutes(n.createdAt)}
                      {n.recipientPhone ? ` · To ${n.recipientPhone}` : ''}
                    </p>
                  </div>
                  {!n.read && (
                    <Button size="sm" variant="ghost" onClick={() => markNotificationRead(n.id)}>
                      Mark read
                    </Button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Configurable SMS / WhatsApp Demo Integrations */}
        <aside className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/90 p-6 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <h2 className="text-base font-semibold text-slate-900">SMS &amp; WhatsApp integrations</h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Both channels operate in <strong className="font-semibold text-slate-700">Demo mode</strong> until backend API credentials (e.g. local Pakistan SMS gateways, Twilio, or WhatsApp Business API) are connected for +92 numbers.
            </p>
          </div>

          <div className="divide-y divide-slate-100 text-sm">
            <div className="py-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-medium text-slate-900">In-app live feed</p>
                <p className="text-xs text-slate-500">Always active across portal and admin</p>
              </div>
              <span className="text-xs font-semibold text-emerald-700">Active</span>
            </div>

            <label className="py-3.5 flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <p className="font-medium text-slate-900 flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5 text-indigo-700" />
                  SMS integration <span className="text-xs font-normal text-amber-700">(Demo)</span>
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Logs simulated booking confirmations &amp; queue turn SMS messages
                </p>
              </div>
              <input
                type="checkbox"
                checked={smsDemoEnabled}
                onChange={(e) => {
                  const next = e.target.checked;
                  setSmsDemoEnabled(next);
                  saveChannelConfig({ smsDemoEnabled: next });
                }}
                className="h-4 w-4 mt-1 accent-[#1E3A8A] shrink-0"
              />
            </label>

            <label className="py-3.5 flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <p className="font-medium text-slate-900 flex items-center gap-1.5">
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-700" />
                  WhatsApp integration <span className="text-xs font-normal text-amber-700">(Demo)</span>
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Logs simulated WhatsApp tracking links &amp; turn-approaching alerts
                </p>
              </div>
              <input
                type="checkbox"
                checked={whatsappDemoEnabled}
                onChange={(e) => {
                  const next = e.target.checked;
                  setWhatsappDemoEnabled(next);
                  saveChannelConfig({ whatsappDemoEnabled: next });
                }}
                className="h-4 w-4 mt-1 accent-[#1E3A8A] shrink-0"
              />
            </label>

            <div className="py-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-medium text-slate-600">Browser Push API</p>
                <p className="text-xs text-slate-400">Requires service worker + push server</p>
              </div>
              <span className="text-xs text-slate-400">Future</span>
            </div>
          </div>

          <div className="pt-2 space-y-3 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-700">Message templates (Demo preview)</p>
            <Textarea
              label="Booking & walk-in confirmation"
              rows={2}
              value={confirmationTemplate}
              onChange={(e) => setConfirmationTemplate(e.target.value)}
              hint="Variables: {business}, {token}, {source}, {link}"
            />
            <Textarea
              label="Turn approaching alert"
              rows={2}
              value={turnUpdateTemplate}
              onChange={(e) => setTurnUpdateTemplate(e.target.value)}
              hint="Variables: {business}, {token}, {wait}"
            />
            <Button variant="secondary" size="sm" onClick={() => saveChannelConfig()}>
              <Save className="h-3.5 w-3.5" />
              Save templates
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
