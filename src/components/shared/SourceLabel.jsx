import { Globe, UserCheck } from 'lucide-react';
import { BOOKING_SOURCES } from '../../utils/constants';

export function SourceLabel({ source = 'online', full = false, className = '' }) {
  const isWalkIn = source === 'walk_in';
  const meta = isWalkIn ? BOOKING_SOURCES.walk_in : BOOKING_SOURCES.online;
  const Icon = isWalkIn ? UserCheck : Globe;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
        isWalkIn ? 'text-amber-700' : 'text-indigo-700'
      } ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
      <span>{full ? meta.fullLabel : meta.label}</span>
    </span>
  );
}
