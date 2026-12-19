import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { MapPin, Phone, Mail, Star, Clock, Bookmark, ArrowLeft, MessageCircle } from 'lucide-react';
import { useNexTurn } from '../../context/NexTurnContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { MediaImage } from '../../components/ui/MediaImage';
import { Button } from '../../components/ui/Button';
import { StatusText } from '../../components/ui/StatusText';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  formatCurrency,
  formatDuration,
  formatDisplayDate,
  formatTime12h,
  formatShift12h,
  formatWaitRange,
  getInitials,
  getWhatsAppUrl,
  getTelUrl,
} from '../../utils/formatters';
import { DAYS_OF_WEEK, DAY_LABELS, QUEUE_RUN_STATES, TIMEZONE_OFFSET_LABEL } from '../../utils/constants';

export function BusinessDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state, getQueueSummary, addReview } = useNexTurn();
  const { customerUser, toggleSavedBusiness } = useAuth();
  const { addToast } = useToast();

  const [reviewAuthor, setReviewAuthor] = useState(customerUser?.name || '');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');

  const business = state.businesses.find((b) => b.id === id);

  if (!business) {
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

  const services = state.services.filter((s) => s.businessId === business.id && s.active);
  const staff = state.staff.filter((s) => s.businessId === business.id);
  const reviews = state.reviews.filter((r) => r.businessId === business.id);
  const summary = getQueueSummary(business.id);
  const qRun = QUEUE_RUN_STATES[summary.queueState.status] || QUEUE_RUN_STATES.idle;
  const isSaved = (customerUser?.savedBusinessIds || []).includes(business.id);

  const handleAddReview = (e) => {
    e.preventDefault();
    if (!reviewAuthor.trim() || reviewText.trim().length < 8) {
      addToast({ title: 'Please enter your name and a brief review.', tone: 'error' });
      return;
    }
    addReview({
      businessId: business.id,
      author: reviewAuthor.trim(),
      rating: Number(reviewRating),
      comment: reviewText.trim(),
    });
    setReviewText('');
    addToast({ title: 'Review published', description: 'Thank you for sharing feedback.', tone: 'success' });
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
            src={business.image}
            alt={`${business.name} interior`}
            fallbackTitle={business.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#1E3A8A] mb-1.5">{business.subcategory}</p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">{business.name}</h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1 font-medium text-slate-900 tabular-nums">
                <Star className="h-4 w-4 text-amber-500 fill-amber-500" aria-hidden="true" />
                {business.rating.toFixed(1)}
              </span>
              <span className="text-slate-500 tabular-nums">({business.reviewCount} reviews)</span>
              <span aria-hidden="true">·</span>
              <span>{business.location}, {business.city}</span>
            </div>

            <p className="mt-4 text-sm text-slate-600 leading-relaxed">{business.description}</p>

            {/* Live Queue Summary */}
            <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-500">Queue status</p>
                <div className="mt-1">
                  <StatusText status={summary.queueState.status} label={qRun.label} tone={qRun.tone} />
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500">Est. wait (walk-in)</p>
                <p className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                  {summary.queueState.status === 'paused'
                    ? 'Paused'
                    : summary.waiting.length === 0
                      ? 'Immediate'
                      : formatWaitRange(summary.nextWaitRange.min, summary.nextWaitRange.max)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Currently serving</p>
                <p className="mt-1 text-sm font-mono font-semibold text-[#1E3A8A]">
                  {summary.activeCurrent?.token || '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Waiting ahead</p>
                <p className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                  {summary.waiting.length} {summary.waiting.length === 1 ? 'person' : 'people'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <Button className="flex-1" size="lg" onClick={() => navigate(`/book/${business.id}`)}>
              Book appointment
            </Button>
            <Button
              variant="secondary"
              size="lg"
              aria-label={isSaved ? 'Remove from saved businesses' : 'Save business'}
              onClick={() => {
                toggleSavedBusiness(business.id);
                addToast({
                  title: isSaved ? 'Removed from saved locations' : 'Saved to your profile',
                  tone: 'info',
                });
              }}
            >
              <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-[#1E3A8A] text-[#1E3A8A]' : ''}`} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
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

            <div className="divide-y divide-slate-100">
              {services.map((svc) => (
                <div key={svc.id} className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 mb-0.5">
                      <span>{svc.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3" />
                        {formatDuration(svc.duration)}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{svc.name}</h3>
                    <p className="text-sm text-slate-600 mt-0.5">{svc.description}</p>
                  </div>
                  <div className="flex items-center sm:flex-col sm:items-end justify-between gap-2 shrink-0">
                    <span className="text-base font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(svc.price)}
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/book/${business.id}?serviceId=${svc.id}`)}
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
              {staff.map((member) => (
                <div key={member.id} className="rounded-xl border border-slate-200/80 p-4 flex items-start gap-3.5">
                  <div className="h-11 w-11 rounded-xl bg-[#0F172A] text-white text-sm font-semibold flex items-center justify-center shrink-0">
                    {getInitials(member.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">{member.name}</p>
                    <p className="text-xs text-slate-500">{member.role}</p>
                    <p className="mt-2 text-xs text-slate-600 tabular-nums">
                      Shift: {formatShift12h(member.shift)} · {member.available ? 'On duty' : 'Off duty'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Reviews */}
          <section className="rounded-2xl bg-white border border-slate-200 p-6">
            <h2 className="text-xl font-semibold text-slate-900 mb-5">Customer reviews</h2>
            <div className="divide-y divide-slate-100 mb-6">
              {reviews.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">No reviews yet. Be the first to leave one.</p>
              ) : (
                reviews.map((rev) => (
                  <div key={rev.id} className="py-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{rev.author}</p>
                        <p className="text-xs text-slate-500">{rev.role} · {formatDisplayDate(rev.date)}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800 tabular-nums">
                        <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                        {rev.rating}.0
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{rev.comment}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddReview} className="pt-5 border-t border-slate-200 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Leave a review</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={reviewAuthor}
                  onChange={(e) => setReviewAuthor(e.target.value)}
                  placeholder="Your name"
                  aria-label="Your name"
                  className="sm:col-span-2 h-10 rounded-xl border border-slate-200 px-3.5 text-sm"
                />
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(e.target.value)}
                  aria-label="Rating"
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm bg-white"
                >
                  <option value={5}>5 — Excellent</option>
                  <option value={4}>4 — Good</option>
                  <option value={3}>3 — Average</option>
                  <option value={2}>2 — Below average</option>
                  <option value={1}>1 — Poor</option>
                </select>
              </div>
              <textarea
                rows={2}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Share how accurate the wait estimate and service were..."
                aria-label="Review comment"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <Button type="submit" variant="secondary" size="sm">
                Post review
              </Button>
            </form>
          </section>
        </div>

        {/* Sidebar */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-semibold text-slate-900">Opening hours</h2>
              <span className="text-[11px] font-medium text-slate-500">{TIMEZONE_OFFSET_LABEL}</span>
            </div>
            <dl className="space-y-2 text-sm">
              {DAYS_OF_WEEK.map((day) => {
                const h = business.openingHours?.[day];
                return (
                  <div key={day} className="flex items-center justify-between gap-3">
                    <dt className="text-slate-600">{DAY_LABELS[day]}</dt>
                    <dd className="text-slate-900 font-medium tabular-nums">
                      {!h || h.closed ? 'Closed' : `${formatTime12h(h.open)} – ${formatTime12h(h.close)}`}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Location & contact</h2>
            {/* Styled map placeholder card */}
            <div className="rounded-xl bg-[#EEF2F7] border border-slate-200/80 p-5 text-center">
              <div className="mx-auto h-10 w-10 rounded-full bg-[#1E3A8A] text-white flex items-center justify-center mb-2">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="text-xs font-semibold text-slate-900">{business.location}, {business.city}</p>
              <p className="text-xs text-slate-500 mt-0.5">Interactive map preview connects in production</p>
            </div>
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
            {getWhatsAppUrl(business.phone, `Hello ${business.name}, I would like to inquire about appointments.`) && (
              <a
                href={getWhatsAppUrl(business.phone, `Hello ${business.name}, I would like to inquire about appointments.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-xl border border-emerald-200 bg-emerald-50 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Contact on WhatsApp
              </a>
            )}
            {summary.activeCurrent && (
              <div className="pt-3 border-t border-slate-100">
                <Link
                  to={`/queue/${encodeURIComponent(summary.activeCurrent.token)}`}
                  className="text-sm font-medium text-[#1E3A8A] hover:underline"
                >
                  Open live queue board →
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
