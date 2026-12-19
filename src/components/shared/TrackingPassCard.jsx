import { useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, ExternalLink, MessageCircle, MessageSquare, ShieldCheck } from 'lucide-react';
import { Button } from '../ui/Button';
import { SourceLabel } from './SourceLabel';
import { useNexTurn } from '../../context/NexTurnContext';
import { useToast } from '../../context/ToastContext';
import { getWhatsAppUrl } from '../../utils/formatters';

export function TrackingPassCard({
  token,
  customerName,
  customerPhone = '',
  serviceName = '',
  staffName = '',
  businessId = '',
  businessName = '',
  source = 'walk_in',
  refCode = '',
  compact = false,
  showChannelActions = true,
  onNavigate,
}) {
  const { sendDemoChannelNotification } = useNexTurn();
  const { addToast } = useToast();
  const [copied, setCopied] = useState(false);

  if (!token) return null;

  const trackingPath = `/queue/${encodeURIComponent(token)}`;
  const trackingUrl = `${window.location.origin}${trackingPath}`;
  const whatsAppShareUrl = getWhatsAppUrl(
    customerPhone,
    `Your ${businessName || 'NexTurn'} queue token is ${token}. Track your live turn in PKT (no login required): ${trackingUrl}`
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(trackingUrl);
      setCopied(true);
      addToast({ title: 'Tracking link copied', description: 'Ready to paste or share with the customer.', tone: 'success' });
      setTimeout(() => setCopied(false), 2200);
    } catch {
      addToast({ title: 'Copy failed', description: 'Please select and copy the link manually.', tone: 'warning' });
    }
  };

  const handleDemoSend = (channel) => {
    const label = channel === 'whatsapp' ? 'WhatsApp' : 'SMS';
    sendDemoChannelNotification({
      businessId,
      token,
      channel,
      phone: customerPhone,
      source,
      title: `${label} (Demo) tracking link sent for ${token}`,
      message: `${label} (Demo) → ${customerPhone || 'Customer'}: Your ${businessName || 'NexTurn'} token is ${token}. Track live (no login required): ${trackingUrl}`,
    });
    addToast({
      title: `${label} (Demo) sent`,
      description: `Recorded simulated delivery for ${customerPhone || customerName || token}.`,
      tone: 'success',
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden">
      {/* Dark navy token header */}
      <div className="bg-[#0A1120] bg-navy-grid text-white px-5 py-4 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400">
            Queue Token
          </p>
          <p className="mt-0.5 font-mono text-2xl sm:text-3xl font-bold tracking-tight tabular-nums leading-none">
            {token}
          </p>
          {refCode && (
            <p className="mt-1 text-[11px] text-slate-400 font-mono">Ref {refCode}</p>
          )}
        </div>
        <div className="text-right shrink-0">
          <SourceLabel
            source={source}
            full
            className={source === 'walk_in' ? '!text-amber-300' : '!text-indigo-300'}
          />
          {customerName && (
            <p className="mt-1 text-sm font-medium text-white truncate max-w-[180px]">
              {customerName}
            </p>
          )}
          {(serviceName || staffName) && (
            <p className="text-[11px] text-slate-300 truncate max-w-[180px]">
              {[serviceName, staffName].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
      </div>

      {/* QR Code + Link Body */}
      <div className={`p-5 ${compact ? 'space-y-4' : 'grid sm:grid-cols-[auto_1fr] gap-5 items-center'}`}>
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-3 shrink-0 mx-auto sm:mx-0">
          <QRCodeSVG
            value={trackingUrl}
            size={compact ? 128 : 144}
            level="M"
            includeMargin={false}
            fgColor="#0A1120"
            bgColor="#FFFFFF"
          />
          <p className="mt-2 text-[11px] font-medium text-slate-500">Scan to track live</p>
        </div>

        <div className="space-y-3 min-w-0">
          <div className="flex items-start gap-2 text-xs text-slate-600 leading-relaxed">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong className="font-semibold text-slate-800">No account required.</strong>{' '}
              Share this QR code or link so the customer can follow their live turn directly from any phone.
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <span className="text-xs font-mono text-slate-700 truncate flex-1 select-all">
              {trackingUrl}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link to={trackingPath} onClick={onNavigate} className="inline-flex">
              <Button variant="primary" size="sm">
                <ExternalLink className="h-3.5 w-3.5" />
                Open live tracker
              </Button>
            </Link>

            {showChannelActions && businessId && (
              <>
                <Button variant="secondary" size="sm" onClick={() => handleDemoSend('sms')}>
                  <MessageSquare className="h-3.5 w-3.5" />
                  SMS (Demo)
                </Button>
                <Button variant="secondary" size="sm" onClick={() => handleDemoSend('whatsapp')}>
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp (Demo)
                </Button>
              </>
            )}

            {whatsAppShareUrl && (
              <a
                href={whatsAppShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Open in WhatsApp
              </a>
            )}
          </div>

          {showChannelActions && (
            <p className="text-[11px] text-slate-500">
              SMS and WhatsApp actions record a simulated delivery in Notifications — connect a provider backend for live messaging.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
