import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  CheckCircle2,
  UserPlus,
  Flag,
  AlertTriangle,
  ExternalLink,
  BellRing,
  QrCode,
} from 'lucide-react';
import { useNexTurn } from '../../context/NexTurnContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { StatusText } from '../../components/ui/StatusText';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Input } from '../../components/ui/Input';
import { EmptyState } from '../../components/ui/EmptyState';
import { SourceLabel } from '../../components/shared/SourceLabel';
import { TrackingQRModal } from '../../components/shared/TrackingQRModal';
import { QUEUE_RUN_STATES, QUEUE_STATUSES } from '../../utils/constants';
import { getMinutesWaiting, formatTimestampTime, formatWaitRange } from '../../utils/formatters';

export function AdminLiveQueuePage() {
  const {
    state,
    activeBusinessId,
    activeBusiness,
    getQueueSummary,
    setQueueRunState,
    callNextToken,
    updateQueueEntryStatus,
    toggleQueuePriority,
    openWalkInModal,
    lastSyncedAt,
  } = useNexTurn();
  const { addToast } = useToast();

  const [sourceFilter, setSourceFilter] = useState('all');
  const [qrItem, setQrItem] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [delayModalOpen, setDelayModalOpen] = useState(false);
  const [delayNote, setDelayNote] = useState('Running ~10 minutes behind schedule.');

  const summary = getQueueSummary(activeBusinessId);
  const runMeta = QUEUE_RUN_STATES[summary.queueState.status] || QUEUE_RUN_STATES.idle;

  const filteredWaiting = summary.waiting.filter((entry) => {
    if (sourceFilter === 'online') return (entry.source || 'online') === 'online';
    if (sourceFilter === 'walk_in') return entry.source === 'walk_in';
    return true;
  });

  const current = summary.activeCurrent;
  const currentService = current ? state.services.find((s) => s.id === current.serviceId) : null;
  const currentStaff = current ? state.staff.find((s) => s.id === current.staffId) : null;

  const handleCallNext = async () => {
    const token = await callNextToken(activeBusinessId);
    if (token) {
      addToast({ title: `Called token ${token}`, description: 'Customer tracker updated instantly.', tone: 'success' });
    } else {
      addToast({ title: 'Queue is empty', description: 'No waiting tokens left to call.', tone: 'info' });
    }
  };

  const openQRForEntry = (entry) => {
    if (!entry) return;
    const svc = state.services.find((s) => s.id === entry.serviceId);
    const stf = state.staff.find((s) => s.id === entry.staffId);
    const apt = state.appointments.find((a) => a.id === entry.appointmentId);
    setQrItem({
      token: entry.token,
      customerName: entry.customerName,
      customerPhone: entry.customerPhone || apt?.customerPhone || '',
      serviceName: svc?.name || '',
      staffName: stf?.name || '',
      businessId: entry.businessId,
      source: entry.source || 'online',
      ref: apt?.ref || '',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Queue Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Live queue control
            </h1>
            <StatusText status={summary.queueState.status} label={runMeta.label} tone={runMeta.tone} className="text-sm font-semibold" />
          </div>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {activeBusiness?.name} · Shared demo state · Synced {formatTimestampTime(lastSyncedAt, true)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {summary.queueState.status === 'active' ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setConfirmState({
                  title: 'Pause live queue?',
                  message: 'Pausing notifies tracking customers that calling is temporarily on hold.',
                  confirmLabel: 'Pause queue',
                  variant: 'primary',
                  action: () => {
                    setQueueRunState(activeBusinessId, 'paused');
                    addToast({ title: 'Queue paused', tone: 'warning' });
                  },
                })
              }
            >
              <Pause className="h-4 w-4" />
              Pause queue
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setQueueRunState(activeBusinessId, 'active');
                addToast({ title: 'Queue active', tone: 'success' });
              }}
            >
              <Play className="h-4 w-4" />
              {summary.queueState.status === 'paused' ? 'Resume queue' : 'Start queue'}
            </Button>
          )}

          <Button variant="secondary" size="sm" onClick={() => setDelayModalOpen(true)}>
            <AlertTriangle className="h-4 w-4" />
            Post delay
          </Button>

          <Button variant="secondary" size="sm" onClick={openWalkInModal}>
            <UserPlus className="h-4 w-4" />
            Add Walk-in Customer
          </Button>

          <Button variant="indigo" size="sm" disabled={summary.waiting.length === 0} onClick={handleCallNext}>
            <BellRing className="h-4 w-4" />
            Call next
          </Button>
        </div>
      </div>

      {/* Currently Serving Hero Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-3xl bg-[#0A1120] bg-navy-grid border border-white/10 text-white p-6 sm:p-8 flex flex-col justify-between shadow-[0_20px_50px_-24px_rgba(10,17,32,0.65)]">
          <div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-slate-300">Currently serving / called</p>
              {current && (
                <Link
                  to={`/queue/${encodeURIComponent(current.token)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-200 hover:text-white transition-colors"
                >
                  Open customer view
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>

            {current ? (
              <div className="mt-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 mb-1.5">
                    <SourceLabel
                      source={current.source || 'online'}
                      full
                      className={current.source === 'walk_in' ? '!text-amber-300' : '!text-indigo-300'}
                    />
                  </div>
                  <p className="font-mono text-5xl sm:text-6xl font-bold tracking-tight tabular-nums">{current.token}</p>
                  <p className="mt-2.5 text-xl font-semibold">{current.customerName}</p>
                  <p className="text-sm text-slate-300 mt-0.5">
                    {currentService?.name || 'Service'}
                    {currentStaff ? ` · ${currentStaff.name}` : ''}
                    {current.customerPhone ? ` · ${current.customerPhone}` : ''}
                  </p>
                </div>
                <div className="sm:text-right text-xs text-slate-300 space-y-1">
                  <p className="capitalize font-semibold text-white">
                    {current.status.replace('_', ' ')}
                  </p>
                  <p className="tabular-nums">Waiting {getMinutesWaiting(current.joinedAt)} min</p>
                  <button
                    type="button"
                    onClick={() => openQRForEntry(current)}
                    className="inline-flex items-center gap-1.5 text-indigo-200 hover:text-white transition-colors pt-1"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Show QR Pass
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-8">
                <p className="text-2xl font-semibold text-white">No active token at desk</p>
                <p className="text-sm text-slate-300 mt-1.5">
                  Click “Call next” to bring the next waiting customer forward.
                </p>
              </div>
            )}
          </div>

          {current && (
            <div className="mt-7 pt-5 border-t border-white/10 flex flex-wrap gap-2">
              {current.status === 'called' && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    updateQueueEntryStatus(current.id, 'in_service');
                    addToast({ title: `${current.token} marked in service`, tone: 'success' });
                  }}
                >
                  <Play className="h-3.5 w-3.5" />
                  Mark in service
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  updateQueueEntryStatus(current.id, 'called');
                  addToast({ title: `Recalled ${current.token}`, tone: 'info' });
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Recall
              </Button>
              <Button
                variant="indigo"
                size="sm"
                onClick={() => {
                  updateQueueEntryStatus(current.id, 'completed');
                  addToast({ title: `Completed ${current.token}`, tone: 'success' });
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Complete
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setConfirmState({
                    title: `Skip token ${current.token}?`,
                    message: `${current.customerName} will move to Skipped and can be recalled later.`,
                    confirmLabel: 'Skip token',
                    variant: 'primary',
                    action: () => {
                      updateQueueEntryStatus(current.id, 'skipped');
                      addToast({ title: `Skipped ${current.token}`, tone: 'warning' });
                    },
                  })
                }
              >
                <SkipForward className="h-3.5 w-3.5" />
                Skip
              </Button>
              <Button
                variant="dangerOutline"
                size="sm"
                onClick={() =>
                  setConfirmState({
                    title: `Mark ${current.token} as no-show?`,
                    message: 'This closes the queue token and updates the linked appointment status.',
                    confirmLabel: 'Mark no-show',
                    variant: 'danger',
                    action: () => {
                      updateQueueEntryStatus(current.id, 'no_show');
                      addToast({ title: `${current.token} marked no-show`, tone: 'info' });
                    },
                  })
                }
              >
                No show
              </Button>
            </div>
          )}
        </div>

        {/* Live Metrics */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs font-medium text-slate-500">Waiting now</p>
            <p className="text-4xl font-bold text-slate-900 tabular-nums">{summary.waiting.length}</p>
            <p className="text-xs text-slate-500 tabular-nums">
              {summary.waitingOnlineCount} online · {summary.waitingWalkInCount} walk-in
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs font-medium text-slate-500">Est. next wait</p>
            <p className="text-2xl font-bold text-[#1E3A8A] tabular-nums">
              {formatWaitRange(summary.nextWaitRange.min, summary.nextWaitRange.max)}
            </p>
            <p className="text-xs text-slate-500">Live estimate range</p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs font-medium text-slate-500">Completed today</p>
            <p className="text-4xl font-bold text-slate-900 tabular-nums">{summary.completed.length}</p>
            <p className="text-xs text-slate-500">Synced with reports</p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs font-medium text-slate-500">Skipped / No-show</p>
            <p className="text-4xl font-bold text-slate-900 tabular-nums">
              {summary.skipped.length + summary.noShow.length}
            </p>
            <p className="text-xs text-slate-500">{summary.skipped.length} recallable</p>
          </div>
        </div>
      </div>

      {/* Unified Waiting List Table */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Unified live queue</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Online bookings and walk-in registrations share one queue. Priority tokens serve ahead.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
            {[
              { id: 'all', label: `All (${summary.waiting.length})` },
              { id: 'online', label: `Online (${summary.waitingOnlineCount})` },
              { id: 'walk_in', label: `Walk-in (${summary.waitingWalkInCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSourceFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all tabular-nums ${
                  sourceFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredWaiting.length === 0 ? (
          <EmptyState
            title={sourceFilter === 'all' ? 'No customers waiting' : `No ${sourceFilter === 'walk_in' ? 'walk-in' : 'online'} customers waiting`}
            description="Register a walk-in visitor or wait for online bookings to check in."
          />
        ) : (
          <div className="overflow-x-auto -mx-6 px-6">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold tracking-[0.02em] text-slate-500">
                  <th className="py-3 pl-3 pr-4 rounded-l-lg">Token</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">Source</th>
                  <th className="py-3 pr-4">Service / Staff</th>
                  <th className="py-3 pr-4">Waiting</th>
                  <th className="py-3 pr-4">Est. wait</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-3 text-right rounded-r-lg">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredWaiting.map((entry) => {
                  const queueIdx = summary.waiting.findIndex((w) => w.id === entry.id);
                  const svc = state.services.find((s) => s.id === entry.serviceId);
                  const stf = state.staff.find((s) => s.id === entry.staffId);
                  const estMin = Math.max(4, Math.max(0, queueIdx) * 14 + summary.nextWaitRange.min);
                  const estMax = estMin + 10;
                  const meta = QUEUE_STATUSES[entry.status] || QUEUE_STATUSES.waiting;

                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 pl-3 pr-4 whitespace-nowrap">
                        <Link
                          to={`/queue/${encodeURIComponent(entry.token)}`}
                          className="font-mono font-bold text-[#1E3A8A] hover:underline tabular-nums"
                        >
                          {entry.token}
                        </Link>
                        {entry.priority && (
                          <span className="block text-[11px] font-semibold text-amber-700 mt-0.5">
                            Priority
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 font-medium text-slate-900">
                        {entry.customerName}
                        {entry.customerPhone && (
                          <span className="block text-xs font-normal text-slate-500 tabular-nums">{entry.customerPhone}</span>
                        )}
                        {entry.priorityReason && (
                          <span className="block text-xs font-normal text-amber-700">{entry.priorityReason}</span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <SourceLabel source={entry.source || 'online'} />
                      </td>
                      <td className="py-3.5 pr-4 text-slate-600">
                        <span className="block text-slate-900 font-medium">{svc?.name || 'Service'}</span>
                        <span className="text-xs text-slate-500">{stf?.name || 'Any staff'}</span>
                      </td>
                      <td className="py-3.5 pr-4 tabular-nums text-slate-700">
                        {getMinutesWaiting(entry.joinedAt)} min
                      </td>
                      <td className="py-3.5 pr-4 tabular-nums text-slate-700">
                        ~{formatWaitRange(estMin, estMax)}
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusText status={entry.status} label={meta.label} tone={meta.tone} />
                      </td>
                      <td className="py-3.5 pr-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              updateQueueEntryStatus(entry.id, 'in_service');
                              addToast({ title: `${entry.token} moved to service`, tone: 'success' });
                            }}
                          >
                            Serve
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            title="Show QR tracking pass"
                            aria-label={`QR pass for ${entry.token}`}
                            onClick={() => openQRForEntry(entry)}
                          >
                            <QrCode className="h-3.5 w-3.5 text-slate-600" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            title={entry.priority ? 'Remove priority' : 'Mark priority'}
                            onClick={() =>
                              toggleQueuePriority(entry.id, 'Authorized front-desk priority')
                            }
                          >
                            <Flag className={`h-3.5 w-3.5 ${entry.priority ? 'text-amber-600 fill-amber-600' : 'text-slate-500'}`} />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setConfirmState({
                                title: `Skip ${entry.token}?`,
                                message: `${entry.customerName} will move to the skipped list.`,
                                confirmLabel: 'Skip',
                                variant: 'primary',
                                action: () => updateQueueEntryStatus(entry.id, 'skipped'),
                              })
                            }
                          >
                            Skip
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Skipped Tokens (Recallable) */}
      {summary.skipped.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <h2 className="text-base font-semibold text-slate-900 mb-3">Skipped tokens</h2>
          <div className="divide-y divide-slate-100">
            {summary.skipped.map((entry) => (
              <div key={entry.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <span className="font-mono font-bold text-slate-900 mr-2 tabular-nums">{entry.token}</span>
                  <span className="text-sm text-slate-700">{entry.customerName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      updateQueueEntryStatus(entry.id, 'waiting');
                      addToast({ title: `${entry.token} returned to waiting queue`, tone: 'info' });
                    }}
                  >
                    Recall to queue
                  </Button>
                  <Button
                    size="sm"
                    variant="dangerOutline"
                    onClick={() => updateQueueEntryStatus(entry.id, 'no_show')}
                  >
                    No show
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tracking QR Pass Modal */}
      <TrackingQRModal
        open={Boolean(qrItem)}
        onClose={() => setQrItem(null)}
        item={qrItem}
        businessName={activeBusiness?.name || ''}
      />

      {/* Delay Notice Modal */}
      <Modal
        open={delayModalOpen}
        onClose={() => setDelayModalOpen(false)}
        title="Post queue delay notice"
        description="Customers tracking tokens will immediately see this notice."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDelayModalOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                setQueueRunState(activeBusinessId, 'delayed', delayNote);
                setDelayModalOpen(false);
                addToast({ title: 'Delay notice published', tone: 'warning' });
              }}
            >
              Publish delay notice
            </Button>
          </>
        }
      >
        <Input
          label="Customer-facing message"
          value={delayNote}
          onChange={(e) => setDelayNote(e.target.value)}
          placeholder="Running ~10 minutes behind schedule."
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        title={confirmState?.title || 'Confirm'}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        variant={confirmState?.variant || 'danger'}
        onConfirm={confirmState?.action}
      />
    </div>
  );
}
