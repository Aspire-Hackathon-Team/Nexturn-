import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, UserPlus, QrCode } from 'lucide-react';
import { useNexTurn } from '../../context/NexTurnContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { DataTable } from '../../components/ui/DataTable';
import { Pagination } from '../../components/ui/Pagination';
import { StatusText } from '../../components/ui/StatusText';
import { Modal } from '../../components/ui/Modal';
import { Drawer } from '../../components/ui/Drawer';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { SourceLabel } from '../../components/shared/SourceLabel';
import { TrackingQRModal } from '../../components/shared/TrackingQRModal';
import { APPOINTMENT_STATUSES, PK_PHONE_HINT } from '../../utils/constants';
import {
  getTodayISO,
  formatDisplayDate,
  formatTime12h,
  isValidPakistanPhone,
  formatPakistanPhone,
} from '../../utils/formatters';

const appointmentSchema = z.object({
  customerName: z.string().min(2, 'Required'),
  customerEmail: z.string().email('Valid email required').or(z.literal('')),
  customerPhone: z
    .string()
    .refine((val) => isValidPakistanPhone(val), {
      message: 'Valid PK mobile required (e.g. +92 300 1234567)',
    }),
  serviceId: z.string().min(1, 'Select a service'),
  staffId: z.string().min(1, 'Select staff'),
  date: z.string().min(8, 'Select date'),
  time: z.string().min(4, 'Select time'),
  status: z.string().min(1),
  notes: z.string().optional(),
});

const PAGE_SIZE = 8;

