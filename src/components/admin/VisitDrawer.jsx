import { useState } from 'react';
import { Link } from 'react-router-dom';
import { QrCode } from 'lucide-react';
import { errorText } from '../../api/errors.ts';
import { useManage, useManageAction, useWorkspace } from '../../api/workspace.ts';
import { useToast } from '../../context/ToastContext';
import { dateIn, formatDateTime, formatDuration, formatMoney, formatTime, formatVisitTime, trackingPath } from '../../utils/formatters';
import { SlotPicker } from '../shared/SlotPicker';
import { SourceLabel } from '../shared/SourceLabel';
import { TrackingQRModal } from '../shared/TrackingQRModal';
import { VisitStatus } from '../shared/VisitStatus';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';
import { Select, Textarea } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { useOffers } from './WalkInModal';

/** Details of one visit with the actions that fit its status. Used by the table and the calendar. */
export function VisitDrawer({ visit: listed, onClose }) {
  const { timezone, currency, name, isFrontDesk } = useWorkspace();
  const { addToast } = useToast();
  const [dialog, setDialog] = useState(null);
  const act = useManageAction();
  // The row in the list may be old after an action, so read the visit itself.
  const fresh = useManage(`appointments/${listed?.reference}/`, { enabled: Boolean(listed) });
  if (!listed) return null;
  const visit = fresh.data ?? listed;
  const booked = ['PENDING', 'CONFIRMED'].includes(visit.status);
  const canCancel = booked || ['CHECKED_IN', 'SKIPPED'].includes(visit.status);
  const isToday = visit.date === dateIn(Date.now(), timezone);

  const run = (path, title) => act.mutate({ path }, { onSuccess: () => addToast({ title, tone: 'success' }) });

  const facts = [
    ['Customer', visit.customer_name],
    ...(visit.customer ? [['Contact', [visit.customer.phone, visit.customer.email].filter(Boolean).join(' · ')]] : []),
    ['Service', visit.service.name],
    ['Staff', visit.professional.display_name],
    ['When', formatVisitTime(visit, timezone)],
    ['Duration', formatDuration(visit.duration_minutes)],
    ['Price', formatMoney(visit.price, currency)],
    ...[['Checked in', visit.checked_in_at], ['Called', visit.called_at], ['Service started', visit.service_started_at], ['Finished', visit.finished_at]]
      .filter(([, value]) => value)
      .map(([label, value]) => [label, formatTime(value, timezone)]),
    ...(visit.is_priority ? [['Priority', visit.priority_reason]] : []),
    ...(visit.cancel_reason ? [['Reason', visit.cancel_reason]] : []),
  ];

  return (
    <>
      <Drawer
        open
        onClose={onClose}
        title={`${visit.token} · ${visit.customer_name}`}
        subtitle={visit.reference}
        footer={
          isFrontDesk && canCancel && (
            <>
              <Button variant="dangerOutline" onClick={() => setDialog('cancel')}>Cancel</Button>
              {booked && <Button variant="secondary" onClick={() => setDialog('move')}>Reschedule</Button>}
            </>
          )
        }
      >
        <div className="space-y-5 text-sm">
          <div className="flex items-center justify-between gap-2">
            <VisitStatus status={visit.status} />
            <SourceLabel source={visit.source} full />
          </div>

          {isFrontDesk && visit.status === 'PENDING' && (
            <div className="flex gap-2">
              <Button className="flex-1" loading={act.isPending} onClick={() => run(`appointments/${visit.reference}/confirm/`, 'Booking confirmed')}>Confirm</Button>
              <Button className="flex-1" variant="dangerOutline" onClick={() => setDialog('reject')}>Reject</Button>
            </div>
          )}
          {isFrontDesk && visit.status === 'CONFIRMED' && isToday && (
            <Button
              className="w-full"
              loading={act.isPending}
              onClick={() =>
                act.mutate(
                  { path: 'queue/check-in/', body: { reference: visit.reference } },
                  { onSuccess: () => addToast({ title: `${visit.token} is checked in`, tone: 'success' }) }
                )
              }
            >
              Check in
            </Button>
          )}
          {visit.tracking_url && (
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm" variant="secondary" onClick={() => setDialog('qr')}>
                <QrCode className="h-3.5 w-3.5" />
                Show QR &amp; link
              </Button>
              <Link to={trackingPath(visit.tracking_url)} className="text-xs font-medium text-[#1E3A8A] hover:underline">Open tracker →</Link>
            </div>
          )}

          <dl className="divide-y divide-slate-100">
            {facts.map(([label, value]) => (
              <div key={label} className="py-3 flex justify-between gap-4">
                <dt className="text-slate-500 shrink-0">{label}</dt>
                <dd className="font-medium text-slate-900 text-right tabular-nums break-words min-w-0">{value || '—'}</dd>
              </div>
            ))}
          </dl>
          {visit.notes && (
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">Notes</p>
              <p className="text-slate-700 rounded-xl bg-slate-50 p-3 whitespace-pre-wrap">{visit.notes}</p>
            </div>
          )}
        </div>
      </Drawer>

      {(dialog === 'cancel' || dialog === 'reject') && <EndVisit visit={visit} action={dialog} onClose={() => setDialog(null)} />}
      {dialog === 'move' && <MoveVisit visit={visit} onClose={() => setDialog(null)} />}
      <TrackingQRModal visit={dialog === 'qr' ? visit : null} onClose={() => setDialog(null)} businessName={name} />
    </>
  );
}

