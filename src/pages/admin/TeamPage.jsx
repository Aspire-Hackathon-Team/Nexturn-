import { useState } from 'react';
import { Trash2, UserPlus } from 'lucide-react';
import { useAuth } from '../../api/auth.ts';
import { rows } from '../../api/customer.ts';
import { errorText, fieldErrors } from '../../api/errors.ts';
import { useManage, useManageAction } from '../../api/workspace.ts';
import { useToast } from '../../context/ToastContext';
import { QueryState } from '../../components/feedback/ApiFeedback';
import { CopyField } from '../../components/shared/CopyField';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Input, Select } from '../../components/ui/Input';
import { ROLES } from '../../utils/constants';

const CARD = 'rounded-2xl bg-white border border-slate-200 p-6';
const ALL = { params: { page_size: 100 } };
const SMALL = 'h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs';

/** Logins for the console. Only owners see this page. */
export function TeamPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const members = useManage('members/', ALL);
  const invitations = rows(useManage('invitations/', ALL).data).filter((item) => !item.accepted_at);
  const staff = rows(useManage('professionals/', ALL).data);
  const change = useManageAction();
  const [removing, setRemoving] = useState(null);

  const update = (member, body) =>
    change.mutate({ method: 'patch', path: `members/${member.id}/`, body }, { onSuccess: () => addToast({ title: 'Saved', tone: 'success' }) });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Team &amp; logins</h1>
        <p className="mt-1 text-sm text-slate-600">
          Owners can do everything. Reception runs bookings and the queue. Staff see only their own line.
        </p>
      </div>

      <InviteForm staff={staff} />

      {invitations.length > 0 && (
        <div className={CARD}>
          <h2 className="text-base font-semibold text-slate-900 mb-2">Open invitations</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {invitations.map((item) => (
              <li key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                <span>{item.email} <span className="text-xs text-slate-500">· {ROLES[item.role]} · {new Date(item.expires_at) < Date.now() ? 'expired' : `valid until ${new Date(item.expires_at).toLocaleDateString('en-GB')}`}</span></span>
                <Button size="sm" variant="ghost" disabled={change.isPending} onClick={() => change.mutate({ method: 'delete', path: `invitations/${item.id}/` })}>Cancel</Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={CARD}>
        <h2 className="text-base font-semibold text-slate-900 mb-2">People with access</h2>
        <QueryState query={members}>
          {(data) => (
            <ul className="divide-y divide-slate-100 text-sm">
              {rows(data).map((member) => (
                <li key={member.id} className={`py-3 flex flex-wrap items-center justify-between gap-3 ${member.is_active ? '' : 'opacity-60'}`}>
                  <span>
                    <span className="font-medium text-slate-900">{member.full_name}</span>
                    {member.email === user.email && <span className="text-xs text-slate-500"> (you)</span>}
                    <span className="block text-xs text-slate-500">{member.email}</span>
                  </span>
                  {member.is_active ? (
                    <span className="flex flex-wrap items-center gap-2">
                      <select aria-label={`Role of ${member.full_name}`} className={SMALL} value={member.role} disabled={change.isPending} onChange={(event) => update(member, { role: event.target.value })}>
                        {Object.entries(ROLES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                      </select>
                      <select aria-label={`Queue line of ${member.full_name}`} className={SMALL} value={member.professional_id ?? ''} disabled={change.isPending} onChange={(event) => update(member, { professional: event.target.value ? Number(event.target.value) : null })}>
                        <option value="">No own line</option>
                        {staff.map((person) => <option key={person.id} value={person.id}>Line: {person.display_name}</option>)}
                      </select>
                      <Button size="icon" variant="ghost" aria-label={`Remove access of ${member.full_name}`} onClick={() => setRemoving(member)}><Trash2 className="h-4 w-4 text-rose-600" /></Button>
                    </span>
                  ) : (
                    <Button size="sm" variant="secondary" disabled={change.isPending} onClick={() => update(member, { is_active: true })}>Give access again</Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </div>

      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        title="Remove access?"
        message={`${removing?.full_name} can no longer open this business. Their own account stays.`}
        confirmLabel="Remove access"
        onConfirm={() => change.mutateAsync({ method: 'delete', path: `members/${removing.id}/` })}
      />
    </div>
  );
}

function InviteForm({ staff }) {
  const empty = { email: '', role: 'RECEPTION', professional: '' };
  const [form, setForm] = useState(empty);
  const invite = useManageAction({ inline: true });
  const errors = fieldErrors(invite.error);
  const submit = (event) => {
    event.preventDefault();
    invite.mutate(
      { path: 'invitations/', body: { ...form, professional: form.professional ? Number(form.professional) : null } },
      { onSuccess: () => setForm(empty) }
    );
  };
  return (
    <form onSubmit={submit} className={`${CARD} space-y-4`}>
      <h2 className="text-base font-semibold text-slate-900">Invite somebody</h2>
      <div className="grid md:grid-cols-3 gap-4">
        <Input label="Email address" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
        <Select label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} error={errors.role}>
          {Object.entries(ROLES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </Select>
        <Select label="Own queue line" value={form.professional} onChange={(e) => setForm({ ...form, professional: e.target.value })} error={errors.professional} hint="Needed for staff.">
          <option value="">None</option>
          {staff.filter((person) => !person.login_email).map((person) => <option key={person.id} value={person.id}>{person.display_name}</option>)}
        </Select>
      </div>
      {invite.isError && Object.keys(errors).length === 0 && <p role="alert" className="text-sm text-rose-600">{errorText(invite.error)}</p>}
      <Button type="submit" loading={invite.isPending}><UserPlus className="h-4 w-4" /> Send invitation</Button>
      {invite.data?.invitation_url && (
        <div className="space-y-1.5">
          <p className="text-xs text-slate-600">We send the link to {invite.data.email}. You can also share it yourself; it is shown only now.</p>
          <CopyField value={invite.data.invitation_url} label="Invitation link" />
        </div>
      )}
    </form>
  );
}
