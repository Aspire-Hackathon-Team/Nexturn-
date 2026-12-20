import { Globe, Phone, UserCheck } from 'lucide-react';
import { BOOKING_SOURCES } from '../../utils/constants';

const ICONS = { ONLINE: Globe, RECEPTION: Phone, WALK_IN: UserCheck };

export function SourceLabel({ source = 'ONLINE', full = false, className = '' }) {
  const meta = BOOKING_SOURCES[source] || BOOKING_SOURCES.ONLINE;
  const Icon = ICONS[source] || Globe;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
        source === 'WALK_IN' ? 'text-amber-700' : 'text-indigo-700'
      } ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
      <span>{full ? meta.fullLabel : meta.label}</span>
    </span>
  );
}
