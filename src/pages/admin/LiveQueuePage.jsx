import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, ArrowRightLeft, BellRing, CheckCircle2, Flag, Pause, Play, QrCode, RotateCcw, ScanLine,
  SkipForward, Square, UserPlus, X,
} from 'lucide-react';
import { errorText } from '../../api/errors.ts';
import { useConsole, useManage, useManageAction, useWorkspace } from '../../api/workspace.ts';
import { useToast } from '../../context/ToastContext';
import { QueryState } from '../../components/feedback/ApiFeedback';
import { SourceLabel } from '../../components/shared/SourceLabel';
import { TrackingQRModal } from '../../components/shared/TrackingQRModal';
import { VisitStatus } from '../../components/shared/VisitStatus';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input, Select } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { StatusText } from '../../components/ui/StatusText';
import { QUEUE_STATES } from '../../utils/constants';
import { formatDate, formatTime, formatWait, minutesSince } from '../../utils/formatters';
import { EndVisit } from '../../components/admin/VisitDrawer';
import { useOffers } from '../../components/admin/WalkInModal';

const CARD = 'rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]';

/** Reads the board every 10 seconds. Each professional has their own line. */
export function LiveQueuePage() {
  const query = useManage('queue/', { live: true });
  return <QueryState query={query}>{(board) => <Board board={board} offline={query.isError} />}</QueryState>;
}

