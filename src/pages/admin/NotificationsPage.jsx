import { useState } from 'react';
import { CheckCheck, RotateCcw, Save } from 'lucide-react';
import { errorText } from '../../api/errors.ts';
import { useManage, useManageAction, useWorkspace } from '../../api/workspace.ts';
import { useToast } from '../../context/ToastContext';
import { QueryState } from '../../components/feedback/ApiFeedback';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Select, Textarea } from '../../components/ui/Input';
import { Pagination } from '../../components/ui/Pagination';
import { NOTIFICATION_EVENTS } from '../../utils/constants';
import { formatRelative } from '../../utils/formatters';

const PAGE_SIZE = 20;
const CHANNELS = { IN_APP: 'In-app', EMAIL: 'Email', SMS: 'SMS', WHATSAPP: 'WhatsApp' };
const DELIVERY = {
  PENDING: ['waiting', 'text-slate-500'],
  SENT: ['sent', 'text-emerald-700'],
  FAILED: ['failed', 'text-rose-700'],
  SIMULATED: ['demo, not sent', 'text-amber-700'],
};
const SELECT = 'h-9 rounded-xl border border-slate-200 px-3 text-xs font-medium bg-white text-slate-700';

export function NotificationsPage() {
  const { isOwner } = useWorkspace();
  const [event, setEvent] = useState('');
  const [channel, setChannel] = useState('');
  const [page, setPage] = useState(1);
  const query = useManage('notifications/', { params: { event, channel, page, page_size: PAGE_SIZE } });
  const read = useManageAction();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-600">Messages to your customers, and whether they were delivered.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Filter by event" className={SELECT} value={event} onChange={(e) => { setEvent(e.target.value); setPage(1); }}>
            <option value="">All events</option>
            {Object.entries(NOTIFICATION_EVENTS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <select aria-label="Filter by channel" className={SELECT} value={channel} onChange={(e) => { setChannel(e.target.value); setPage(1); }}>
            <option value="">All channels</option>
            {Object.entries(CHANNELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <Button variant="secondary" size="sm" disabled={!query.data?.unread_count} loading={read.isPending} onClick={() => read.mutate({ path: 'notifications/read-all/' })}>
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={isOwner ? 'lg:col-span-7' : 'lg:col-span-12'}>
          <QueryState query={query}>
            {(data) => (
              <div className="space-y-4">
                <div className="rounded-2xl bg-white border border-slate-200/90 divide-y divide-slate-100">
                  {data.count === 0 && <EmptyState title="No messages" description="Messages appear here when customers book or join the queue." />}
                  {data.results.map((item) => (
                    <div key={item.id} className={`p-5 flex items-start justify-between gap-4 ${item.read_at ? '' : 'bg-indigo-50/25'}`}>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#1E3A8A]">{NOTIFICATION_EVENTS[item.event]}</p>
                        <h2 className="text-sm font-semibold text-slate-900 mt-1">{item.customer_name} · <span className="font-mono text-xs">{item.reference}</span></h2>
                        <p className="text-sm text-slate-600 mt-1 break-words">{item.body}</p>
                        <p className="text-xs text-slate-500 mt-1.5 flex flex-wrap gap-x-3">
                          {formatRelative(item.created_at)}
                          {item.deliveries.map((delivery) => {
                            const [label, color] = DELIVERY[delivery.status];
                            return <span key={delivery.channel} className={color}>{CHANNELS[delivery.channel]}: {label}</span>;
                          })}
                        </p>
                      </div>
                      {!item.read_at && <Button size="sm" variant="ghost" onClick={() => read.mutate({ path: `notifications/${item.id}/read/` })}>Mark read</Button>}
                    </div>
                  ))}
                </div>
                <Pagination page={page} totalPages={Math.ceil(data.count / PAGE_SIZE)} totalItems={data.count} pageSize={PAGE_SIZE} onPageChange={setPage} />
              </div>
            )}
          </QueryState>
        </div>
        {isOwner && <Templates />}
      </div>
    </div>
  );
}

function Templates() {
  const templates = useManage('message-templates/').data;
  const [event, setEvent] = useState('BOOKING_CONFIRMED');
  const current = templates?.find((item) => item.event === event);
  return (
    <aside className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/90 p-6 space-y-4">
      <div>
        <h2 className="text-base font-semibold text-slate-900">Message texts</h2>
        <p className="text-xs text-slate-500 mt-1">Email and in-app messages are real. SMS and WhatsApp are only simulated until a provider is connected.</p>
      </div>
      <Select label="Message" value={event} onChange={(e) => setEvent(e.target.value)}>
        {Object.entries(NOTIFICATION_EVENTS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </Select>
      {current && <TemplateForm key={`${event}${current.body}`} template={current} />}
    </aside>
  );
}

function TemplateForm({ template }) {
  const { addToast } = useToast();
  const [body, setBody] = useState(template.body);
  const save = useManageAction({ inline: true });
  const path = `message-templates/${template.event}/`;
  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate({ method: 'put', path, body: { body } }, { onSuccess: () => addToast({ title: 'Text saved', tone: 'success' }) });
      }}
    >
      <Textarea label="Text" rows={5} required value={body} onChange={(e) => setBody(e.target.value)} hint={`You can use: ${template.variables.map((name) => `{${name}}`).join(' ')}`} error={save.isError ? errorText(save.error) : ''} />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={body === template.body} loading={save.isPending}><Save className="h-3.5 w-3.5" /> Save text</Button>
        {!template.is_default && (
          <Button size="sm" variant="ghost" disabled={save.isPending} onClick={() => save.mutate({ method: 'delete', path })}><RotateCcw className="h-3.5 w-3.5" /> Use the standard text</Button>
        )}
      </div>
    </form>
  );
}
