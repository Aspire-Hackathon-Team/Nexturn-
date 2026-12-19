import { useState, useMemo } from 'react';
import { Search, Plus } from 'lucide-react';
import { useNexTurn } from '../../context/NexTurnContext';
import { useToast } from '../../context/ToastContext';
import { DataTable } from '../../components/ui/DataTable';
import { Pagination } from '../../components/ui/Pagination';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Drawer } from '../../components/ui/Drawer';
import { Modal } from '../../components/ui/Modal';
import { StatusText } from '../../components/ui/StatusText';
import { APPOINTMENT_STATUSES, PK_PHONE_HINT } from '../../utils/constants';
import { formatDisplayDate, formatTime12h, isValidPakistanPhone, formatPakistanPhone } from '../../utils/formatters';

const PAGE_SIZE = 8;

export function CustomersPage() {
  const { state, saveCustomer } = useNexTurn();
  const { addToast } = useToast();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', status: 'active', notes: '' });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.customers.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (q && !`${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.customers, query, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const openAdd = () => {
    setForm({ name: '', email: '', phone: '', status: 'active', notes: '' });
    setModalOpen(true);
  };

  const openEdit = (customer) => {
    setForm({
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      status: customer.status,
      notes: customer.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      addToast({ title: 'Customer name is required', tone: 'error' });
      return;
    }
    if (form.phone.trim() && !isValidPakistanPhone(form.phone)) {
      addToast({ title: 'Enter a valid Pakistani mobile number (+92 3XX XXXXXXX or 03XX-XXXXXXX)', tone: 'error' });
      return;
    }
    const payload = {
      ...form,
      phone: form.phone.trim() ? formatPakistanPhone(form.phone) : '',
    };
    saveCustomer(payload);
    addToast({ title: form.id ? 'Customer updated' : 'Customer added', tone: 'success' });
    setModalOpen(false);
    if (form.id && selected?.id === form.id) setSelected({ ...selected, ...payload });
  };

  const columns = [
    {
      key: 'name',
      label: 'Customer',
      render: (r) => (
        <div>
          <span className="font-medium text-slate-900">{r.name}</span>
          <span className="block text-xs text-slate-500">{r.email}</span>
        </div>
      ),
    },
    { key: 'phone', label: 'Phone', render: (r) => <span className="tabular-nums text-slate-600">{r.phone}</span> },
    { key: 'totalVisits', label: 'Visits', align: 'right', render: (r) => <span className="tabular-nums font-medium">{r.totalVisits}</span> },
    { key: 'lastVisit', label: 'Last visit', render: (r) => <span className="tabular-nums text-slate-600">{r.lastVisit ? formatDisplayDate(r.lastVisit) : '—'}</span> },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <StatusText
          status={r.status === 'active' ? 'active' : 'inactive'}
          label={r.status === 'active' ? 'Active' : 'Inactive'}
          tone={r.status === 'active' ? 'emerald' : 'slate'}
        />
      ),
    },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (r) => (
        <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setSelected(r); }}>
          Profile
        </Button>
      ),
    },
  ];

  const customerHistory = selected
    ? state.appointments.filter(
        (a) =>
          a.customerId === selected.id ||
          (selected.email && a.customerEmail && a.customerEmail.toLowerCase() === selected.email.toLowerCase())
      )
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Customers</h1>
          <p className="mt-1 text-sm text-slate-600">Directory, contact profiles, and full booking history.</p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Add customer
        </Button>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Search by name, email, or phone..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          aria-label="Filter customer status"
          className="h-10 rounded-xl border border-slate-200 px-3 text-sm bg-white"
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
        <DataTable columns={columns} rows={paged} onRowClick={(r) => setSelected(r)} />
        <Pagination page={currentPage} totalPages={totalPages} totalItems={filtered.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </div>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name || ''}
        subtitle={selected?.email || ''}
        footer={selected && <Button variant="secondary" onClick={() => openEdit(selected)}>Edit profile</Button>}
      >
        {selected && (
          <div className="space-y-6 text-sm">
            <dl className="divide-y divide-slate-100">
              <div className="py-2.5 flex justify-between"><dt className="text-slate-500">Phone</dt><dd className="tabular-nums text-slate-900">{selected.phone}</dd></div>
              <div className="py-2.5 flex justify-between"><dt className="text-slate-500">Total visits</dt><dd className="tabular-nums font-medium">{selected.totalVisits}</dd></div>
              <div className="py-2.5 flex justify-between"><dt className="text-slate-500">No-shows</dt><dd className="tabular-nums">{selected.noShows}</dd></div>
              <div className="py-2.5 flex justify-between"><dt className="text-slate-500">Status</dt><dd className="capitalize">{selected.status}</dd></div>
            </dl>

            {selected.notes && (
              <div>
                <p className="text-xs font-medium text-slate-500 mb-1">Internal notes</p>
                <p className="rounded-xl bg-slate-50 p-3 text-slate-700">{selected.notes}</p>
              </div>
            )}

            <div>
              <h3 className="text-xs font-semibold text-slate-500 mb-2">Booking history ({customerHistory.length})</h3>
              {customerHistory.length === 0 ? (
                <p className="text-xs text-slate-500">No bookings recorded for this customer yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl px-3">
                  {customerHistory.map((apt) => {
                    const meta = APPOINTMENT_STATUSES[apt.status] || APPOINTMENT_STATUSES.confirmed;
                    return (
                      <li key={apt.id} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-mono text-xs font-semibold text-[#1E3A8A]">{apt.token} · {apt.ref}</p>
                          <p className="text-xs text-slate-600 tabular-nums">{formatDisplayDate(apt.date)} at {formatTime12h(apt.time)} PKT</p>
                        </div>
                        <StatusText status={apt.status} label={meta.label} tone={meta.tone} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? 'Edit customer' : 'Add customer'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>Save customer</Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Full name" required placeholder="e.g. Hamza Qureshi" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Email (optional)" type="email" placeholder="name@example.pk" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Mobile (+92)" type="tel" inputMode="tel" placeholder="+92 300 1234567" hint={PK_PHONE_HINT} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
          <Textarea label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        </form>
      </Modal>
    </div>
  );
}
