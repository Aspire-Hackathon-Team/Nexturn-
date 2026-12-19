import { Link } from 'react-router-dom';
import { MapPin, Star, Clock, ArrowRight } from 'lucide-react';
import { MediaImage } from '../ui/MediaImage';
import { useNexTurn } from '../../context/NexTurnContext';
import { formatWaitRange } from '../../utils/formatters';

export function BusinessCard({ business }) {
  const { getQueueSummary } = useNexTurn();
  const summary = getQueueSummary(business.id);
  const waitLabel =
    summary.queueState.status === 'paused'
      ? 'Queue paused'
      : summary.waiting.length === 0
        ? 'No wait now'
        : `Est. ${formatWaitRange(summary.nextWaitRange.min, summary.nextWaitRange.max)}`;

  return (
    <article className="group rounded-2xl bg-white border border-slate-200/85 overflow-hidden flex flex-col shadow-[0_1px_2px_rgba(15,23,42,0.03)] shadow-card-hover hover:border-slate-300">
      <Link to={`/businesses/${business.id}`} className="block relative aspect-[4/3] overflow-hidden bg-slate-100">
        <MediaImage
          src={business.image}
          alt={`${business.name} interior`}
          fallbackTitle={business.name}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/35 to-transparent" />
        <p className="absolute bottom-3 left-3.5 text-xs font-medium text-white tabular-nums drop-shadow-sm">
          {waitLabel}
        </p>
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
          <span className="truncate font-medium">{business.subcategory}</span>
          <span className="inline-flex items-center gap-1 font-semibold text-slate-800 tabular-nums shrink-0">
            <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" aria-hidden="true" />
            {business.rating.toFixed(1)}
          </span>
        </div>

        <Link
          to={`/businesses/${business.id}`}
          className="text-[17px] font-semibold text-slate-900 group-hover:text-[#1E3A8A] transition-colors leading-snug"
        >
          {business.name}
        </Link>

        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            {business.location}, {business.city}
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            {summary.waiting.length} waiting
          </span>
        </div>

        <div className="mt-auto pt-5">
          <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {summary.activeCurrent ? `Serving ${summary.activeCurrent.token}` : 'Open for check-in'}
            </span>
            <Link
              to={`/book/${business.id}`}
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#1E3A8A] hover:text-[#172554] whitespace-nowrap transition-colors"
            >
              <span>Book</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
