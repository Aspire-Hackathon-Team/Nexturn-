import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock, Bookmark, ArrowLeft, MessageCircle } from 'lucide-react';
import { useAuth } from '../../api/auth.ts';
import { useBusiness, useSavedBusinesses } from '../../api/customer.ts';
import { toApiError } from '../../api/errors.ts';
import { useToast } from '../../context/ToastContext';
import { QueryState } from '../../components/feedback/ApiFeedback';
import { Rating, liveLabel } from '../../components/client/BusinessCard';
import { MediaImage } from '../../components/ui/MediaImage';
import { Button } from '../../components/ui/Button';
import { StatusText } from '../../components/ui/StatusText';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  formatMoney,
  formatDuration,
  formatTime12h,
  formatShifts,
  getInitials,
  getWhatsAppUrl,
  getTelUrl,
  zoneLabel,
} from '../../utils/formatters';
import { QUEUE_STATES, WEEKDAYS } from '../../utils/constants';

export function BusinessDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const query = useBusiness(slug);

  if (query.error && toApiError(query.error).status === 404) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="rounded-2xl bg-white border border-slate-200">
          <EmptyState
            title="Business not found"
            description="This location may have been removed or the link may be incorrect."
            action={<Button onClick={() => navigate('/businesses')}>Browse all businesses</Button>}
          />
        </div>
      </div>
    );
  }
  return <QueryState query={query}>{(business) => <Details business={business} />}</QueryState>;
}