function Board({ board, offline }) {
  const { name, timezone, isFrontDesk } = useWorkspace();
  const { addToast } = useToast();
  const setWalkInOpen = useConsole((state) => state.setWalkInOpen);
  const action = useManageAction();
  const [dialog, setDialog] = useState(null);
  const [source, setSource] = useState('all');
  const { queue, counts } = board;
  const state = QUEUE_STATES[queue.state];

  const run = (path, title, body) =>
    action.mutate({ path: `queue/${path}/`, body }, { onSuccess: () => addToast({ title, tone: 'success' }) });
  const confirm = (path, title, message, confirmLabel, body) =>
    setDialog({
      type: 'confirm', title, message, confirmLabel,
      run: () => action.mutateAsync({ path: `queue/${path}/`, body }).then(() => addToast({ title: `${confirmLabel}: done`, tone: 'info' })),
    });
  const tools = { run, confirm, open: (type, visit) => setDialog({ type, visit }), busy: action.isPending, isFrontDesk };

  const waiting = board.waiting.filter((visit) => source === 'all' || (source === 'WALK_IN') === (visit.source === 'WALK_IN'));

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-end xl:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Live queue</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
            <StatusText status={queue.state} label={state.label} tone={state.tone} />
            <span>{name} · {formatDate(queue.date)}</span>
            <span className={offline ? 'text-rose-600 font-medium' : 'text-slate-400'}>
              {offline ? 'Connection lost, trying again...' : 'Updates every 10 seconds'}
            </span>
          </div>
        </div>
        {isFrontDesk && (
          <div className="flex flex-wrap items-center gap-2">
            {queue.state === 'OPEN' && (
              <Button variant="secondary" size="sm" disabled={action.isPending} onClick={() => run('pause', 'Queue paused')}><Pause className="h-4 w-4" /> Pause</Button>
            )}
            {queue.state === 'PAUSED' && (
              <Button size="sm" disabled={action.isPending} onClick={() => run('resume', 'Queue resumed')}><Play className="h-4 w-4" /> Resume queue</Button>
            )}
            {['NOT_STARTED', 'CLOSED'].includes(queue.state) && (
              <Button size="sm" disabled={action.isPending} onClick={() => run('start', 'Queue started')}><Play className="h-4 w-4" /> {queue.state === 'CLOSED' ? 'Open again' : 'Start queue'}</Button>
            )}
            {['OPEN', 'PAUSED'].includes(queue.state) && (
              <Button variant="secondary" size="sm" onClick={() => confirm('close', 'Close the queue for today?', 'Nobody can join or check in afterwards.', 'Close queue')}><Square className="h-4 w-4" /> Close</Button>
            )}
            <Button variant="secondary" size="sm" onClick={() => setDialog({ type: 'delay' })}><AlertTriangle className="h-4 w-4" /> Delay</Button>
            <Button variant="secondary" size="sm" onClick={() => setDialog({ type: 'checkIn' })}><ScanLine className="h-4 w-4" /> Check in</Button>
            <Button variant="secondary" size="sm" onClick={() => setWalkInOpen(true)}><UserPlus className="h-4 w-4" /> Add walk-in</Button>
          </div>
        )}
      </div>

      {queue.delay_minutes > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-amber-900">
          <p><strong>Running {queue.delay_minutes} minutes late.</strong> {queue.delay_message} <span className="text-xs opacity-75">Posted {formatTime(queue.delay_posted_at, timezone)}</span></p>
          {isFrontDesk && <Button size="sm" variant="secondary" onClick={() => run('delay', 'Delay removed', { minutes: 0 })}>Remove notice</Button>}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ['Waiting now', counts.waiting, `${counts.waiting_booked} booked · ${counts.waiting_walk_in} walk-in`],
          ['Expected', counts.expected, 'Booked, not here yet'],
          ['Completed today', counts.completed, 'Finished visits'],
          ['Skipped / No-show', `${counts.skipped} / ${counts.no_show}`, 'Skipped can be recalled'],
        ].map(([label, value, note]) => (
          <div key={label} className="rounded-2xl bg-white border border-slate-200/90 p-5">
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">{value}</p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">{note}</p>
          </div>
        ))}
      </div>

      {board.lines.length === 0 ? (
        <div className={CARD}>
          <EmptyState title="No staff yet" description={isFrontDesk ? 'Add a staff member first. Each one has their own line.' : 'Your login is not linked to a staff member. Please ask the owner.'} />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {board.lines.map((line) => (
            <Line key={line.professional.id} line={line} current={board.current.find((visit) => visit.professional.id === line.professional.id)} queueOpen={queue.state === 'OPEN'} tools={tools} />
          ))}
        </div>
      )}

      <div className={CARD}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Waiting</h2>
            <p className="text-xs text-slate-500 mt-0.5">In the order they will be called, for each staff member.</p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start">
            {[['all', `All (${counts.waiting})`], ['BOOKED', `Booked (${counts.waiting_booked})`], ['WALK_IN', `Walk-in (${counts.waiting_walk_in})`]].map(([id, label]) => (
              <button key={id} type="button" aria-pressed={source === id} onClick={() => setSource(id)} className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap tabular-nums ${source === id ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]' : 'text-slate-600 hover:text-slate-900'}`}>{label}</button>
            ))}
          </div>
        </div>
        {waiting.length === 0 ? (
          <EmptyState title="Nobody is waiting" description="Check in a booked customer or add a walk-in." />
        ) : (
          <WaitingTable visits={waiting} tools={tools} />
        )}
      </div>

      {board.skipped.length > 0 && (
        <VisitList title="Skipped" visits={board.skipped}>
          {(visit) => (
            <>
              <Button size="sm" variant="secondary" disabled={action.isPending} onClick={() => run(`${visit.reference}/recall`, `${visit.token} recalled`)}><RotateCcw className="h-3.5 w-3.5" /> Recall</Button>
              <NoShowButton visit={visit} confirm={confirm} />
            </>
          )}
        </VisitList>
      )}

      {board.expected.length > 0 && (
        <VisitList title="Expected today" visits={board.expected} timezone={timezone}>
          {(visit) => isFrontDesk && (
            <>
              {visit.status === 'PENDING' ? (
                <Link to={`/admin/appointments?search=${visit.reference}`} className="text-xs font-semibold text-[#1E3A8A] hover:underline">Confirm first</Link>
              ) : (
                <Button size="sm" variant="secondary" disabled={action.isPending} onClick={() => run('check-in', `${visit.token} is checked in`, { reference: visit.reference })}><CheckCircle2 className="h-3.5 w-3.5" /> Check in</Button>
              )}
              {visit.status === 'CONFIRMED' && new Date(visit.starts_at) < Date.now() && <NoShowButton visit={visit} confirm={confirm} />}
            </>
          )}
        </VisitList>
      )}

      <TrackingQRModal visit={dialog?.type === 'qr' ? dialog.visit : null} onClose={() => setDialog(null)} businessName={name} />
      {dialog?.type === 'delay' && <DelayModal queue={queue} onClose={() => setDialog(null)} />}
      {dialog?.type === 'checkIn' && <CheckInModal onClose={() => setDialog(null)} />}
      {dialog?.type === 'priority' && <PriorityModal visit={dialog.visit} onClose={() => setDialog(null)} />}
      {dialog?.type === 'cancel' && <EndVisit visit={dialog.visit} action="cancel" onClose={() => setDialog(null)} />}
      {dialog?.type === 'transfer' && <TransferModal visit={dialog.visit} onClose={() => setDialog(null)} />}
      <ConfirmDialog open={dialog?.type === 'confirm'} onClose={() => setDialog(null)} title={dialog?.title} message={dialog?.message} confirmLabel={dialog?.confirmLabel} onConfirm={dialog?.run} />
    </div>
  );
}

