import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ExternalLink, MessageCircle, ShieldCheck } from 'lucide-react';
import { Button } from '../ui/Button';
import { SourceLabel } from './SourceLabel';
import { CopyField } from './CopyField';
import { getWhatsAppUrl, trackingPath } from '../../utils/formatters';

/** Token, QR code and private tracking link of one visit. */
export function TrackingPassCard({ visit, businessName = '', onNavigate }) {
  const link = visit.tracking_url;
  const whatsApp = getWhatsAppUrl(
    visit.customer?.phone,
    `Your ${businessName} queue token is ${visit.token}. Follow your turn here, no sign-in needed: ${link}`
  );

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden">
      <div className="bg-[#0A1120] bg-navy-grid text-white px-5 py-4 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400">Queue token</p>
          <p className="mt-0.5 font-mono text-2xl sm:text-3xl font-bold tracking-tight tabular-nums leading-none">{visit.token}</p>
          <p className="mt-1 text-[11px] text-slate-400 font-mono">Ref {visit.reference}</p>
        </div>
        <div className="text-right shrink-0">
          <SourceLabel source={visit.source} full className={visit.source === 'WALK_IN' ? '!text-amber-300' : '!text-indigo-300'} />
          <p className="mt-1 text-sm font-medium truncate max-w-[180px]">{visit.customer_name}</p>
          <p className="text-[11px] text-slate-300 truncate max-w-[180px]">
            {visit.service.name} · {visit.professional.display_name}
          </p>
        </div>
      </div>

      <div className="p-5 grid sm:grid-cols-[auto_1fr] gap-5 items-center">
        <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-3 mx-auto sm:mx-0">
          <QRCodeSVG value={link} size={144} level="M" fgColor="#0A1120" bgColor="#FFFFFF" />
          <p className="mt-2 text-[11px] font-medium text-slate-500">Scan to track live</p>
        </div>
        <div className="space-y-3 min-w-0">
          <p className="flex items-start gap-2 text-xs text-slate-600 leading-relaxed">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong className="font-semibold text-slate-800">No account required.</strong> The link is private:
              share it only with this customer.
            </span>
          </p>
          <CopyField value={link} label="Tracking link" />
          <div className="flex flex-wrap items-center gap-2">
            <Link to={trackingPath(link)} onClick={onNavigate}>
              <Button size="sm">
                <ExternalLink className="h-3.5 w-3.5" />
                Open live tracker
              </Button>
            </Link>
            {whatsApp && (
              <a
                href={whatsApp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Send by WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
