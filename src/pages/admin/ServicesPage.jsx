import { useState, useMemo } from 'react';
import { Plus, Edit3, Trash2 } from 'lucide-react';
import { useNexTurn } from '../../context/NexTurnContext';
import { useToast } from '../../context/ToastContext';
import { DataTable } from '../../components/ui/DataTable';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { StatusText } from '../../components/ui/StatusText';
import { formatCurrency, formatDuration } from '../../utils/formatters';

export function ServicesPage() {
  const { state, activeBusinessId, saveService, deleteService } = useNexTurn();
  const { addToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({ name: '', category: '', duration: 30, price: 1500, description: '', active: true, assignedStaffIds: [] });

  const bizServices = useMemo(
    () => state.services.filter((s) => s.businessId === activeBusinessId),
    [state.services, activeBusinessId]
  );
  const bizStaff = useMemo(
    () => state.staff.filter((s) => s.businessId === activeBusinessId),
    [state.staff, activeBusinessId]
  );

  const openAdd = () => {
    setForm({ name: '', category: 'General', duration: 30, price: 2000, description: '', active: true, assignedStaffIds: [] });
    setModalOpen(true);
  };

  const openEdit = (svc) => {
    const assigned = bizStaff.filter((stf) => (stf.serviceIds || []).includes(svc.id)).map((stf) => stf.id);
    setForm({ ...svc, assignedStaffIds: assigned });
    setModalOpen(true);
  };

  const toggleStaff = (staffId) => {
    setForm((prev) => ({
      ...prev,
      assignedStaffIds: prev.assignedStaffIds.includes(staffId)
        ? prev.assignedStaffIds.filter((id) => id !== staffId)
        : [...prev.assignedStaffIds, staffId],
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      addToast({ title: 'Service name is required', tone: 'error' });
      return;
    }
    saveService({
      ...form,
      businessId: activeBusinessId,
      duration: Math.max(5, Number(form.duration) || 30),
      price: Math.max(0, Number(form.price) || 0),
    });
    addToast({ title: form.id ? 'Service updated' : 'Service created', tone: 'success' });
    setModalOpen(false);
  };

  const columns = [
    {
      key: 'name',
      label: 'Service',
      render: (r) => (
        <div>
          <span className="font-medium text-slate-900">{r.name}</span>
          <span className="block text-xs text-slate-500">{r.category}</span>
        </div>
      ),
    },
    { key: 'duration', label: 'Duration', render: (r) => <span className="tabular-nums text-slate-700">{formatDuration(r.duration)}</span> },
    { key: 'price', label: 'Price', align: 'right', render: (r) => <span className="tabular-nums font-semibold text-slate-900">{formatCurrency(r.price)}</span> },
    {
      key: 'staff',
      label: 'Assigned staff',
      render: (r) => {
        const count = bizStaff.filter((s) => (s.serviceIds || []).includes(r.id)).length;
        return <span className="text-xs text-slate-600 tabular-nums">{count} {count === 1 ? 'member' : 'members'}</span>;
      },
    },
    {
      key: 'active',
      label: 'Status',
      render: (r) => (
        <StatusText
          status={r.active ? 'active' : 'idle'}
          label={r.active ? 'Active' : 'Hidden'}
          tone={r.active ? 'emerald' : 'slate'}
        />
      ),
    },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center gap-1">
          <Button size="icon" variant="ghost" aria-label={`Edit ${r.name}`} onClick={() => openEdit(r)}>
            <Edit3 className="h-4 w-4 text-slate-600" />
          </Button>
          <Button size="icon" variant="ghost" aria-label={`Delete ${r.name}`} onClick={() => setDeleteTarget(r)}>
            <Trash2 className="h-4 w-4 text-rose-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Services</h1>
          <p className="mt-1 text-sm text-slate-600">Configure durations, PKR (Rs.) pricing, visibility, and assigned staff.</p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          New service
        </Button>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
        <DataTable columns={columns} rows={bizServices} />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit service' : 'Create service'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>Save service</Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Service name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <Input label="Duration (min)" type="number" min={5} value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
            <Input label="Price (PKR / Rs.)" type="number" min={0} step="50" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          </div>
          <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-4 w-4 accent-[#1E3A8A]" />
            Visible for customer booking
          </label>
          <div>
            <p className="text-sm font-medium text-slate-800 mb-2">Assigned staff</p>
            <div className="space-y-2">
              {bizStaff.map((stf) => (
                <label key={stf.id} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={form.assignedStaffIds.includes(stf.id)} onChange={() => toggleStaff(stf.id)} className="h-4 w-4 accent-[#1E3A8A]" />
                  <span>{stf.name} ({stf.role})</span>
                </label>
              ))}
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete service?"
        message={deleteTarget ? `Delete “${deleteTarget.name}” from the booking catalog?` : ''}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={() => {
          if (deleteTarget) {
            deleteService(deleteTarget.id);
            addToast({ title: 'Service deleted', tone: 'info' });
          }
        }}
      />
    </div>
  );
}