function NoShowButton({ visit, confirm }) {
  return (
    <Button size="sm" variant="dangerOutline" onClick={() => confirm(`${visit.reference}/no-show`, `Mark ${visit.token} as no-show?`, `${visit.customer_name} did not come. This ends the visit.`, 'No-show', {})}>
      No show
    </Button>
  );
}

function Line({ line, current, queueOpen, tools }) {
  const { professional, waiting, next_wait } = line;
  const called = current?.status === 'CALLED';
  return (
    <section className="rounded-3xl bg-[#0A1120] bg-navy-grid border border-white/10 text-white p-6 flex flex-col justify-between gap-5" aria-label={`Line of ${professional.display_name}`}>
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">{professional.display_name}</h2>
            <p className="text-xs text-slate-400">{professional.title}</p>
          </div>
          <p className="text-xs text-slate-300 text-right tabular-nums">{waiting} waiting<span className="block text-slate-400">New arrival: {formatWait(next_wait)}</span></p>
        </div>
        {current ? (
          <div className="mt-5">
            <div className="flex items-center gap-3 text-xs">
              <span className="font-semibold text-emerald-300">{called ? 'Called' : 'In service'}</span>
              <SourceLabel source={current.source} className="!text-indigo-200" />
              {current.is_priority && <span className="text-amber-300 font-semibold">Priority</span>}
            </div>
            <p className="mt-1 font-mono text-5xl font-bold tracking-tight tabular-nums">{current.token}</p>
            <p className="mt-2 text-lg font-semibold">{current.customer_name}</p>
            <p className="text-sm text-slate-300">
              {[current.service.name, current.customer?.phone].filter(Boolean).join(' · ')}
            </p>
            <p className="text-xs text-slate-400 mt-1 tabular-nums">
              {called ? `Called ${minutesSince(current.called_at)} min ago` : `Started ${minutesSince(current.service_started_at)} min ago`}
            </p>
            {current.notes && <p className="mt-2 text-xs text-slate-200 rounded-lg bg-white/10 p-2.5">{current.notes}</p>}
          </div>
        ) : (
          <p className="mt-6 text-lg text-slate-300">Nobody is being served.</p>
        )}
      </div>
      <div className="flex flex-wrap gap-2 pt-4 border-t border-white/10">
        {!current && (
          <Button variant="indigo" size="sm" disabled={!queueOpen || waiting === 0 || tools.busy} onClick={() => tools.run('call-next', 'Next customer called', { professional: professional.id })}>
            <BellRing className="h-3.5 w-3.5" /> Call next
          </Button>
        )}
        {called && (
          <>
            <Button variant="indigo" size="sm" disabled={tools.busy} onClick={() => tools.run(`${current.reference}/start`, `${current.token} is in service`)}><Play className="h-3.5 w-3.5" /> Start service</Button>
            <Button variant="secondary" size="sm" disabled={tools.busy} onClick={() => tools.run(`${current.reference}/recall`, `${current.token} called again`)}><RotateCcw className="h-3.5 w-3.5" /> Call again</Button>
            <Button variant="secondary" size="sm" disabled={tools.busy} onClick={() => tools.run(`${current.reference}/skip`, `${current.token} skipped`, {})}><SkipForward className="h-3.5 w-3.5" /> Skip</Button>
            <NoShowButton visit={current} confirm={tools.confirm} />
          </>
        )}
        {current && !called && (
          <Button variant="indigo" size="sm" disabled={tools.busy} onClick={() => tools.run(`${current.reference}/complete`, `${current.token} completed`)}><CheckCircle2 className="h-3.5 w-3.5" /> Complete</Button>
        )}
      </div>
    </section>
  );
}

