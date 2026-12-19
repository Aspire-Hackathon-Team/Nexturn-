import { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Download } from 'lucide-react';
import { useNexTurn } from '../../context/NexTurnContext';
import { Button } from '../../components/ui/Button';
import { SourceLabel } from '../../components/shared/SourceLabel';
import {
  exportRowsToCSV,
  getTodayISO,
  addDaysISO,
  formatDayMonth,
  formatDisplayDate,
  formatTime12h,
} from '../../utils/formatters';

function ReportTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 shadow-lg shadow-slate-900/8 text-xs">
      <p className="font-semibold text-slate-900 mb-1">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="flex items-center justify-between gap-4 text-slate-600 tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
            {entry.name}
          </span>
          <span className="font-semibold text-slate-900">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

export function ReportsPage() {
  const { state, activeBusinessId, activeBusiness, getQueueSummary } = useNexTurn();
  const summary = getQueueSummary(activeBusinessId);
  const today = getTodayISO();

  const bizAppointments = useMemo(
    () => state.appointments.filter((a) => a.businessId === activeBusinessId),
    [state.appointments, activeBusinessId]
  );

  const onlineApts = useMemo(
    () => bizAppointments.filter((a) => (a.source || 'online') === 'online'),
    [bizAppointments]
  );
  const walkInApts = useMemo(
    () => bizAppointments.filter((a) => a.source === 'walk_in'),
    [bizAppointments]
  );

  const total = bizAppointments.length;
  const completed = bizAppointments.filter((a) => a.status === 'completed').length;
  const cancelled = bizAppointments.filter((a) => a.status === 'cancelled').length;
  const onlinePct = total > 0 ? Math.round((onlineApts.length / total) * 100) : 0;
  const walkInPct = total > 0 ? Math.round((walkInApts.length / total) * 100) : 0;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  // Last 5 days Online vs. Walk-in breakdown
  const sourceTrendData = useMemo(() => {
    return Array.from({ length: 5 }).map((_, idx) => {
      const iso = addDaysISO(today, -(4 - idx));
      const dayApts = bizAppointments.filter((a) => a.date === iso);
      return {
        day: iso === today ? 'Today' : formatDayMonth(iso),
        online: dayApts.filter((a) => (a.source || 'online') === 'online').length,
        walkIn: dayApts.filter((a) => a.source === 'walk_in').length,
      };
    });
  }, [bizAppointments, today]);

  // Peak booking hours split by Online vs Walk-in (baseline + live counts)
  const peakHoursData = [
    { hour: '9a', online: Math.max(2, onlineApts.filter((a) => a.time.startsWith('09')).length + 1), walkIn: Math.max(1, walkInApts.filter((a) => a.time.startsWith('09')).length), avgWait: 11 },
    { hour: '10a', online: Math.max(2, onlineApts.filter((a) => a.time.startsWith('10')).length + 1), walkIn: Math.max(2, walkInApts.filter((a) => a.time.startsWith('10')).length + 1), avgWait: 17 },
    { hour: '11a', online: Math.max(1, onlineApts.filter((a) => a.time.startsWith('11')).length), walkIn: Math.max(2, walkInApts.filter((a) => a.time.startsWith('11')).length + 1), avgWait: 15 },
    { hour: '12p', online: 1, walkIn: 2, avgWait: 9 },
    { hour: '1p', online: 2, walkIn: 1, avgWait: 11 },
    { hour: '2p', online: Math.max(2, onlineApts.filter((a) => a.time.startsWith('14')).length + 1), walkIn: Math.max(1, walkInApts.filter((a) => a.time.startsWith('14')).length), avgWait: 15 },
    { hour: '3p', online: Math.max(1, onlineApts.filter((a) => a.time.startsWith('15')).length + 1), walkIn: 1, avgWait: 13 },
    { hour: '4p', online: Math.max(1, onlineApts.filter((a) => a.time.startsWith('16')).length), walkIn: Math.max(1, walkInApts.filter((a) => a.time.startsWith('16')).length), avgWait: 10 },
  ];

  const sourceBreakdown = [
    {
      source: 'online',
      total: onlineApts.length,
      share: onlinePct,
      completed: onlineApts.filter((a) => a.status === 'completed').length,
      active: onlineApts.filter((a) => ['confirmed', 'checked_in', 'in_service', 'pending'].includes(a.status)).length,
      cancelled: onlineApts.filter((a) => a.status === 'cancelled' || a.status === 'no_show').length,
    },
    {
      source: 'walk_in',
      total: walkInApts.length,
      share: walkInPct,
      completed: walkInApts.filter((a) => a.status === 'completed').length,
      active: walkInApts.filter((a) => ['confirmed', 'checked_in', 'in_service', 'pending'].includes(a.status)).length,
      cancelled: walkInApts.filter((a) => a.status === 'cancelled' || a.status === 'no_show').length,
    },
  ];

  const staffPerformance = useMemo(
    () =>
      state.staff
        .filter((s) => s.businessId === activeBusinessId)
        .map((s) => ({
          name: s.name.split(' ').slice(0, 2).join(' '),
          completed: s.completedToday || 0,
          avgDuration: s.avgDurationMin || 25,
          rating: s.avgRating || 4.8,
        })),
    [state.staff, activeBusinessId]
  );

  const handleExport = () => {
    exportRowsToCSV(
      `nexturn-report-${activeBusinessId}.csv`,
      [
        { label: 'Reference', value: (r) => r.ref },
        { label: 'Token', value: (r) => r.token },
        { label: 'Source', value: (r) => (r.source === 'walk_in' ? 'Walk-in' : 'Online') },
        { label: 'Customer', value: (r) => r.customerName },
        { label: 'Phone', value: (r) => r.customerPhone || '' },
        { label: 'Date (DD-MM-YYYY)', value: (r) => formatDisplayDate(r.date) },
        { label: 'Time (PKT)', value: (r) => `${formatTime12h(r.time)} PKT` },
        { label: 'Duration (min)', value: (r) => r.duration },
        { label: 'Status', value: (r) => r.status },
      ],
      bizAppointments
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Reports &amp; analytics</h1>
          <p className="mt-1 text-sm text-slate-600">
            Separate Online booking and Walk-in performance metrics for {activeBusiness?.name} in PKT (demo dataset).
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={handleExport}>
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {/* KPI Strip: Total, Online, Walk-in, Completion, Wait */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total visits', value: total, note: `${cancelled} cancelled` },
          { label: 'Online bookings', value: onlineApts.length, note: `${onlinePct}% of total volume`, accent: 'text-[#1E3A8A]' },
          { label: 'Walk-in customers', value: walkInApts.length, note: `${walkInPct}% of total volume`, accent: 'text-amber-700' },
          { label: 'Completion rate', value: `${completionRate}%`, note: `${completed} completed` },
          { label: 'Avg. waiting time', value: `${summary.avgWaitMin}m`, note: 'From check-in to service' },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <p className="text-xs font-medium text-slate-500">{card.label}</p>
            <p className={`mt-2.5 text-3xl font-bold tabular-nums ${card.accent || 'text-slate-900'}`}>
              {card.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">{card.note}</p>
          </div>
        ))}
      </div>

      {/* Online vs Walk-in Breakdown Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Online vs. Walk-in by day</h2>
              <p className="text-xs text-slate-500 mt-0.5">Recorded bookings over the last 5 days</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-600 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#1E3A8A]" />
                Online
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#D97706]" />
                Walk-in
              </span>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sourceTrendData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ReportTooltip />} cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }} />
                <Bar dataKey="online" name="Online" fill="#1E3A8A" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="walkIn" name="Walk-in" fill="#D97706" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Peak hours by source</h2>
              <p className="text-xs text-slate-500 mt-0.5">Online vs. Walk-in arrival pattern</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-600 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#0F172A]" />
                Online
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#D97706]" />
                Walk-in
              </span>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={peakHoursData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ReportTooltip />} cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }} />
                <Bar dataKey="online" name="Online" stackId="a" fill="#0F172A" maxBarSize={32} />
                <Bar dataKey="walkIn" name="Walk-in" stackId="a" fill="#D97706" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Source Comparison Summary Table */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <h2 className="text-base font-semibold text-slate-900">Channel summary</h2>
        <p className="text-xs text-slate-500 mt-0.5 mb-4">
          Outcome breakdown comparing self-service online bookings and front-desk walk-in registrations.
        </p>
        <div className="overflow-x-auto -mx-6 px-6">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold tracking-[0.02em] text-slate-500">
                <th className="py-3 pl-3 pr-4 rounded-l-lg">Source</th>
                <th className="py-3 pr-4 text-right">Total</th>
                <th className="py-3 pr-4 text-right">Share</th>
                <th className="py-3 pr-4 text-right">Active / Upcoming</th>
                <th className="py-3 pr-4 text-right">Completed</th>
                <th className="py-3 pr-3 text-right rounded-r-lg">Cancelled / No-show</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {sourceBreakdown.map((row) => (
                <tr key={row.source}>
                  <td className="py-3.5 pl-3 pr-4">
                    <SourceLabel source={row.source} full />
                  </td>
                  <td className="py-3.5 pr-4 text-right font-semibold text-slate-900">{row.total}</td>
                  <td className="py-3.5 pr-4 text-right text-slate-600">{row.share}%</td>
                  <td className="py-3.5 pr-4 text-right text-slate-700">{row.active}</td>
                  <td className="py-3.5 pr-4 text-right text-emerald-700 font-medium">{row.completed}</td>
                  <td className="py-3.5 pr-3 text-right text-slate-600">{row.cancelled}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Wait Trend & Staff Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <h2 className="text-base font-semibold text-slate-900">Average wait trend (minutes)</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-5">Estimated wait by hour of day</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={peakHoursData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip content={<ReportTooltip />} />
                <Line type="monotone" dataKey="avgWait" name="Avg wait (min)" stroke="#1E3A8A" strokeWidth={2.25} dot={{ r: 3, fill: '#1E3A8A' }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <h2 className="text-base font-semibold text-slate-900">Staff performance</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-5">Completed visits per active specialist today</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={staffPerformance} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ReportTooltip />} cursor={{ fill: 'rgba(30, 58, 138, 0.05)' }} />
                <Bar dataKey="completed" name="Completed today" fill="#1E3A8A" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
