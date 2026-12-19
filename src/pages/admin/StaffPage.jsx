import { useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { rows } from '../../api/customer.ts';
import { errorText, fieldErrors } from '../../api/errors.ts';
import { useManage, useManageAction, useWorkspace } from '../../api/workspace.ts';
import { useToast } from '../../context/ToastContext';
import { CheckList } from '../../components/admin/CheckList';
import { WeekEditor } from '../../components/admin/WeekEditor';
import { QueryState } from '../../components/feedback/ApiFeedback';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { StatusText } from '../../components/ui/StatusText';
import { formatShifts, getInitials } from '../../utils/formatters';

const ALL = { params: { page_size: 100 } };
const WEEK = [0, 1, 2, 3, 4].map((weekday) => ({ weekday, starts_at: '09:00', ends_at: '17:00' }));

export function StaffPage() {
  const { isOwner } = useWorkspace();
  const { addToast } = useToast();
  const staff = useManage('professionals/', ALL);
  const services = rows(useManage('services/', ALL).data);
  const remove = useManageAction();
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const nameOf = (id) => services.find((item) => item.id === id)?.name;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Staff</h1>
          <p className="mt-1 text-sm text-slate-600">Who customers can book, with their services and working hours.</p>
        </div>
        {isOwner && <Button onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Add staff member</Button>}
      </div>

      <QueryState query={staff}>
        {(data) =>
          rows(data).length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200"><EmptyState title="No staff yet" description="Add the people who serve customers. Each one gets their own line in the queue." /></div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {rows(data).map((person) => (
                <div key={person.id} className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="h-11 w-11 rounded-xl bg-[#0F172A] text-white text-sm font-semibold flex items-center justify-center shrink-0">{getInitials(person.display_name)}</span>
                        <div className="min-w-0">
                          <h2 className="text-base font-semibold text-slate-900 truncate">{person.display_name}</h2>
                          <p className="text-slate-500 truncate">{person.title}</p>
                        </div>
                      </div>
                      <StatusText status={person.is_active ? 'active' : 'idle'} label={person.is_active ? 'Active' : 'Hidden'} tone={person.is_active ? 'emerald' : 'slate'} />
                    </div>
                    <p className="text-slate-600"><span className="font-medium text-slate-800">Hours: </span>{formatShifts(person.shifts) || 'Not set, so nobody can book'}</p>
                    <p className="text-slate-600"><span className="font-medium text-slate-800">Services: </span>{person.service_ids.map(nameOf).filter(Boolean).join(' · ') || 'None'}</p>
                    <p className="text-slate-600"><span className="font-medium text-slate-800">Login: </span>{person.login_email ?? 'None'}</p>
                  </div>
                  {isOwner && (
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-1">
                      <Button size="sm" variant="secondary" onClick={() => setEditing(person)}><Edit3 className="h-3.5 w-3.5" /> Edit</Button>
                      <Button size="icon" variant="ghost" aria-label={`Remove ${person.display_name}`} onClick={() => setDeleteTarget(person)}><Trash2 className="h-4 w-4 text-rose-600" /></Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        }
      </QueryState>

      {editing && <StaffModal person={editing} services={services} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove staff member?"
        message={`${deleteTarget?.display_name} is deleted. Somebody who already has visits cannot be deleted: edit them and switch off “Can be booked”.`}
        confirmLabel="Remove"
        onConfirm={async () => {
          await remove.mutateAsync({ method: 'delete', path: `professionals/${deleteTarget.id}/` });
          addToast({ title: 'Staff member removed', tone: 'info' });
        }}
      />
    </div>
  );
}

function StaffModal({ person, services, onClose }) {
  const { addToast } = useToast();
  const [form, setForm] = useState({
    display_name: person.display_name ?? '',
    title: person.title ?? '',
    is_active: person.is_active ?? true,
    service_ids: person.service_ids ?? [],
    shifts: person.shifts ?? WEEK,
  });
  const save = useManageAction({ inline: true });
  const errors = fieldErrors(save.error);
  const set = (changes) => setForm({ ...form, ...changes });
  // This form shows one shift per day. Split days stay as they are until somebody resets them.
  const split = new Set(form.shifts.map((row) => row.weekday)).size !== form.shifts.length;

  const submit = (event) => {
    event.preventDefault();
    const { shifts, ...rest } = form;
    save.mutate(
      {
        method: person.id ? 'patch' : 'post',
        path: person.id ? `professionals/${person.id}/` : 'professionals/',
        body: split ? rest : { ...rest, shifts },
      },
      { onSuccess: () => { addToast({ title: 'Staff member saved', tone: 'success' }); onClose(); } }
    );
  };

  return (
    <Modal
      open
      size="lg"
      onClose={onClose}
      title={person.id ? `Edit ${person.display_name}` : 'Add staff member'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="staff-form" loading={save.isPending}>Save</Button>
        </>
      }
    >
      <form id="staff-form" onSubmit={submit} className="space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <Input label="Name" required value={form.display_name} onChange={(e) => set({ display_name: e.target.value })} error={errors.display_name} />
          <Input label="Title" placeholder="e.g. Senior stylist" value={form.title} onChange={(e) => set({ title: e.target.value })} error={errors.title} />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={form.is_active} onChange={(e) => set({ is_active: e.target.checked })} className="h-4 w-4 accent-[#1E3A8A]" />
          Can be booked
        </label>
        <CheckList label="Services" items={services} value={form.service_ids} onChange={(service_ids) => set({ service_ids })} empty="Add services first." />
        <div>
          <p className="text-sm font-medium text-slate-800">Working hours</p>
          {split ? (
            <p className="mt-2 text-sm text-slate-600">
              {formatShifts(form.shifts)}. This person works more than one shift on some days.{' '}
              <button type="button" className="font-medium text-[#1E3A8A] hover:underline" onClick={() => set({ shifts: WEEK })}>Replace with one shift per day</button>
            </p>
          ) : (
            <WeekEditor value={form.shifts} onChange={(shifts) => set({ shifts })} start="starts_at" end="ends_at" offLabel="Day off" />
          )}
        </div>
        {save.isError && <p role="alert" className="text-sm text-rose-600">{errorText(save.error)}</p>}
        <p className="text-xs text-slate-500">To give this person a login, use Team &amp; Logins.</p>
      </form>
    </Modal>
  );
}
