import { useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { rows, useCategories } from '../../api/customer.ts';
import { errorText, fieldErrors } from '../../api/errors.ts';
import { useManage, useManageAction, useWorkspace } from '../../api/workspace.ts';
import { useToast } from '../../context/ToastContext';
import { CheckList } from '../../components/admin/CheckList';
import { ApiErrorBanner } from '../../components/feedback/ApiFeedback';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { DataTable } from '../../components/ui/DataTable';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { StatusText } from '../../components/ui/StatusText';
import { formatDuration, formatMoney } from '../../utils/formatters';

const ALL = { params: { page_size: 100 } };

export function ServicesPage() {
  const { isOwner, currency } = useWorkspace();
  const { addToast } = useToast();
  const list = useManage('services/', ALL);
  const staff = rows(useManage('professionals/', ALL).data);
  const remove = useManageAction();
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const columns = [
    {
      key: 'name', label: 'Service',
      render: (row) => (
        <div>
          <span className="font-medium text-slate-900">{row.name}</span>
          <span className="block text-xs text-slate-500">{row.service_type_name}</span>
        </div>
      ),
    },
    { key: 'duration_minutes', label: 'Duration', render: (row) => formatDuration(row.duration_minutes) },
    { key: 'price', label: 'Price', render: (row) => <span className="font-medium text-slate-900 tabular-nums">{formatMoney(row.price, currency)}</span> },
    { key: 'professional_ids', label: 'Staff', render: (row) => row.professional_ids.length || <span className="text-rose-600 text-xs">None: cannot be booked</span> },
    {
      key: 'is_active', label: 'Status',
      render: (row) => <StatusText status={row.is_active ? 'active' : 'idle'} label={row.is_active ? 'Active' : 'Hidden'} tone={row.is_active ? 'emerald' : 'slate'} />,
    },
    ...(isOwner
      ? [{
          key: 'actions', label: '', align: 'right',
          render: (row) => (
            <span className="inline-flex items-center gap-1">
              <Button size="icon" variant="ghost" aria-label={`Edit ${row.name}`} onClick={() => setEditing(row)}><Edit3 className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" aria-label={`Delete ${row.name}`} onClick={() => setDeleteTarget(row)}><Trash2 className="h-4 w-4 text-rose-600" /></Button>
            </span>
          ),
        }]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Services</h1>
          <p className="mt-1 text-sm text-slate-600">What customers can book, with duration, price ({currency}) and staff.</p>
        </div>
        {isOwner && <Button onClick={() => setEditing({})}><Plus className="h-4 w-4" /> New service</Button>}
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
        {list.isError && !list.data ? (
          <ApiErrorBanner error={list.error} onRetry={list.refetch} />
        ) : (
          <DataTable columns={columns} rows={rows(list.data)} loading={list.isPending} emptyTitle="No services yet" emptyDescription="Add the first service so customers can book." />
        )}
      </div>

      {editing && <ServiceModal service={editing} staff={staff} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete service?"
        message={`“${deleteTarget?.name}” is deleted. A service that already has visits cannot be deleted: edit it and hide it.`}
        confirmLabel="Delete"
        onConfirm={async () => {
          await remove.mutateAsync({ method: 'delete', path: `services/${deleteTarget.id}/` });
          addToast({ title: 'Service deleted', tone: 'info' });
        }}
      />
    </div>
  );
}

function ServiceModal({ service, staff, onClose }) {
  const { addToast } = useToast();
  const { currency } = useWorkspace();
  const profile = useManage('profile/').data;
  const types = useCategories().data?.find((item) => item.slug === profile?.category)?.service_types ?? [];
  const [form, setForm] = useState({
    name: service.name ?? '',
    description: service.description ?? '',
    service_type: service.service_type ?? '',
    duration_minutes: service.duration_minutes ?? 30,
    price: service.price ?? '',
    is_active: service.is_active ?? true,
    professional_ids: service.professional_ids ?? [],
  });
  const save = useManageAction({ inline: true });
  const errors = fieldErrors(save.error);
  const field = (key) => ({ value: form[key], onChange: (event) => setForm({ ...form, [key]: event.target.value }), error: errors[key] });

  const submit = (event) => {
    event.preventDefault();
    save.mutate(
      { method: service.id ? 'patch' : 'post', path: service.id ? `services/${service.id}/` : 'services/', body: form },
      { onSuccess: () => { addToast({ title: 'Service saved', tone: 'success' }); onClose(); } }
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={service.id ? `Edit ${service.name}` : 'New service'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="service-form" loading={save.isPending}>Save</Button>
        </>
      }
    >
      <form id="service-form" onSubmit={submit} className="space-y-4">
        <Input label="Service name" required {...field('name')} />
        <div className="grid sm:grid-cols-3 gap-4">
          <Select label="Type" required {...field('service_type')}>
            <option value="">Choose...</option>
            {types.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
          </Select>
          <Input label="Duration (min)" type="number" min={5} required {...field('duration_minutes')} />
          <Input label={`Price (${currency})`} type="number" min={0} step="0.01" required {...field('price')} />
        </div>
        <Textarea label="Description" {...field('description')} />
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="h-4 w-4 accent-[#1E3A8A]" />
          Customers can book this service
        </label>
        <CheckList label="Staff who offer it" items={staff.map((person) => ({ id: person.id, name: person.display_name }))} value={form.professional_ids} onChange={(professional_ids) => setForm({ ...form, professional_ids })} empty="No staff yet. You can choose them later." />
        {save.isError && Object.keys(errors).length === 0 && <p role="alert" className="text-sm text-rose-600">{errorText(save.error)}</p>}
      </form>
    </Modal>
  );
}
