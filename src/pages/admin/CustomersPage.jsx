import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { errorText, fieldErrors } from '../../api/errors.ts';
import { useManage, useManageAction, useWorkspace } from '../../api/workspace.ts';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { ApiErrorBanner, LoadingState } from '../../components/feedback/ApiFeedback';
import { VisitStatus } from '../../components/shared/VisitStatus';
import { Button } from '../../components/ui/Button';
import { DataTable } from '../../components/ui/DataTable';
import { Drawer } from '../../components/ui/Drawer';
import { Input, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/ui/Pagination';
import { PK_PHONE_HINT } from '../../utils/constants';
import { formatDate, formatPakistanPhone, formatVisitTime, isValidPakistanPhone } from '../../utils/formatters';

const PAGE_SIZE = 15;

const COLUMNS = [
  {
    key: 'full_name', label: 'Customer',
    render: (row) => (
      <div>
        <span className="font-medium text-slate-900">{row.full_name}</span>
        <span className="block text-xs text-slate-500">{row.email}</span>
      </div>
    ),
  },
  { key: 'phone', label: 'Phone', render: (row) => <span className="tabular-nums">{row.phone}</span> },
  { key: 'visit_count', label: 'Visits', render: (row) => <span className="tabular-nums">{row.visit_count}</span> },
  { key: 'last_visit', label: 'Last visit', render: (row) => <span className="tabular-nums">{formatDate(row.last_visit)}</span> },
  { key: 'has_account', label: 'Type', render: (row) => <span className="text-xs">{row.has_account ? 'Has an account' : 'Guest'}</span> },
];

export function CustomersPage() {
  const [query, setQuery] = useState(useSearchParams()[0].get('search') ?? '');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const search = useDebounce(query.trim(), 300);
  const list = useManage('customers/', { params: { search, page, page_size: PAGE_SIZE } });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Customers</h1>
          <p className="mt-1 text-sm text-slate-600">People who booked or visited. New customers are added by themselves.</p>
        </div>
        <Button onClick={() => setEditing({})}>
          <Plus className="h-4 w-4" />
          Add customer
        </Button>
      </div>

      <div className="relative">
        <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(event) => { setQuery(event.target.value); setPage(1); }}
          placeholder="Search by name, email or phone..."
          aria-label="Search customers"
          className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 bg-white text-sm"
        />
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
        {list.isError && !list.data ? (
          <ApiErrorBanner error={list.error} onRetry={list.refetch} />
        ) : (
          <DataTable columns={COLUMNS} rows={list.data?.results} loading={list.isPending} onRowClick={(row) => setSelected(row.id)} />
        )}
        {list.data && <Pagination page={page} totalPages={Math.ceil(list.data.count / PAGE_SIZE)} totalItems={list.data.count} pageSize={PAGE_SIZE} onPageChange={setPage} />}
      </div>

      {selected && <CustomerDrawer id={selected} onClose={() => setSelected(null)} onEdit={setEditing} />}
      {editing && <CustomerModal customer={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function CustomerDrawer({ id, onClose, onEdit }) {
  const { timezone } = useWorkspace();
  const { data, error, refetch } = useManage(`customers/${id}/`);
  return (
    <Drawer
      open
      onClose={onClose}
      title={data?.full_name ?? 'Customer'}
      subtitle={data?.email}
      footer={data && <Button variant="secondary" onClick={() => onEdit(data)}>Edit</Button>}
    >
      {!data && (error ? <ApiErrorBanner error={error} onRetry={refetch} /> : <LoadingState />)}
      {data && (
        <div className="space-y-6 text-sm">
          <dl className="divide-y divide-slate-100">
            {[['Phone', data.phone], ['Visits', data.visit_count], ['Last visit', formatDate(data.last_visit)], ['Type', data.has_account ? 'Has an account' : 'Guest']].map(([label, value]) => (
              <div key={label} className="py-2.5 flex justify-between"><dt className="text-slate-500">{label}</dt><dd className="font-medium text-slate-900 tabular-nums">{value}</dd></div>
            ))}
          </dl>
          {data.notes && (
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">Internal notes</p>
              <p className="rounded-xl bg-slate-50 p-3 text-slate-700 whitespace-pre-wrap">{data.notes}</p>
            </div>
          )}
          <div>
            <h3 className="text-xs font-semibold text-slate-500 mb-2">Visits</h3>
            {data.visits.length === 0 && <p className="text-xs text-slate-500">No visits yet.</p>}
            <ul className="divide-y divide-slate-100">
              {data.visits.map((visit) => (
                <li key={visit.reference} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs font-semibold text-[#1E3A8A]">{visit.token} · {visit.reference}</p>
                    <p className="text-xs text-slate-600 tabular-nums">{formatVisitTime(visit, timezone)} · {visit.service.name}</p>
                  </div>
                  <VisitStatus status={visit.status} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Drawer>
  );
}

function CustomerModal({ customer, onClose }) {
  const { addToast } = useToast();
  const { id, has_account: locked } = customer;
  const [form, setForm] = useState({
    full_name: customer.full_name ?? '', phone: customer.phone ?? '', email: customer.email ?? '', notes: customer.notes ?? '',
  });
  const [phoneError, setPhoneError] = useState('');
  const save = useManageAction({ inline: true });
  const errors = fieldErrors(save.error);
  const field = (key) => ({ value: form[key], onChange: (event) => setForm({ ...form, [key]: event.target.value }), error: errors[key] });

  const submit = (event) => {
    event.preventDefault();
    const changed = form.phone !== customer.phone;
    if (!locked && changed && !isValidPakistanPhone(form.phone)) {
      setPhoneError('Enter a valid mobile number, for example +92 300 1234567.');
      return;
    }
    setPhoneError('');
    const body = locked ? { notes: form.notes } : { ...form, phone: changed ? formatPakistanPhone(form.phone) : form.phone };
    save.mutate(
      { method: id ? 'patch' : 'post', path: id ? `customers/${id}/` : 'customers/', body },
      { onSuccess: () => { addToast({ title: 'Customer saved', tone: 'success' }); onClose(); } }
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={id ? 'Edit customer' : 'Add customer'}
      description={locked ? 'This customer has an account and changes their own contact details. You can change the notes.' : ''}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="customer-form" loading={save.isPending}>Save</Button>
        </>
      }
    >
      <form id="customer-form" onSubmit={submit} className="space-y-4">
        <Input label="Full name" required disabled={locked} {...field('full_name')} />
        <Input label="Mobile (+92)" type="tel" required disabled={locked} hint={PK_PHONE_HINT} {...field('phone')} error={phoneError || errors.phone} />
        <Input label="Email (optional)" type="email" disabled={locked} {...field('email')} />
        <Textarea label="Internal notes" hint="Only your team can see these notes." {...field('notes')} />
        {save.isError && Object.keys(errors).length === 0 && <p role="alert" className="text-sm text-rose-600">{errorText(save.error)}</p>}
      </form>
    </Modal>
  );
}