function Details({ business }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { isSaved, toggle } = useSavedBusinesses();
  const { addToast } = useToast();
  const { live, services, professionals } = business;
  const state = live.is_open ? QUEUE_STATES[live.queue_state] : QUEUE_STATES.CLOSED;
  const saved = isSaved(business.slug);
  const whatsApp = getWhatsAppUrl(business.phone, `Hello ${business.name}, I would like to inquire about appointments.`);
  const area = [business.neighborhood, business.city].filter(Boolean).join(', ');

  const handleSave = () => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    toggle.mutate(
      { slug: business.slug, save: !saved },
      { onSuccess: () => addToast({ title: saved ? 'Removed from saved locations' : 'Saved to your profile', tone: 'info' }) }
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/businesses"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to explore
      </Link>

      {/* Hero Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch mb-10">
        <div className="lg:col-span-7 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 min-h-[280px]">
          <MediaImage
            src={business.photo}
            alt={`${business.name} interior`}
            fallbackTitle={business.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#1E3A8A] mb-1.5">{business.specialty}</p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">{business.name}</h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
              <Rating business={business} />
              {business.rating_count > 0 && (
                <span className="text-slate-500 tabular-nums">({business.rating_count} {business.rating_count === 1 ? 'rating' : 'ratings'})</span>
              )}
              <span aria-hidden="true">·</span>
              <span>{area}</span>
            </div>

            <p className="mt-4 text-sm text-slate-600 leading-relaxed">{business.description}</p>

            {/* Live Queue Summary */}
            <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-500">Queue status</p>
                <div className="mt-1">
                  <StatusText status={live.is_open ? live.queue_state : 'CLOSED'} label={state.label} tone={state.tone} />
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500">Est. wait (walk-in)</p>
                <p className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                  {liveLabel(live)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Currently serving</p>
                <p className="mt-1 text-sm font-mono font-semibold text-[#1E3A8A]">
                  {live.serving_tokens.join(', ') || '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Waiting now</p>
                <p className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                  {live.waiting_count} {live.waiting_count === 1 ? 'person' : 'people'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <Button className="flex-1" size="lg" onClick={() => navigate(`/book/${business.slug}`)}>
              Book appointment
            </Button>
            <Button
              variant="secondary"
              size="lg"
              aria-label={saved ? 'Remove from saved businesses' : 'Save business'}
              loading={toggle.isPending}
              onClick={handleSave}
            >
              <Bookmark className={`h-4 w-4 ${saved ? 'fill-[#1E3A8A] text-[#1E3A8A]' : ''}`} />
              <span>{saved ? 'Saved' : 'Save'}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-10">
          {/* Services */}
          <section className="rounded-2xl bg-white border border-slate-200 p-6">
            <h2 className="text-xl font-semibold text-slate-900 mb-1">Services & pricing</h2>
            <p className="text-sm text-slate-500 mb-5">Select any service to jump straight to available time slots.</p>

            {services.length === 0 && <p className="text-sm text-slate-500">No services to book online yet.</p>}
            <div className="divide-y divide-slate-100">
              {services.map((svc) => (
                <div key={svc.id} className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 mb-0.5">
                      {svc.service_type && <><span>{svc.service_type}</span><span aria-hidden="true">·</span></>}
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3" />
                        {formatDuration(svc.duration_minutes)}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{svc.name}</h3>
                    <p className="text-sm text-slate-600 mt-0.5">{svc.description}</p>
                  </div>
                  <div className="flex items-center sm:flex-col sm:items-end justify-between gap-2 shrink-0">
                    <span className="text-base font-semibold text-slate-900 tabular-nums">
                      {formatMoney(svc.price, business.currency)}
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/book/${business.slug}?service=${svc.id}`)}
                    >
                      Book slot
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Staff */}
          <section className="rounded-2xl bg-white border border-slate-200 p-6">
            <h2 className="text-xl font-semibold text-slate-900 mb-5">Specialists & staff</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {professionals.map((member) => (
                <div key={member.id} className="rounded-xl border border-slate-200/80 p-4 flex items-start gap-3.5">
                  <div className="h-11 w-11 rounded-xl bg-[#0F172A] text-white text-sm font-semibold flex items-center justify-center shrink-0">
                    {getInitials(member.display_name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">{member.display_name}</p>
                    <p className="text-xs text-slate-500">{member.title}</p>
                    <p className="mt-2 text-xs text-slate-600 tabular-nums">
                      {formatShifts(member.shifts) || 'No working hours set'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

        </div>

        {/* Sidebar */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-semibold text-slate-900">Opening hours</h2>
              <span className="text-[11px] font-medium text-slate-500">{zoneLabel(business.timezone)}</span>
            </div>
            <dl className="space-y-2 text-sm">
              {WEEKDAYS.map((day, weekday) => {
                const hours = business.opening_hours.find((item) => item.weekday === weekday);
                return (
                  <div key={day} className="flex items-center justify-between gap-3">
                    <dt className="text-slate-600">{day}</dt>
                    <dd className="text-slate-900 font-medium tabular-nums">
                      {hours ? `${formatTime12h(hours.opens_at)} – ${formatTime12h(hours.closes_at)}` : 'Closed'}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Location & contact</h2>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery(business))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-xl bg-[#EEF2F7] border border-slate-200/80 p-5 text-center hover:border-[#1E3A8A]/40 transition-colors"
            >
              <span className="mx-auto h-10 w-10 rounded-full bg-[#1E3A8A] text-white flex items-center justify-center mb-2">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="block text-xs font-semibold text-slate-900">{area}</span>
              <span className="block text-xs text-[#1E3A8A] mt-0.5">Open in Google Maps</span>
            </a>
            <div className="space-y-2.5 text-sm text-slate-600">
              <p className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 mt-0.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span>{business.address}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                <a href={getTelUrl(business.phone)} className="hover:text-[#1E3A8A] tabular-nums transition-colors">
                  {business.phone}
                </a>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                <a href={`mailto:${business.email}`} className="truncate hover:text-[#1E3A8A] transition-colors">
                  {business.email}
                </a>
              </p>
            </div>
            {whatsApp && (
              <a
                href={whatsApp}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-xl border border-emerald-200 bg-emerald-50 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Contact on WhatsApp
              </a>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

const mapQuery = ({ latitude, longitude, name, address, city }) =>
  latitude && longitude ? `${latitude},${longitude}` : `${name}, ${address}, ${city}`;
