import { useState, useEffect } from 'react';
import { RotateCcw } from 'lucide-react';
import { useNexTurn } from '../../context/NexTurnContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

export function SettingsPage() {
  const {
    state,
    activeBusiness,
    updateBusiness,
    updateDemoPreferences,
    resetDemoData,
  } = useNexTurn();
  const { addToast } = useToast();

  const [queueRules, setQueueRules] = useState(null);
  const [bookingRules, setBookingRules] = useState(null);
  const [notifPrefs, setNotifPrefs] = useState(null);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    if (activeBusiness) {
      setQueueRules({ ...activeBusiness.queueRules });
      setBookingRules({ ...activeBusiness.bookingRules });
      setNotifPrefs({ ...activeBusiness.notificationPrefs });
    }
  }, [activeBusiness]);

  if (!activeBusiness || !queueRules || !bookingRules || !notifPrefs) return null;

  const handleSave = (e) => {
    e.preventDefault();
    updateBusiness(activeBusiness.id, {
      queueRules: {
        ...queueRules,
        avgServiceBufferMin: Number(queueRules.avgServiceBufferMin) || 0,
        autoSkipGraceMin: Number(queueRules.autoSkipGraceMin) || 5,
      },
      bookingRules: {
        ...bookingRules,
        minLeadTimeMin: Number(bookingRules.minLeadTimeMin) || 0,
        cancellationWindowHours: Number(bookingRules.cancellationWindowHours) || 0,
        maxAdvanceDays: Number(bookingRules.maxAdvanceDays) || 14,
      },
      notificationPrefs: {
        ...notifPrefs,
        turnApproachingCount: Number(notifPrefs.turnApproachingCount) || 1,
      },
    });
    addToast({ title: 'Settings saved', tone: 'success' });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Queue behavior, booking policies, notification rules, and demo state controls.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Queue settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Buffer between tokens (minutes)"
              type="number"
              min={0}
              value={queueRules.avgServiceBufferMin}
              onChange={(e) => setQueueRules({ ...queueRules, avgServiceBufferMin: e.target.value })}
            />
            <Input
              label="Auto-skip grace period (minutes)"
              type="number"
              min={1}
              value={queueRules.autoSkipGraceMin}
              onChange={(e) => setQueueRules({ ...queueRules, autoSkipGraceMin: e.target.value })}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(queueRules.allowPriorityHandling)}
              onChange={(e) => setQueueRules({ ...queueRules, allowPriorityHandling: e.target.checked })}
              className="h-4 w-4 accent-[#1E3A8A]"
            />
            Allow authorized front-desk priority handling
          </label>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Booking rules</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Min. lead time (min)"
              type="number"
              min={0}
              value={bookingRules.minLeadTimeMin}
              onChange={(e) => setBookingRules({ ...bookingRules, minLeadTimeMin: e.target.value })}
            />
            <Input
              label="Cancel window (hrs)"
              type="number"
              min={0}
              value={bookingRules.cancellationWindowHours}
              onChange={(e) => setBookingRules({ ...bookingRules, cancellationWindowHours: e.target.value })}
            />
            <Input
              label="Max advance days"
              type="number"
              min={1}
              value={bookingRules.maxAdvanceDays}
              onChange={(e) => setBookingRules({ ...bookingRules, maxAdvanceDays: e.target.value })}
            />
          </div>
          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(bookingRules.allowWalkIns)}
                onChange={(e) => setBookingRules({ ...bookingRules, allowWalkIns: e.target.checked })}
                className="h-4 w-4 accent-[#1E3A8A]"
              />
              Allow walk-in queue tokens
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(bookingRules.autoConfirm)}
                onChange={(e) => setBookingRules({ ...bookingRules, autoConfirm: e.target.checked })}
                className="h-4 w-4 accent-[#1E3A8A]"
              />
              Auto-confirm online bookings
            </label>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Notification rules</h2>
          <Input
            label="Send “turn approaching” alert when N tokens ahead"
            type="number"
            min={1}
            max={5}
            value={notifPrefs.turnApproachingCount}
            onChange={(e) => setNotifPrefs({ ...notifPrefs, turnApproachingCount: e.target.value })}
          />
          <p className="text-xs text-slate-500">
            In-app notifications are active. SMS, WhatsApp, and Web Push connect via backend webhooks in production.
          </p>
        </div>

        <div className="flex justify-end">
          <Button type="submit" size="lg">Save all settings</Button>
        </div>
      </form>

      {/* Regional Format (Read-only) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Regional format</h2>
          <p className="mt-1 text-xs text-slate-500">
            Standard display settings configured for operations across Pakistan.
          </p>
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Language</dt>
            <dd className="mt-0.5 font-medium text-slate-900">English</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Currency</dt>
            <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">PKR (Rs. 1,500)</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Time zone</dt>
            <dd className="mt-0.5 font-medium text-slate-900">PKT (UTC+5)</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Date format</dt>
            <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">DD-MM-YYYY</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Time format</dt>
            <dd className="mt-0.5 font-medium text-slate-900">12-hour clock (AM/PM)</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Phone format</dt>
            <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">+92 3XX XXXXXXX</dd>
          </div>
        </dl>
      </div>

      {/* Demo Controls */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Demo simulation & data</h2>
        <label className="flex items-center justify-between gap-4 text-sm text-slate-700 cursor-pointer">
          <span>
            Auto-advance active queue in demo mode
            <span className="block text-xs text-slate-500">
              Deterministically steps tokens forward every {state.demoPreferences?.tickSeconds || 18} seconds.
            </span>
          </span>
          <input
            type="checkbox"
            checked={Boolean(state.demoPreferences?.simulationEnabled)}
            onChange={(e) => {
              updateDemoPreferences({ simulationEnabled: e.target.checked });
              addToast({
                title: e.target.checked ? 'Auto-simulation enabled' : 'Auto-simulation paused',
                tone: 'info',
              });
            }}
            className="h-4 w-4 accent-[#1E3A8A]"
          />
        </label>

        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-slate-900">Reset demo data</p>
            <p className="text-xs text-slate-500">Restore original seed businesses, bookings, queues, and notifications.</p>
          </div>
          <Button variant="dangerOutline" size="sm" onClick={() => setResetOpen(true)}>
            <RotateCcw className="h-4 w-4" />
            Reset demo data
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset all demo data?"
        message="This clears your localStorage changes and restores the default NexTurn sample records across both portals."
        confirmLabel="Reset data"
        variant="danger"
        onConfirm={() => {
          resetDemoData();
          addToast({ title: 'Demo data restored', tone: 'success' });
        }}
      />
    </div>
  );
}
