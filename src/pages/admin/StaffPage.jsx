import { useState, useMemo } from 'react';
import { Plus, Trash2, Edit3 } from 'lucide-react';
import { useNexTurn } from '../../context/NexTurnContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { StatusText } from '../../components/ui/StatusText';
import { PK_PHONE_HINT } from '../../utils/constants';
import { getInitials, formatShift12h, isValidPakistanPhone, formatPakistanPhone } from '../../utils/formatters';

export function StaffPage() {
  const { state, activeBusinessId, saveStaffMember, deleteStaffMember } = useNexTurn();
  const { addToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({ name: '', role: '', email: '', phone: '', shift: '9:00 AM – 5:00 PM', serviceIds: [], available: true });

  const bizStaff = useMemo(
    () => state.staff.filter((s) => s.businessId === activeBusinessId),
    [state.staff, activeBusinessId]
  );
  const bizServices = useMemo(
    () => state.services.filter((s) => s.businessId === activeBusinessId),
    [state.services, activeBusinessId]
  );

  const openAdd = () => {
    setForm({ name: '', role: '', email: '', phone: '', shift: '9:00 AM – 5:00 PM', serviceIds: [], available: true });
    setModalOpen(true);
  };

  const openEdit = (member) => {
    setForm({ ...member, serviceIds: member.serviceIds || [] });
    setModalOpen(true);
  };

  const toggleService = (serviceId) => {
    setForm((prev) => ({
      ...prev,
      serviceIds: prev.serviceIds.includes(serviceId)
        ? prev.serviceIds.filter((id) => id !== serviceId)
        : [...prev.serviceIds, serviceId],
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.role.trim()) {
      addToast({ title: 'Name and role are required', tone: 'error' });
      return;
    }
    if (form.phone.trim() && !isValidPakistanPhone(form.phone, { allowLandline: true })) {
      addToast({ title: 'Enter a valid Pakistani phone number', description: PK_PHONE_HINT, tone: 'error' });
      return;
    }
    saveStaffMember({
      ...form,
      phone: form.phone.trim() ? formatPakistanPhone(form.phone) : '',
      shift: formatShift12h(form.shift),
      businessId: activeBusinessId,
    });
    addToast({ title: form.id ? 'Staff member updated' : 'Staff member added', tone: 'success' });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Staff</h1>
          <p className="mt-1 text-sm text-slate-600">Manage roles, shifts, service assignments, and daily availability.</p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Add staff member
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {bizStaff.map((member) => {
          const assignedNames = (member.serviceIds || [])
            .map((id) => bizServices.find((s) => s.id === id)?.name)
            .filter(Boolean);
          return (
            <div key={member.id} className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-11 w-11 rounded-xl bg-[#0F172A] text-white text-sm font-semibold flex items-center justify-center shrink-0">
                      {getInitials(member.name)}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-slate-900 truncate">{member.name}</h2>
                      <p className="text-xs text-slate-500 truncate">{member.role}</p>
                    </div>
                  </div>
                  <StatusText
                    status={member.available ? 'active' : 'idle'}
                    label={member.available ? 'On duty' : 'Off duty'}
                    tone={member.available ? 'emerald' : 'slate'}
                  />
                </div>

                <dl className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex justify-between"><dt className="text-slate-500">Shift (PKT)</dt><dd className="font-medium text-slate-800 tabular-nums">{formatShift12h(member.shift)}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">Completed today</dt><dd className="font-medium text-slate-800 tabular-nums">{member.completedToday || 0}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">Avg. duration</dt><dd className="font-medium text-slate-800 tabular-nums">{member.avgDurationMin || 25} min</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500">Rating</dt><dd className="font-medium text-slate-800 tabular-nums">{(member.avgRating || 4.8).toFixed(1)} / 5.0</dd></div>
                </dl>

                <p className="mt-3 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">Services: </span>
                  {assignedNames.length > 0 ? assignedNames.join(' · ') : 'None assigned'}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    saveStaffMember({ ...member, available: !member.available });
                    addToast({
                      title: `${member.name} marked ${member.available ? 'off duty' : 'on duty'}`,
                      tone: 'info',
                    });
                  }}
                >
                  {member.available ? 'Set off duty' : 'Set on duty'}
                </Button>
                <div className="flex items-center gap-1">
                  <Button size="icon" variant="ghost" aria-label={`Edit ${member.name}`} onClick={() => openEdit(member)}>
                    <Edit3 className="h-4 w-4 text-slate-600" />
                  </Button>
                  <Button size="icon" variant="ghost" aria-label={`Remove ${member.name}`} onClick={() => setDeleteTarget(member)}>
                    <Trash2 className="h-4 w-4 text-rose-600" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit staff member' : 'Add staff member'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>Save staff member</Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Full name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Role / title" required value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input
              label="Mobile (+92)"
              type="tel"
              inputMode="tel"
              placeholder="+92 300 1234567"
              hint={PK_PHONE_HINT}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <Input label="Shift hours (e.g. 9:00 AM – 5:00 PM PKT)" value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })} />
          <div>
            <p className="text-sm font-medium text-slate-800 mb-2">Assigned services</p>
            <div className="space-y-2">
              {bizServices.map((svc) => (
                <label key={svc.id} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.serviceIds.includes(svc.id)}
                    onChange={() => toggleService(svc.id)}
                    className="h-4 w-4 accent-[#1E3A8A]"
                  />
                  <span>{svc.name}</span>
                </label>
              ))}
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove staff member?"
        message={deleteTarget ? `Remove ${deleteTarget.name} from this location?` : ''}
        confirmLabel="Remove"
        variant="danger"
        onConfirm={() => {
          if (deleteTarget) {
            deleteStaffMember(deleteTarget.id);
            addToast({ title: `Removed ${deleteTarget.name}`, tone: 'info' });
          }
        }}
      />
    </div>
  );
}