export function EndVisit({ visit, action, onClose }) {
  const [reason, setReason] = useState('');
  const { addToast } = useToast();
  const send = useManageAction({ inline: true });
  const cancelling = action === 'cancel';
  return (
    <Modal
      open
      size="sm"
      onClose={onClose}
      title={cancelling ? `Cancel ${visit.token}?` : `Reject ${visit.token}?`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Keep it</Button>
          <Button
            variant="danger"
            loading={send.isPending}
            onClick={() =>
              send.mutate(
                { path: `appointments/${visit.reference}/${action}/`, body: { reason } },
                { onSuccess: () => { addToast({ title: cancelling ? 'Booking cancelled' : 'Booking rejected', tone: 'info' }); onClose(); } }
              )
            }
          >
            {cancelling ? 'Cancel booking' : 'Reject booking'}
          </Button>
        </>
      }
    >
      <Textarea label="Reason" value={reason} maxLength={200} onChange={(event) => setReason(event.target.value)} hint="The customer can see this reason." error={send.isError ? errorText(send.error) : ''} />
    </Modal>
  );
}

function MoveVisit({ visit, onClose }) {
  const { slug, timezone } = useWorkspace();
  const { addToast } = useToast();
  const { eligible } = useOffers(visit.service.id);
  const settings = useManage('settings/').data;
  const [professional, setProfessional] = useState(visit.professional.id);
  const [date, setDate] = useState(dateIn(visit.starts_at, timezone));
  const [time, setTime] = useState('');
  const move = useManageAction();

  const save = () =>
    move.mutate(
      { path: `appointments/${visit.reference}/reschedule/`, body: { starts_at: time, professional } },
      {
        onSuccess: (moved) => {
          addToast({ title: `Moved to ${formatDateTime(moved.starts_at, timezone)}`, description: `Token ${moved.token}`, tone: 'success' });
          onClose();
        },
        onError: () => setTime(''),
      }
    );

  return (
    <Modal
      open
      size="lg"
      onClose={onClose}
      title={`Reschedule ${visit.customer_name}`}
      description={`Now: ${formatVisitTime(visit, timezone)}. Another day gives a new token.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button disabled={!time} loading={move.isPending} onClick={save}>Save new time</Button>
        </>
      }
    >
      <div className="space-y-5">
        <Select label="Staff member" value={professional} onChange={(event) => { setProfessional(Number(event.target.value)); setTime(''); }}>
          {eligible.map((item) => <option key={item.id} value={item.id}>{item.display_name}</option>)}
        </Select>
        <SlotPicker reception slug={slug} service={visit.service.id} professional={professional} timezone={timezone} maxDays={settings?.max_advance_days} date={date} onDate={(next) => { setDate(next); setTime(''); }} value={time} onChange={setTime} />
      </div>
    </Modal>
  );
}
