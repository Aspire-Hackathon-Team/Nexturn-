import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ArrowRight, Stethoscope, Scissors, Clock, ShieldCheck, BellRing } from 'lucide-react';
import { useNexTurn } from '../../context/NexTurnContext';
import { MediaImage } from '../../components/ui/MediaImage';
import { BusinessCard } from '../../components/client/BusinessCard';
import { Button } from '../../components/ui/Button';

export function HomePage() {
  const [query, setQuery] = useState('');
  const [tokenLookup, setTokenLookup] = useState('');
  const { state, getQueueSummary } = useNexTurn();
  const navigate = useNavigate();

  const featured = state.businesses.filter((b) => b.featured).slice(0, 4);
  const clinicCount = state.businesses.filter((b) => b.category === 'clinics').length;
  const salonCount = state.businesses.filter((b) => b.category === 'salons').length;
  const totalWaiting = state.businesses.reduce((acc, b) => acc + getQueueSummary(b.id).waiting.length, 0);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/businesses?q=${encodeURIComponent(trimmed)}` : '/businesses');
  };

  const handleTrackToken = (e) => {
    e.preventDefault();
    const cleaned = tokenLookup.trim().toUpperCase();
    navigate(cleaned ? `/queue/${encodeURIComponent(cleaned)}` : '/queue/S-103');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-white border-b border-slate-200/80 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -right-32 h-[480px] w-[480px] rounded-full bg-[#1E3A8A]/[0.045] blur-3xl"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-[0.04em] text-[#1E3A8A] mb-3.5">
                Smart appointments & live queue platform
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-[-0.03em] text-[#0F172A] leading-[1.06] max-w-xl">
                Your turn. Without the wait.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-lg">
                Book appointments at trusted clinics, hospitals, salons, and beauty parlours across Pakistan, receive a digital token, and follow your live wait in PKT before stepping out.
              </p>

              <form
                onSubmit={handleSearch}
                className="mt-8 flex flex-col sm:flex-row gap-2.5 max-w-xl p-1.5 rounded-2xl bg-slate-50 border border-slate-200/90 shadow-[0_2px_10px_rgba(15,23,42,0.04)]"
              >
                <div className="relative flex-1">
                  <Search
                    className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search clinics, hospitals, salons, or cities (Karachi, Lahore, Islamabad...)"
                    aria-label="Search businesses"
                    className="w-full h-11 pl-10 pr-4 rounded-xl border border-transparent bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-200 transition-colors outline-none"
                  />
                </div>
                <Button type="submit" size="lg" className="h-11 px-6 rounded-xl">
                  Find Availability
                </Button>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                <span className="tabular-nums font-medium text-slate-700">
                  {state.businesses.length} active locations
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="tabular-nums">{totalWaiting} guests in live queues now</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <Link to="/queue/S-103" className="font-semibold text-[#1E3A8A] hover:underline underline-offset-4">
                  Preview live token S-103
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[290px] sm:min-h-[390px] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/80 shadow-[0_20px_50px_-24px_rgba(15,23,42,0.22)]">
                <MediaImage
                  src="/src/assets/images/hero_nexturn_waiting_1797627549916.jpg"
                  alt="Serene modern appointment reception lounge with natural light and oak desk"
                  fallbackTitle="NexTurn Reception"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Track by Token Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-7 relative z-10">
        <div className="rounded-2xl bg-[#0A1120] bg-navy-grid text-white px-6 sm:px-8 py-5 sm:py-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-[0_18px_40px_-18px_rgba(10,17,32,0.55)] border border-white/10">
          <div>
            <p className="text-sm font-semibold tracking-tight">Already have a queue token?</p>
            <p className="text-xs text-slate-300 mt-1">
              Enter your token number (try <span className="font-mono text-white">S-103</span>,{' '}
              <span className="font-mono text-white">S-104</span>, or{' '}
              <span className="font-mono text-white">D-202</span>) to check your live spot.
            </p>
          </div>
          <form onSubmit={handleTrackToken} className="flex items-center gap-2.5 w-full md:w-auto">
            <input
              type="text"
              value={tokenLookup}
              onChange={(e) => setTokenLookup(e.target.value)}
              placeholder="e.g. S-103"
              aria-label="Queue token number"
              className="h-10 flex-1 md:w-44 rounded-xl bg-white/10 border border-white/20 px-3.5 text-sm font-mono text-white placeholder:text-slate-400 focus:border-white/60 focus:bg-white/14 outline-none transition-colors"
            />
            <Button type="submit" variant="secondary" size="md">
              Track
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-9">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Browse by category
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-slate-600">
              Book verified slots across healthcare practices and modern beauty studios.
            </p>
          </div>
          <Link to="/businesses" className="text-sm font-semibold text-[#1E3A8A] hover:underline underline-offset-4 whitespace-nowrap">
            View all locations →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link
            to="/businesses?category=clinics"
            className="group rounded-2xl bg-white border border-slate-200/90 p-7 sm:p-8 shadow-card-hover hover:border-[#1E3A8A]/40 flex flex-col sm:flex-row sm:items-center gap-5"
          >
            <div className="h-14 w-14 rounded-2xl bg-[#0F172A] text-white flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105">
              <Stethoscope className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-slate-500 tabular-nums">{clinicCount} locations available</p>
              <h3 className="text-xl font-semibold text-slate-900 mt-0.5 group-hover:text-[#1E3A8A] transition-colors">
                Doctors & Clinics
              </h3>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Primary care clinics, hospital OPDs, dental practices, and dermatology across 8 Pakistani cities.
              </p>
            </div>
            <ArrowRight className="h-5 w-5 text-slate-400 group-hover:text-[#1E3A8A] shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>

          <Link
            to="/businesses?category=salons"
            className="group rounded-2xl bg-white border border-slate-200/90 p-7 sm:p-8 shadow-card-hover hover:border-[#1E3A8A]/40 flex flex-col sm:flex-row sm:items-center gap-5"
          >
            <div className="h-14 w-14 rounded-2xl bg-[#1E3A8A] text-white flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105">
              <Scissors className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-slate-500 tabular-nums">{salonCount} locations available</p>
              <h3 className="text-xl font-semibold text-slate-900 mt-0.5 group-hover:text-[#1E3A8A] transition-colors">
                Salons & Beauty
              </h3>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Hair salons, bridal & beauty parlours, and grooming lounges where you arrive right as your chair opens.
              </p>
            </div>
            <ArrowRight className="h-5 w-5 text-slate-400 group-hover:text-[#1E3A8A] shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>
      </section>

      {/* Featured Businesses */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-9">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Featured businesses
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-slate-600">
              Live queue counts and estimated wait ranges update directly from front-desk operations.
            </p>
          </div>
          <Link to="/businesses" className="text-sm font-semibold text-[#1E3A8A] hover:underline underline-offset-4 whitespace-nowrap">
            Explore full directory →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.map((business) => (
            <BusinessCard key={business.id} business={business} />
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white border-y border-slate-200/80 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              How NexTurn works
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              Three straightforward steps designed to eliminate crowded waiting rooms.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            {[
              {
                num: '01',
                title: 'Choose a real available slot',
                body: 'Pick your business, service, and preferred specialist. NexTurn hides breaks, off-shift hours, and already-booked times automatically.',
              },
              {
                num: '02',
                title: 'Receive your digital token',
                body: 'Confirm your booking to get an instant reference code and queue token synced directly with the front-desk live board.',
              },
              {
                num: '03',
                title: 'Arrive right on time',
                body: 'Watch the currently serving token, people ahead of you, and an honest estimated wait range before walking in.',
              },
            ].map((step) => (
              <div key={step.num} className="pt-6 border-t border-slate-200">
                <p className="font-mono text-sm font-semibold text-[#1E3A8A] tabular-nums mb-3">{step.num}.</p>
                <h3 className="text-lg font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {[
            {
              icon: Clock,
              title: 'Honest wait-time ranges',
              body: 'Every queue screen shows an estimated range adjusted for active staff, service durations, and declared delays.',
            },
            {
              icon: BellRing,
              title: 'Clear status updates',
              body: 'See immediately if a queue is paused, delayed, recalled, or moving faster than expected.',
            },
            {
              icon: ShieldCheck,
              title: 'Built for front desks too',
              body: 'Every customer booking flows straight into the protected admin console with calendar, staff, and analytics tools.',
            },
          ].map((item) => (
            <div key={item.title} className="space-y-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-50 text-[#1E3A8A] flex items-center justify-center">
                <item.icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#0A1120] bg-navy-grid border border-white/10 text-white px-8 sm:px-12 py-12 sm:py-14 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8 shadow-[0_24px_60px_-28px_rgba(10,17,32,0.65)]">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Run a clinic, hospital, or salon with daily queues?
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-300 leading-relaxed">
              Explore the full NexTurn Admin Console to call tokens, manage schedules, and test live updates synced directly with this customer portal.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button variant="secondary" size="lg" onClick={() => navigate('/admin')}>
              Open Admin Console
            </Button>
            <Button variant="indigo" size="lg" onClick={() => navigate('/businesses')}>
              Book as Customer
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
