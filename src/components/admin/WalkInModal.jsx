import { useEffect, useMemo, useState } from 'react';
import { UserPlus, CheckCircle2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input, Select, Textarea } from '../ui/Input';
import { TrackingPassCard } from '../shared/TrackingPassCard';
import { useNexTurn } from '../../context/NexTurnContext';
import { useToast } from '../../context/ToastContext';
import { formatDuration, isValidPakistanPhone, formatPakistanPhone } from '../../utils/formatters';
import { PK_PHONE_HINT } from '../../utils/constants';

export function WalkInModal({ open, onClose }) {
  const { state, activeBusiness, activeBusinessId, addWalkInToken } = useNexTurn();
  const { addToast } = useToast();

  const bizServices = useMemo(
    () => state.services.filter((s) => s.businessId === activeBusinessId && s.active !== false),
    [state.services, activeBusinessId]
  );

  const bizStaff = useMemo(
    () => state.staff.filter((s) => s.businessId === activeBusinessId),
    [state.staff, activeBusinessId]
  );

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [staffId, setStaffId] = useState('');
  const [priority, setPriority] = useState(false);
  const [priorityReason, setPriorityReason] = useState('');
  const [notifyChannel, setNotifyChannel] = useState('none');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [createdResult, setCreatedResult] = useState(null);

  useEffect(() => {
    if (!open) return;
    setCreatedResult(null);
    setCustomerName('');
    setCustomerPhone('');
    setPriority(false);
    setPriorityReason('');
    setNotes('');
    setErrors({});
    const firstSrv = bizServices[0]?.id || '';
    setServiceId(firstSrv);
    const matchingStaff = bizStaff.find((st) => (st.serviceIds || []).includes(firstSrv)) || bizStaff[0];
    setStaffId(matchingStaff?.id || '');
    const defaultChannel = activeBusiness?.notificationPrefs?.whatsappDemoEnabled
      ? 'whatsapp'
      : activeBusiness?.notificationPrefs?.smsDemoEnabled
        ? 'sms'
        : 'none';
    setNotifyChannel(defaultChannel);
  }, [open, activeBusinessId]);

  const filteredStaff = useMemo(() => {
    if (!serviceId) return bizStaff;
    const assigned = bizStaff.filter((st) => (st.serviceIds || []).includes(serviceId));
    return assigned.length > 0 ? assigned : bizStaff;
  }, [bizStaff, serviceId]);

  const handleServiceChange = (nextServiceId) => {
    setServiceId(nextServiceId);
    const assigned = bizStaff.filter((st) => (st.serviceIds || []).includes(nextServiceId));
    if (assigned.length > 0 && !assigned.some((st) => st.id === staffId)) {
      setStaffId(assigned[0].id);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (customerName.trim().length < 2) {
      nextErrors.customerName = 'Please enter the customer’s full name.';
    }
    if (!isValidPakistanPhone(customerPhone)) {
      nextErrors.customerPhone = 'Enter a valid Pakistani mobile number (e.g. +92 300 1234567 or 0300-1234567).';
    }
    if (!serviceId) {
      nextErrors.serviceId = 'Please select a service.';
    }
    if (!staffId && filteredStaff.length > 0) {
      nextErrors.staffId = 'Please assign a staff member.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const result = await addWalkInToken({
      businessId: activeBusinessId,
      customerName: customerName.trim(),
      customerPhone: formatPakistanPhone(customerPhone),
      serviceId,
      staffId,
      priority,
      priorityReason: priority ? priorityReason.trim() || 'Front-desk priority' : '',
      notifyChannel,
      notes: notes.trim(),
    });

    if (result?.entry) {
      const srv = bizServices.find((s) => s.id === serviceId);
      const stf = bizStaff.find((s) => s.id === staffId);
      setCreatedResult({
        ...result,
        serviceName: srv?.name || '',
        staffName: stf?.name || '',
      });
      addToast({
        title: `Walk-in token ${result.entry.token} issued`,
        description: `${result.entry.customerName} added to the unified live queue.`,
        tone: 'success',
      });
    }
  };

  const handleAddAnother = () => {
    setCreatedResult(null);
    setCustomerName('');
    setCustomerPhone('');
    setPriority(false);
    setPriorityReason('');
    setNotes('');
    setErrors({});
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={createdResult ? `Walk-in Registered · ${createdResult.entry.token}` : 'Add Walk-in Customer'}
      description={
        createdResult
          ? 'Share this QR code or tracking link so the customer can monitor their turn without an account.'
          : `Register an arriving visitor directly into ${activeBusiness?.name || 'the'} unified live queue.`
      }
      footer={
        createdResult ? (
          <>
            <Button variant="secondary" onClick={handleAddAnother}>
              Register another
            </Button>
            <Button variant="primary" onClick={onClose}>
              Done
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="walk-in-form">
              <UserPlus className="h-4 w-4" />
              Issue token &amp; add to queue
            </Button>
          </>
        )
      }
    >
      {createdResult ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200/80 px-4 py-3 text-sm text-emerald-900">
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
            <span>
              Added to both the <strong>unified live queue</strong> and <strong>appointments log</strong> as a Walk-in visit.
            </span>
          </div>

          <TrackingPassCard
            token={createdResult.entry.token}
            customerName={createdResult.entry.customerName}
            customerPhone={createdResult.entry.customerPhone}
            serviceName={createdResult.serviceName}
            staffName={createdResult.staffName}
            businessId={activeBusinessId}
            businessName={activeBusiness?.name || ''}
            source="walk_in"
            refCode={createdResult.appointment?.ref || ''}
            showChannelActions
            onNavigate={onClose}
          />
        </div>
      ) : (
        <form id="walk-in-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Customer name"
              required
              placeholder="e.g. Usman Tariq"
              value={customerName}
              onChange={(e) => {
                setCustomerName(e.target.value);
                if (errors.customerName) setErrors((p) => ({ ...p, customerName: undefined }));
              }}
              error={errors.customerName}
              autoFocus
            />
            <Input
              label="Mobile number (+92)"
              required
              type="tel"
              inputMode="tel"
              placeholder="+92 300 1234567"
              value={customerPhone}
              onChange={(e) => {
                setCustomerPhone(e.target.value);
                if (errors.customerPhone) setErrors((p) => ({ ...p, customerPhone: undefined }));
              }}
              error={errors.customerPhone}
              hint={`${PK_PHONE_HINT} (SMS/WhatsApp demo alerts)`}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Select
              label="Service"
              required
              value={serviceId}
              onChange={(e) => handleServiceChange(e.target.value)}
              error={errors.serviceId}
            >
              {bizServices.map((srv) => (
                <option key={srv.id} value={srv.id}>
                  {srv.name} ({formatDuration(srv.duration)})
                </option>
              ))}
            </Select>
            <Select
              label="Assigned staff"
              required
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
              error={errors.staffId}
            >
              {filteredStaff.map((stf) => (
                <option key={stf.id} value={stf.id}>
                  {stf.name} — {stf.role}
                  {!stf.available ? ' (Away)' : ''}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Select
              label="Send tracking link via"
              value={notifyChannel}
              onChange={(e) => setNotifyChannel(e.target.value)}
              hint="Simulated demo delivery until backend is connected."
            >
              <option value="none">QR code / print link only</option>
              <option value="sms">SMS (Demo)</option>
              <option value="whatsapp">WhatsApp (Demo)</option>
            </Select>

            <div className="flex flex-col justify-start">
              <span className="block text-xs font-semibold text-slate-700 mb-1.5 tracking-[0.005em]">
                Queue priority
              </span>
              <label className="flex items-center gap-2.5 h-10 px-3 rounded-xl border border-slate-200 bg-white cursor-pointer hover:border-slate-300 transition-colors">
                <input
                  type="checkbox"
                  checked={priority}
                  onChange={(e) => setPriority(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#1E3A8A] accent-[#1E3A8A]"
                />
                <span className="text-sm text-slate-700">Mark as priority arrival</span>
              </label>
            </div>
          </div>

          {priority && (
            <Input
              label="Priority reason"
              placeholder="e.g. Urgent pediatric symptom, mobility assistance"
              value={priorityReason}
              onChange={(e) => setPriorityReason(e.target.value)}
            />
          )}

          <Textarea
            label="Front-desk notes (optional)"
            rows={2}
            placeholder="Any brief notes for the assigned staff member..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </form>
      )}
    </Modal>
  );
}
