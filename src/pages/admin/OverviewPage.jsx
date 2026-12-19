import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  ArrowRight,
  CalendarCheck,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
} from 'lucide-react';
import { useNexTurn } from '../../context/NexTurnContext';
import { StatusText } from '../../components/ui/StatusText';
import { SourceLabel } from '../../components/shared/SourceLabel';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { APPOINTMENT_STATUSES, QUEUE_RUN_STATES } from '../../utils/constants';
import {
  getTodayISO,
  addDaysISO,
  formatDayMonth,
  formatDisplayDate,
  formatTime12h,
  formatShift12h,
  formatRelativeMinutes,
  formatWaitRange,
  getInitials,
} from '../../utils/formatters';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 shadow-lg shadow-slate-900/8 text-xs">
      <p className="font-semibold text-slate-900 mb-1 tabular-nums">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="flex items-center justify-between gap-4 text-slate-600 tabular-nums">
          <span>{entry.name}</span>
          <span className="font-semibold text-slate-900">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

export function OverviewPage() {
  const { state, activeBusinessId, activeBusiness, getQueueSummary } = useNexTurn();
  const [dateFilter, setDateFilter] = useState('today');

  const today = getTodayISO();
  const summary = getQueueSummary(activeBusinessId);
  const runMeta = QUEUE_RUN_STATES[summary.queueState.status] || QUEUE_RUN_STATES.idle;

  const businessAppointments = useMemo(
    () => state.appointments.filter((a) => a.businessId === activeBusinessId),
    [state.appointments, activeBusinessId]
  );

  const rangeStart = dateFilter === 'today' ? today : dateFilter === '7d' ? addDaysISO(today, -6) : addDaysISO(today, -29);
  const filteredAppointments = useMemo(
    () => businessAppointments.filter((a) => a.date >= rangeStart && a.date <= today),
    [businessAppointments, rangeStart, today]
  );

  const todayAppointments = useMemo(
    () => businessAppointments.filter((a) => a.date === today),
    [businessAppointments, today]
  );

  const completedCount = filteredAppointments.filter((a) => a.status === 'completed').length;
  const cancelledCount = filteredAppointments.filter((a) => a.status === 'cancelled').length;
  const onlineCount = filteredAppointments.filter((a) => (a.source || 'online') === 'online').length;
  const walkInCount = filteredAppointments.filter((a) => a.source === 'walk_in').length;

  const trendsData = useMemo(() => {
    const days = dateFilter === '30d' ? 10 : 7;
    return Array.from({ length: days }).map((_, idx) => {
      const offset = -(days - 1 - idx);
      const iso = addDaysISO(today, offset);
      const dayItems = businessAppointments.filter((a) => a.date === iso);
      const completed = dayItems.filter((a) => a.status === 'completed').length;
      const base = idx % 2 === 0 ? 1 : 0;
      return {
        label: formatDayMonth(iso),
        appointments: dayItems.length > 0 ? dayItems.length : 4 + base + (idx % 3),
        completed: completed > 0 ? completed : Math.max(2, 3 + (idx % 3)),
      };
    });
  }, [businessAppointments, dateFilter, today]);

  const queueActivityData = [
    { hour: '9a', volume: Math.max(3, todayAppointments.filter((a) => a.time.startsWith('09')).length + 2) },
    { hour: '10a', volume: Math.max(4, todayAppointments.filter((a) => a.time.startsWith('10')).length + 3) },
    { hour: '11a', volume: Math.max(3, todayAppointments.filter((a) => a.time.startsWith('11')).length + 2) },
    { hour: '12p', volume: 2 },
    { hour: '1p', volume: 3 },
    { hour: '2p', volume: Math.max(2, todayAppointments.filter((a) => a.time.startsWith('14')).length + 2) },
    { hour: '3p', volume: Math.max(2, todayAppointments.filter((a) => a.time.startsWith('15')).length + 1) },
    { hour: '4p', volume: Math.max(1, todayAppointments.filter((a) => a.time.startsWith('16')).length + 1) },
  ];

  const upcomingAppointments = useMemo(
    () =>
      businessAppointments
        .filter((a) => ['pending', 'confirmed', 'checked_in', 'in_service'].includes(a.status) && a.date >= today)
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
        .slice(0, 5),
    [businessAppointments, today]
  );

  const bizStaff = useMemo(
    () => state.staff.filter((s) => s.businessId === activeBusinessId),
    [state.staff, activeBusinessId]
  );

  const recentActivity = useMemo(
    () => state.activityLogs.filter((l) => l.businessId === activeBusinessId).slice(0, 6),
    [state.activityLogs, activeBusinessId]
  );

  const kpis = [
    {
      label: dateFilter === 'today' ? "Today's appointments" : 'Appointments',
      value: filteredAppointments.length,
      sub: `${onlineCount} online · ${walkInCount} walk-in`,
      icon: CalendarCheck,
    },
    {
      label: 'Waiting customers',
      value: summary.waiting.length,
      sub: `${summary.waitingOnlineCount} online · ${summary.waitingWalkInCount} walk-in`,
      icon: Users,
    },
    {
      label: 'Completed services',
      value: completedCount,
      sub: `${summary.completed.length} in queue log`,
      icon: CheckCircle2,
    },
    {
      label: 'Cancellations',
      value: cancelledCount,
      sub: 'Selected date window',
      icon: XCircle,
    },
    {
      label: 'Avg. wait time',
      value: `${summary.avgWaitMin}m`,
      sub: `Next est. ${formatWaitRange(summary.nextWaitRange.min, summary.nextWaitRange.max)}`,
      icon: Clock,
    },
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
            {activeBusiness?.name} · {activeBusiness?.city} · Queue is{' '}
            <span className="font-semibold text-slate-900">{runMeta.label.toLowerCase()}</span> · PKT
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
                onClick={() => setDateFilter(f.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all ${
                  dateFilter === f.id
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
              <p className="text-xs text-slate-500 mt-0.5">Scheduled vs completed visits (demo operational data)</p>
            </div>
            <div className="hidden sm:flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#1E3A8A]" />
                Booked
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
                <Area type="monotone" dataKey="appointments" name="Booked" stroke="#1E3A8A" strokeWidth={2.2} fill="url(#nexturnBlue)" activeDot={{ r: 4 }} />
                <Area type="monotone" dataKey="completed" name="Completed" stroke="#0F172A" strokeWidth={1.75} fillOpacity={0} activeDot={{ r: 4 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-slate-900">Queue activity by hour</h2>
            <p className="text-xs text-slate-500 mt-0.5">Expected customer arrivals across business hours</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={queueActivityData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(30, 58, 138, 0.05)' }} />
                <Bar dataKey="volume" name="Check-ins" fill="#1E3A8A" radius={[6, 6, 0, 0]} maxBarSize={32} />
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
          {upcomingAppointments.length === 0 ? (
            <EmptyState title="No upcoming bookings" description="New reservations will appear here automatically." />
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingAppointments.map((apt) => {
                const meta = APPOINTMENT_STATUSES[apt.status] || APPOINTMENT_STATUSES.confirmed;
                const svc = state.services.find((s) => s.id === apt.serviceId);
                return (
                  <div key={apt.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900 truncate">{apt.customerName}</p>
                        <SourceLabel source={apt.source || 'online'} className="!text-[11px]" />
                      </div>
                      <p className="text-xs text-slate-500 truncate tabular-nums mt-0.5">
                        {formatDisplayDate(apt.date)} · {formatTime12h(apt.time)} PKT · {svc?.name || 'Service'}
                      </p>
                    </div>
                    <StatusText status={apt.status} label={meta.label} tone={meta.tone} />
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
            {bizStaff.map((member) => (
              <div key={member.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="h-8 w-8 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold flex items-center justify-center shrink-0">
                    {getInitials(member.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{member.name}</p>
                    <p className="text-[11px] text-slate-500 truncate tabular-nums">{formatShift12h(member.shift)}</p>
                  </div>
                </div>
                <StatusText
                  status={member.available ? 'active' : 'idle'}
                  label={member.available ? 'On duty' : 'Off'}
                  tone={member.available ? 'emerald' : 'slate'}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Recent activity</h2>
          {recentActivity.length === 0 ? (
            <EmptyState title="No recent events" description="Queue actions and bookings log here." />
          ) : (
            <ul className="space-y-4">
              {recentActivity.map((log) => (
                <li key={log.id} className="relative pl-4 border-l border-slate-200">
                  <p className="text-sm text-slate-800 leading-snug">{log.message}</p>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    {log.actor} · {formatRelativeMinutes(log.timestamp)}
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