export function AppointmentsPage() {
  const { state, activeBusiness, activeBusinessId, createAppointment, updateAppointment, openWalkInModal } = useNexTurn();
  const { addToast } = useToast();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [staffFilter, setStaffFilter] = useState('all');
  const [sortKey, setSortKey] = useState('date');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detailApt, setDetailApt] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [qrItem, setQrItem] = useState(null);

  const bizServices = useMemo(
    () => state.services.filter((s) => s.businessId === activeBusinessId),
    [state.services, activeBusinessId]
  );
  const bizStaff = useMemo(
    () => state.staff.filter((s) => s.businessId === activeBusinessId),
    [state.staff, activeBusinessId]
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(appointmentSchema),
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.appointments
      .filter((a) => {
        if (a.businessId !== activeBusinessId) return false;
        if (statusFilter !== 'all' && a.status !== statusFilter) return false;
        if (sourceFilter !== 'all' && (a.source || 'online') !== sourceFilter) return false;
        if (staffFilter !== 'all' && a.staffId !== staffFilter) return false;
        if (q) {
          const text = `${a.customerName} ${a.customerEmail} ${a.customerPhone} ${a.ref} ${a.token}`.toLowerCase();
          if (!text.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        let av = a[sortKey] || '';
        let bv = b[sortKey] || '';
        if (sortKey === 'date') {
          av = `${a.date} ${a.time}`;
          bv = `${b.date} ${b.time}`;
        }
        const cmp = String(av).localeCompare(String(bv));
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [state.appointments, activeBusinessId, statusFilter, sourceFilter, staffFilter, query, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const openCreate = () => {
    setEditing(null);
    reset({
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      serviceId: bizServices[0]?.id || '',
      staffId: bizStaff[0]?.id || '',
      date: getTodayISO(),
      time: '11:00',
      status: 'confirmed',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (apt) => {
    setEditing(apt);
    reset({
      customerName: apt.customerName,
      customerEmail: apt.customerEmail,
      customerPhone: apt.customerPhone,
      serviceId: apt.serviceId,
      staffId: apt.staffId,
      date: apt.date,
      time: apt.time,
      status: apt.status,
      notes: apt.notes || '',
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    const svc = bizServices.find((s) => s.id === values.serviceId);
    const normalizedValues = {
      ...values,
      customerPhone: formatPakistanPhone(values.customerPhone),
    };
    if (editing) {
      updateAppointment(editing.id, { ...normalizedValues, duration: svc?.duration || editing.duration });
      addToast({ title: `Updated ${editing.ref}`, tone: 'success' });
    } else {
      const created = await createAppointment({
        ...normalizedValues,
        businessId: activeBusinessId,
        duration: svc?.duration || 30,
        actor: 'Admin Console',
      });
      if (created) addToast({ title: `Created ${created.ref} (${created.token})`, tone: 'success' });
    }
    setModalOpen(false);
    setDetailApt(null);
  };

  const columns = [
    {
      key: 'token',
      label: 'Token / Ref',
      sortable: true,
      render: (r) => (
        <div>
          <span className="font-mono font-semibold text-[#1E3A8A] tabular-nums">{r.token}</span>
          <span className="block text-[11px] font-mono text-slate-500">{r.ref}</span>
        </div>
      ),
    },
    {
      key: 'customerName',
      label: 'Customer',
      sortable: true,
      render: (r) => (
        <div>
          <span className="font-medium text-slate-900">{r.customerName}</span>
          <span className="block text-xs text-slate-500 tabular-nums">{r.customerPhone}</span>
        </div>
      ),
    },
    {
      key: 'source',
      label: 'Source',
      sortable: true,
      render: (r) => <SourceLabel source={r.source || 'online'} />,
    },
    {
      key: 'serviceId',
      label: 'Service / Staff',
      render: (r) => {
        const svc = state.services.find((s) => s.id === r.serviceId);
        const stf = state.staff.find((s) => s.id === r.staffId);
        return (
          <div>
            <span className="text-slate-900">{svc?.name || 'Service'}</span>
            <span className="block text-xs text-slate-500">{stf?.name || 'Unassigned'}</span>
          </div>
        );
      },
    },
    {
      key: 'date',
      label: 'Date & Time',
      sortable: true,
      render: (r) => (
        <span className="tabular-nums whitespace-nowrap text-slate-700">
          {formatDisplayDate(r.date)} · {formatTime12h(r.time)} PKT
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (r) => {
        const meta = APPOINTMENT_STATUSES[r.status] || APPOINTMENT_STATUSES.confirmed;
        return <StatusText status={r.status} label={meta.label} tone={meta.tone} />;
      },
    },
    {
      key: 'actions',
      label: '',
      align: 'right',
      render: (r) => (
        <Button
          size="sm"
          variant="ghost"
          onClick={(e) => {
            e.stopPropagation();
            setDetailApt(r);
          }}
        >
          Details
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Appointments</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search, filter, reschedule, confirm, or cancel reservations across your team.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={openWalkInModal}>
            <UserPlus className="h-4 w-4" />
            Add Walk-in Customer
          </Button>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New appointment
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search customer, email, ref, or token..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by status"
          className="h-10 rounded-xl border border-slate-200 px-3 text-sm bg-white"
        >
          <option value="all">All statuses</option>
          {Object.entries(APPOINTMENT_STATUSES).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <select
          value={sourceFilter}
          onChange={(e) => {
            setSourceFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by booking source"
          className="h-10 rounded-xl border border-slate-200 px-3 text-sm bg-white"
        >
          <option value="all">All sources</option>
          <option value="online">Online bookings</option>
          <option value="walk_in">Walk-in visits</option>
        </select>
        <select
          value={staffFilter}
          onChange={(e) => {
            setStaffFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by staff"
          className="h-10 rounded-xl border border-slate-200 px-3 text-sm bg-white"
        >
          <option value="all">All staff</option>
          {bizStaff.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
        <DataTable
          columns={columns}
          rows={pagedRows}
          sortKey={sortKey}
          sortDir={sortDir}
          onSort={handleSort}
          onRowClick={(row) => setDetailApt(row)}
        />
        <Pagination
          page={currentPage}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.ref}` : 'Create appointment'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit(onSubmit)}>
              {editing ? 'Save changes' : 'Create booking'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Customer name" required placeholder="e.g. Ali Raza" error={errors.customerName?.message} {...register('customerName')} />
            <Input label="Mobile (+92)" type="tel" inputMode="tel" required placeholder="+92 300 1234567" hint={PK_PHONE_HINT} error={errors.customerPhone?.message} {...register('customerPhone')} />
          </div>
          <Input label="Email (optional for walk-ins)" type="email" placeholder="name@example.pk" error={errors.customerEmail?.message} {...register('customerEmail')} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select label="Service" required error={errors.serviceId?.message} {...register('serviceId')}>
              {bizServices.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.duration} min)</option>
              ))}
            </Select>
            <Select label="Staff member" required error={errors.staffId?.message} {...register('staffId')}>
              {bizStaff.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="Date" type="date" required error={errors.date?.message} {...register('date')} />
            <Input label="Time (PKT)" type="time" required error={errors.time?.message} {...register('time')} />
            <Select label="Status" {...register('status')}>
              {Object.entries(APPOINTMENT_STATUSES).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </Select>
          </div>
          <Textarea label="Notes" {...register('notes')} />
        </form>
      </Modal>

      {/* Detail Drawer */}
      <Drawer
        open={Boolean(detailApt)}
        onClose={() => setDetailApt(null)}
        title={detailApt ? `Booking ${detailApt.ref}` : ''}
        subtitle={detailApt ? `Token ${detailApt.token}` : ''}
        footer={
          detailApt && (
            <>
              <Button variant="secondary" onClick={() => openEdit(detailApt)}>Edit / Reschedule</Button>
              {detailApt.status !== 'cancelled' && detailApt.status !== 'completed' && (
                <Button variant="dangerOutline" onClick={() => setCancelTarget(detailApt)}>Cancel</Button>
              )}
            </>
          )
        }
      >
        {detailApt && (() => {
          const svc = state.services.find((s) => s.id === detailApt.serviceId);
          const stf = state.staff.find((s) => s.id === detailApt.staffId);
          const meta = APPOINTMENT_STATUSES[detailApt.status] || APPOINTMENT_STATUSES.confirmed;
          return (
            <div className="space-y-5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <StatusText status={detailApt.status} label={meta.label} tone={meta.tone} />
                <SourceLabel source={detailApt.source || 'online'} full />
              </div>
              {detailApt.token && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setQrItem({
                        token: detailApt.token,
                        customerName: detailApt.customerName,
                        customerPhone: detailApt.customerPhone || '',
                        serviceName: svc?.name || '',
                        staffName: stf?.name || '',
                        businessId: detailApt.businessId,
                        source: detailApt.source || 'online',
                        ref: detailApt.ref,
                      })
                    }
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Show QR &amp; Share Link
                  </Button>
                  <Link
                    to={`/queue/${encodeURIComponent(detailApt.token)}`}
                    className="text-xs font-medium text-[#1E3A8A] hover:underline"
                  >
                    Open tracker →
                  </Link>
                </div>
              )}
              <dl className="divide-y divide-slate-100">
                <div className="py-3 flex justify-between"><dt className="text-slate-500">Customer</dt><dd className="font-medium text-slate-900">{detailApt.customerName}</dd></div>
                <div className="py-3 flex justify-between"><dt className="text-slate-500">Source</dt><dd><SourceLabel source={detailApt.source || 'online'} full /></dd></div>
                <div className="py-3 flex justify-between"><dt className="text-slate-500">Contact</dt><dd className="text-slate-700 text-right">{detailApt.customerEmail ? <>{detailApt.customerEmail}<br /></> : null}{detailApt.customerPhone || '—'}</dd></div>
                <div className="py-3 flex justify-between"><dt className="text-slate-500">Service</dt><dd className="font-medium text-slate-900">{svc?.name}</dd></div>
                <div className="py-3 flex justify-between"><dt className="text-slate-500">Staff</dt><dd className="text-slate-900">{stf?.name}</dd></div>
                <div className="py-3 flex justify-between"><dt className="text-slate-500">When</dt><dd className="tabular-nums text-slate-900">{formatDisplayDate(detailApt.date)} · {formatTime12h(detailApt.time)} PKT</dd></div>
                <div className="py-3 flex justify-between"><dt className="text-slate-500">Duration</dt><dd className="tabular-nums text-slate-900">{detailApt.duration} min</dd></div>
              </dl>
              {detailApt.notes && (
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1">Notes</p>
                  <p className="text-slate-700 rounded-xl bg-slate-50 p-3">{detailApt.notes}</p>
                </div>
              )}
              {detailApt.status === 'pending' && (
                <Button
                  className="w-full"
                  onClick={() => {
                    updateAppointment(detailApt.id, { status: 'confirmed' });
                    setDetailApt({ ...detailApt, status: 'confirmed' });
                    addToast({ title: `Confirmed ${detailApt.ref}`, tone: 'success' });
                  }}
                >
                  Confirm appointment
                </Button>
              )}
            </div>
          );
        })()}
      </Drawer>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel appointment?"
        message={cancelTarget ? `Are you sure you want to cancel ${cancelTarget.ref} for ${cancelTarget.customerName}?` : ''}
        confirmLabel="Cancel appointment"
        variant="danger"
        onConfirm={() => {
          if (cancelTarget) {
            updateAppointment(cancelTarget.id, { status: 'cancelled' });
            addToast({ title: `Cancelled ${cancelTarget.ref}`, tone: 'info' });
            setDetailApt(null);
          }
        }}
      />

      <TrackingQRModal
        open={Boolean(qrItem)}
        onClose={() => setQrItem(null)}
        item={qrItem}
        businessName={activeBusiness?.name || ''}
      />
    </div>
  );
}
