import { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Download } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../api/client.ts';
import { useManage, useWorkspace } from '../../api/workspace.ts';
import { QueryState } from '../../components/feedback/ApiFeedback';
import { ChartTooltip } from '../../components/admin/ChartTooltip';
import { Button } from '../../components/ui/Button';
import { Pagination } from '../../components/ui/Pagination';
import { addDaysISO, formatDayMonth, formatHour, formatMinutes, formatRelative, todayIn, zoneLabel } from '../../utils/formatters';

const share = (part, total) => (total ? Math.round((100 * part) / total) : 0);

export function ReportsPage() {
  const { slug, name, timezone } = useWorkspace();
  const today = todayIn(timezone);
  const [period, setPeriod] = useState({ date_from: addDaysISO(today, -29), date_to: today });
  const query = useManage('reports/', { params: period });
  const download = useMutation({
    mutationFn: () => api.download(`manage/${slug}/reports/export/`, period, `nexturn-${slug}-${period.date_from}-to-${period.date_to}.csv`),
  });
  const dateField = (key, label) => (
    <input
      type="date"
      aria-label={label}
      max={today}
      value={period[key]}
      onChange={(event) => event.target.value && setPeriod({ ...period, [key]: event.target.value })}
      className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
    />
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Reports &amp; analytics</h1>
          <p className="mt-1 text-sm text-slate-600">{name} · times in {zoneLabel(timezone)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {dateField('date_from', 'From')}
          <span className="text-xs text-slate-500">to</span>
          {dateField('date_to', 'To')}
          <Button variant="secondary" size="sm" loading={download.isPending} onClick={() => download.mutate()}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>
      <QueryState query={query}>{(data) => <Report data={data} />}</QueryState>
      <Activity />
    </div>
  );
}

function Report({ data }) {
  const { totals } = data;
  const days = data.by_day.map((day) => ({ ...day, label: formatDayMonth(day.date) }));
  const hours = data.by_hour.map((item) => ({ ...item, label: formatHour(item.hour) }));
  const cards = [
    { label: 'Total visits', value: totals.total, note: `${totals.cancelled} cancelled · ${totals.no_show} no-show` },
    { label: 'Booked', value: totals.booked, note: `${share(totals.booked, totals.total)}% of all visits`, accent: 'text-[#1E3A8A]' },
    { label: 'Walk-in', value: totals.walk_in, note: `${share(totals.walk_in, totals.total)}% of all visits`, accent: 'text-amber-700' },
    { label: 'Completion rate', value: totals.completion_rate === null ? '—' : `${totals.completion_rate}%`, note: `${totals.completed} completed` },
    { label: 'Average wait', value: formatMinutes(totals.average_wait_minutes), note: `Service: ${formatMinutes(totals.average_service_minutes)}` },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Strip: Total, Online, Walk-in, Completion, Wait */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((card) => (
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
              <h2 className="text-base font-semibold text-slate-900">Booked and walk-in by day</h2>
              <p className="text-xs text-slate-500 mt-0.5">Visits per day in this period</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-600 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#1E3A8A]" />
                Booked
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#D97706]" />
                Walk-in
              </span>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={days} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }} />
                <Bar dataKey="booked" name="Booked" fill="#1E3A8A" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="walk_in" name="Walk-in" fill="#D97706" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Busy hours</h2>
              <p className="text-xs text-slate-500 mt-0.5">Check-ins per hour of the day</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-600 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#0F172A]" />
                Booked
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#D97706]" />
                Walk-in
              </span>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hours} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }} />
                <Bar dataKey="booked" name="Booked" stackId="a" fill="#0F172A" maxBarSize={32} />
                <Bar dataKey="walk_in" name="Walk-in" stackId="a" fill="#D97706" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Wait Trend & Staff Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <h2 className="text-base font-semibold text-slate-900">Average wait trend (minutes)</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-5">From check-in (or appointment time) to call, by hour of check-in</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={hours} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Line type="monotone" connectNulls dataKey="average_wait_minutes" name="Average wait (min)" stroke="#1E3A8A" strokeWidth={2.25} dot={{ r: 3, fill: '#1E3A8A' }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <h2 className="text-base font-semibold text-slate-900">Staff performance</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-5">Completed visits in this period</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.by_professional} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(30, 58, 138, 0.05)' }} />
                <Bar dataKey="completed" name="Completed" fill="#1E3A8A" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200/90 p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-3">Staff details</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                {['Staff', 'Visits', 'Completed', 'Average wait', 'Average service'].map((label) => <th key={label} scope="col" className="py-2.5 pr-4">{label}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.by_professional.map((row) => (
                <tr key={row.professional_id}>
                  <td className="py-3 pr-4 font-medium text-slate-900">{row.name}</td>
                  <td className="py-3 pr-4">{row.total}</td>
                  <td className="py-3 pr-4">{row.completed}</td>
                  <td className="py-3 pr-4">{formatMinutes(row.average_wait_minutes)}</td>
                  <td className="py-3 pr-4">{formatMinutes(row.average_service_minutes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const PAGE_SIZE = 15;

/** Who did what: every queue and booking action with its reason. */
function Activity() {
  const [page, setPage] = useState(1);
  const query = useManage('activity/', { params: { page, page_size: PAGE_SIZE } });
  if (!query.data) return null;
  return (
    <div className="rounded-2xl bg-white border border-slate-200/90 p-6">
      <h2 className="text-base font-semibold text-slate-900 mb-2">Activity log</h2>
      <ul className="divide-y divide-slate-100 text-sm">
        {query.data.results.map((item) => (
          <li key={item.id} className="py-2.5 flex flex-wrap justify-between gap-x-4">
            <span className="text-slate-800">{item.message}{item.reason && <span className="text-slate-500"> — {item.reason}</span>}</span>
            <span className="text-xs text-slate-500">{item.actor_name || 'System'} · {formatRelative(item.created_at)}</span>
          </li>
        ))}
        {query.data.count === 0 && <li className="py-3 text-slate-500">Nothing yet.</li>}
      </ul>
      <Pagination page={page} totalPages={Math.ceil(query.data.count / PAGE_SIZE)} totalItems={query.data.count} pageSize={PAGE_SIZE} onPageChange={setPage} />
    </div>
  );
}