function WaitingTable({ visits, tools }) {
  return (
    <div className="overflow-x-auto -mx-6 px-6">
      <table className="w-full min-w-[820px] border-collapse text-left">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
            {['Token', 'Customer', 'Source', 'Service / Staff', 'Here since', 'Ahead', 'Est. wait', ''].map((label) => <th key={label} scope="col" className="py-3 pl-3 pr-2">{label}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-sm">
          {visits.map((visit) => (
            <tr key={visit.reference} className="hover:bg-slate-50/80">
              <td className="py-3.5 pl-3 pr-2 whitespace-nowrap">
                <span className="font-mono font-bold text-[#1E3A8A] tabular-nums">{visit.token}</span>
                {visit.is_priority && <span className="block text-[11px] font-semibold text-amber-700" title={visit.priority_reason}>Priority</span>}
              </td>
              <td className="py-3.5 pl-3 pr-2 font-medium text-slate-900">
                {visit.customer_name}
                <span className="block text-xs font-normal text-slate-500 tabular-nums">{visit.customer?.phone}</span>
              </td>
              <td className="py-3.5 pl-3 pr-2"><SourceLabel source={visit.source} /></td>
              <td className="py-3.5 pl-3 pr-2">
                {visit.service.name}
                <span className="block text-xs text-slate-500">{visit.professional.display_name}</span>
              </td>
              <td className="py-3.5 pl-3 pr-2 tabular-nums">{minutesSince(visit.checked_in_at)} min</td>
              <td className="py-3.5 pl-3 pr-2 tabular-nums">{visit.people_ahead ?? '—'}</td>
              <td className="py-3.5 pl-3 pr-2 tabular-nums whitespace-nowrap">{formatWait(visit.wait)}</td>
              <td className="py-3.5 pl-3 pr-2 text-right whitespace-nowrap">
                {tools.isFrontDesk && (
                  <span className="inline-flex items-center gap-1">
                    <Button size="icon" variant="ghost" title="QR code and link" aria-label={`QR code for ${visit.token}`} onClick={() => tools.open('qr', visit)}><QrCode className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" title="Priority" aria-label={`Priority for ${visit.token}`} onClick={() => tools.open('priority', visit)}><Flag className={`h-4 w-4 ${visit.is_priority ? 'text-amber-600 fill-amber-600' : ''}`} /></Button>
                    <Button size="icon" variant="ghost" title="Move to another staff member" aria-label={`Move ${visit.token}`} onClick={() => tools.open('transfer', visit)}><ArrowRightLeft className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" title="Cancel (customer left)" aria-label={`Cancel ${visit.token}`} onClick={() => tools.open('cancel', visit)}><X className="h-4 w-4 text-rose-600" /></Button>
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function VisitList({ title, visits, timezone, children }) {
  return (
    <div className={CARD}>
      <h2 className="text-base font-semibold text-slate-900 mb-2">{title} ({visits.length})</h2>
      <ul className="divide-y divide-slate-100">
        {visits.map((visit) => (
          <li key={visit.reference} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
            <span>
              <span className="font-mono font-bold text-slate-900 mr-2 tabular-nums">{visit.token}</span>
              {visit.customer_name}
              <span className="block text-xs text-slate-500 tabular-nums">
                {[timezone && formatTime(visit.starts_at, timezone), visit.service.name, visit.professional.display_name].filter(Boolean).join(' · ')}
              </span>
            </span>
            <span className="flex items-center gap-3"><VisitStatus status={visit.status} />{children(visit)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A small form in a modal that sends one queue action and closes when the server accepts it. */
function ActionModal({ title, description, submitLabel, path, body, success, disabled, onClose, children }) {
  const { addToast } = useToast();
  const send = useManageAction({ inline: true });
  const submit = (event) => {
    event.preventDefault();
    send.mutate({ path: `queue/${path}/`, body }, { onSuccess: (data) => { addToast({ title: success(data), tone: 'success' }); onClose(); } });
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="queue-action" disabled={disabled} loading={send.isPending}>{submitLabel}</Button>
        </>
      }
    >
      <form id="queue-action" onSubmit={submit} className="space-y-4">
        {children}
        {send.isError && <p role="alert" className="text-sm text-rose-600">{errorText(send.error)}</p>}
      </form>
    </Modal>
  );
}

function DelayModal({ queue, onClose }) {
  const [minutes, setMinutes] = useState(queue.delay_minutes || 10);
  const [message, setMessage] = useState(queue.delay_message);
  return (
    <ActionModal title="Post a delay" description="Customers see it on their tracker, and waiting times include it." submitLabel="Post delay" path="delay" body={{ minutes: Number(minutes), message }} success={() => 'Delay posted'} onClose={onClose}>
      <Input label="Minutes late" type="number" min={1} max={480} required value={minutes} onChange={(event) => setMinutes(event.target.value)} />
      <Input label="Message (optional)" maxLength={200} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="The doctor is running late." />
    </ActionModal>
  );
}

/** A QR scanner works like a keyboard: it types the link into this field and presses Enter. */
function CheckInModal({ onClose }) {
  const [value, setValue] = useState('');
  const text = value.trim();
  const isReference = /^[a-z]{1,4}-[a-z0-9]{6}$/i.test(text);
  const body = isReference ? { reference: text.toUpperCase() } : { secret: text };
  return (
    <ActionModal title="Check in a customer" description="Scan the customer's QR code, or type the booking reference." submitLabel="Check in" path="check-in" body={body} disabled={!text} success={(visit) => `${visit.token} is checked in`} onClose={onClose}>
      <Input label="QR code link or booking reference" autoFocus required value={value} onChange={(event) => setValue(event.target.value)} />
    </ActionModal>
  );
}

function PriorityModal({ visit, onClose }) {
  const [reason, setReason] = useState('');
  const next = !visit.is_priority;
  return (
    <ActionModal title={next ? `Give ${visit.token} priority` : `Remove priority of ${visit.token}`} description={visit.is_priority ? `Current reason: ${visit.priority_reason}` : 'They move ahead of customers without priority.'} submitLabel="Save" path={`${visit.reference}/priority`} body={{ is_priority: next, reason }} success={() => (next ? 'Priority given' : 'Priority removed')} onClose={onClose}>
      <Input label="Reason" required maxLength={200} value={reason} onChange={(event) => setReason(event.target.value)} hint="Saved in the activity log." />
    </ActionModal>
  );
}

function TransferModal({ visit, onClose }) {
  const { eligible } = useOffers(visit.service.id);
  const [professional, setProfessional] = useState('');
  const [reason, setReason] = useState('');
  const others = eligible.filter((person) => person.id !== visit.professional.id);
  return (
    <ActionModal title={`Move ${visit.token} to another line`} description={`Now with ${visit.professional.display_name}. Only staff who offer ${visit.service.name} are shown.`} submitLabel="Move" path={`${visit.reference}/transfer`} body={{ professional: Number(professional), reason }} disabled={!professional} success={() => `${visit.token} moved`} onClose={onClose}>
      <Select label="Staff member" required value={professional} onChange={(event) => setProfessional(event.target.value)}>
        <option value="">{others.length ? 'Choose...' : 'Nobody else offers this service'}</option>
        {others.map((person) => <option key={person.id} value={person.id}>{person.display_name}</option>)}
      </Select>
      <Input label="Reason" required maxLength={200} value={reason} onChange={(event) => setReason(event.target.value)} />
    </ActionModal>
  );
}
