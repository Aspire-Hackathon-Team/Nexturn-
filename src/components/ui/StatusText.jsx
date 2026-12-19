import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  PauseCircle,
  BellRing,
  PlayCircle,
  MinusCircle,
} from 'lucide-react';

const TONE_CLASSES = {
  emerald: 'text-emerald-700',
  amber: 'text-amber-700',
  rose: 'text-rose-700',
  indigo: 'text-[#1E3A8A]',
  navy: 'text-[#0F172A]',
  slate: 'text-slate-600',
};

const ICON_MAP = {
  completed: CheckCircle2,
  active: PlayCircle,
  confirmed: CheckCircle2,
  waiting: Clock,
  pending: Clock,
  checked_in: Clock,
  paused: PauseCircle,
  delayed: AlertTriangle,
  called: BellRing,
  in_service: PlayCircle,
  cancelled: XCircle,
  skipped: AlertTriangle,
  no_show: MinusCircle,
  idle: MinusCircle,
  not_started: MinusCircle,
  closed: MinusCircle,
  open: PlayCircle,
  rejected: XCircle,
  inactive: MinusCircle,
};

/**
 * Clean unboxed semantic status indicator (text + icon, zero pill clutter).
 */
export function StatusText({ status, label, tone = 'slate', className = '' }) {
  const Icon = ICON_MAP[String(status || '').toLowerCase()] || Clock;
  const displayLabel = label || String(status || '').replace(/_/g, ' ');
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap capitalize ${TONE_CLASSES[tone] || TONE_CLASSES.slate} ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{displayLabel}</span>
    </span>
  );
}
