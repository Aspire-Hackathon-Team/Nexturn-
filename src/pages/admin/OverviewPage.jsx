import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { ArrowRight, CalendarCheck, Users, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { useManage, useWorkspace } from '../../api/workspace.ts';
import { QueryState } from '../../components/feedback/ApiFeedback';
import { ChartTooltip } from '../../components/admin/ChartTooltip';
import { VisitStatus } from '../../components/shared/VisitStatus';
import { SourceLabel } from '../../components/shared/SourceLabel';
import { StatusText } from '../../components/ui/StatusText';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { QUEUE_STATES } from '../../utils/constants';
import {
  formatDayMonth, formatHour, formatMinutes, formatRelative, formatTime12h, formatVisitTime, formatWait, getInitials, zoneLabel,
} from '../../utils/formatters';

export function OverviewPage() {
  const [range, setRange] = useState('today');
  const query = useManage('dashboard/', { params: { range }, live: true });
  return (
    <QueryState query={query}>
      {(data) => <Overview data={data} range={range} setRange={setRange} />}
    </QueryState>
  );
}

function Overview({ data, range, setRange }) {
  const { name, timezone } = useWorkspace();
  const { totals, live, upcoming, professionals } = data;
  const trendsData = data.by_day.map((day) => ({ ...day, label: formatDayMonth(day.date) }));
  const queueActivityData = data.by_hour.map((item) => ({ ...item, label: formatHour(item.hour) }));

  const kpis = [
    { label: range === 'today' ? "Today's visits" : 'Visits', value: totals.total, sub: `${totals.booked} booked · ${totals.walk_in} walk-in`, icon: CalendarCheck },
    { label: 'Waiting now', value: live.waiting_count, sub: `Next wait: ${formatWait(live.wait)}`, icon: Users },
    { label: 'Completed', value: totals.completed, sub: totals.completion_rate === null ? 'No finished visits' : `${totals.completion_rate}% of ended visits`, icon: CheckCircle2 },
    { label: 'Cancelled', value: totals.cancelled, sub: `${totals.no_show} no-shows`, icon: XCircle },
    { label: 'Average wait', value: formatMinutes(totals.average_wait_minutes), sub: `Service: ${formatMinutes(totals.average_service_minutes)}`, icon: Clock },
  ];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Operations overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {name} · Queue is{' '}
            <span className="font-semibold text-slate-900">{QUEUE_STATES[live.queue_state].label.toLowerCase()}</span> · {zoneLabel(timezone)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/60 rounded-xl">
            {[
              { id: 'today', label: 'Today' },
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRange(f.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all ${
                  range === f.id
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <Link to="/admin/queue">
            <Button size="sm" variant="indigo">
              Manage Live Queue
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                <Icon className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
              </div>
              <p className="mt-3 font-[var(--font-display)] text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                {kpi.value}
              </p>
              <p className="mt-1.5 text-xs text-slate-500 tabular-nums truncate">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Appointment trends</h2>
              <p className="text-xs text-slate-500 mt-0.5">All visits and completed visits per day</p>
            </div>
            <div className="hidden sm:flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#1E3A8A]" />
                All visits
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#0F172A]" />
                Completed
              </span>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendsData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="nexturnBlue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1E3A8A" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#1E3A8A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="total" name="All visits" stroke="#1E3A8A" strokeWidth={2.2} fill="url(#nexturnBlue)" activeDot={{ r: 4 }} />
                <Area type="monotone" dataKey="completed" name="Completed" stroke="#0F172A" strokeWidth={1.75} fillOpacity={0} activeDot={{ r: 4 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-slate-900">Queue activity by hour</h2>
            <p className="text-xs text-slate-500 mt-0.5">Check-ins per hour</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={queueActivityData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(30, 58, 138, 0.05)' }} />
                <Bar dataKey="total" name="Check-ins" fill="#1E3A8A" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom 3-Column Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Upcoming appointments</h2>
            <Link to="/admin/appointments" className="text-xs font-semibold text-[#1E3A8A] hover:underline">
              View all
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <EmptyState title="No upcoming bookings" description="New reservations will appear here automatically." />
          ) : (
            <div className="divide-y divide-slate-100">
              {upcoming.map((apt) => {
                return (
                  <div key={apt.reference} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900 truncate">{apt.customer_name}</p>
                        <SourceLabel source={apt.source} className="!text-[11px]" />
                      </div>
                      <p className="text-xs text-slate-500 truncate tabular-nums mt-0.5">
                        {formatVisitTime(apt, timezone)} · {apt.service.name}
                      </p>
                    </div>
                    <VisitStatus status={apt.status} />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-3 rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Staff availability</h2>
            <Link to="/admin/staff" className="text-xs font-semibold text-[#1E3A8A] hover:underline">
              Manage
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {professionals.length === 0 && <p className="text-sm text-slate-500 py-3">No staff yet.</p>}
            {professionals.map((member) => (
              <div key={member.professional_id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="h-8 w-8 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold flex items-center justify-center shrink-0">
                    {getInitials(member.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{member.name}</p>
                    <p className="text-[11px] text-slate-500 truncate tabular-nums">{member.shifts.map((shift) => shift.split('-').map(formatTime12h).join(' – ')).join(', ') || 'Not working today'}</p>
                  </div>
                </div>
                <StatusText
                  status={member.on_duty ? 'active' : 'idle'}
                  label={member.current_token ?? (member.on_duty ? 'On duty' : 'Off')}
                  tone={member.on_duty ? 'emerald' : 'slate'}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Recent activity</h2>
          {data.recent_activity.length === 0 ? (
            <EmptyState title="No recent events" description="Queue actions and bookings log here." />
          ) : (
            <ul className="space-y-4">
              {data.recent_activity.map((log) => (
                <li key={log.id} className="relative pl-4 border-l border-slate-200">
                  <p className="text-sm text-slate-800 leading-snug">{log.message}</p>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    {[log.actor_name || 'System', formatRelative(log.created_at), log.reason].filter(Boolean).join(' · ')}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
