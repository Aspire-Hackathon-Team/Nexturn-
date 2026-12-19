import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../api/auth.ts';
import { api } from '../../api/client.ts';
import { rows, useCategories } from '../../api/customer.ts';
import { fieldErrors, toApiError } from '../../api/errors.ts';
import { useConsole } from '../../api/workspace.ts';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { StatusText } from '../../components/ui/StatusText';
import { PK_CITIES } from '../../utils/constants';
import { ResendVerification } from './ResendVerification';

const STATUS = {
  PENDING: { label: 'Waiting for approval', tone: 'amber' },
  APPROVED: { label: 'Approved', tone: 'emerald' },
  REJECTED: { label: 'Not approved', tone: 'rose' },
  SUSPENDED: { label: 'Suspended', tone: 'rose' },
};

const EMPTY = {
  name: '', category: '', specialty: '', description: '', phone: '', email: '', city: '',
  neighborhood: '', address: '', token_prefix: '', timezone: 'Asia/Karachi', currency: 'PKR',
};

export function RegisterBusinessPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const client = useQueryClient();
  const categories = useCategories();
  const mine = useQuery({ queryKey: ['applications'], queryFn: () => api.get('business-applications/') });
  const [form, setForm] = useState(EMPTY);
  const apply = useMutation({
    mutationFn: () => api.post('business-applications/', form),
    onSuccess: async (business) => {
      useConsole.getState().choose(business.slug);
      setForm(EMPTY);
      await Promise.all([
        client.invalidateQueries({ queryKey: ['me'] }),
        client.invalidateQueries({ queryKey: ['applications'] }),
      ]);
      window.scrollTo(0, 0);
    },
    meta: { inline: true },
  });
  const errors = fieldErrors(apply.error);
  const field = (name) => ({
    value: form[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
    error: errors[name],
  });
  const applications = rows(mine.data);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Register your business</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          NexTurn checks every business before customers can see it. You can set up services, staff and hours while you wait.
        </p>
      </div>

      {applications.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200 p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-2">Your businesses</h2>
          <ul className="divide-y divide-slate-100">
            {applications.map((item) => (
              <li key={item.slug} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">{item.name}</p>
                  <StatusText status={item.status === 'APPROVED' ? 'confirmed' : item.status} {...STATUS[item.status]} />
                  {item.status_reason && <p className="text-xs text-slate-600 mt-1">{item.status_reason}</p>}
                </div>
                <Button size="sm" variant="secondary" onClick={() => { useConsole.getState().choose(item.slug); navigate('/admin'); }}>
                  Open console
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!user.email_verified ? (
        <ResendVerification text="Please confirm your email address before you register a business." />
      ) : (
        <form onSubmit={(event) => { event.preventDefault(); apply.mutate(); }} className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Business name" required {...field('name')} />
            <Select label="Category" required {...field('category')}>
              <option value="">Choose...</option>
              {categories.data?.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
            </Select>
            <Input label="Specialty" placeholder="e.g. General dentistry" {...field('specialty')} />
            <Input label="Token letters" required maxLength={4} placeholder="e.g. SC" hint="1 to 4 letters at the start of each token (SC-12). Must be unique." {...field('token_prefix')} onChange={(e) => setForm({ ...form, token_prefix: e.target.value.toUpperCase() })} />
            <Input label="Phone" type="tel" required {...field('phone')} />
            <Input label="Business email" type="email" required {...field('email')} />
            <Input label="City" required list="cities" {...field('city')} />
            <Input label="Area" {...field('neighborhood')} />
          </div>
          <datalist id="cities">{PK_CITIES.map((city) => <option key={city} value={city} />)}</datalist>
          <Input label="Street address" required {...field('address')} />
          <Textarea label="Description" {...field('description')} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Time zone" required hint="e.g. Asia/Karachi" {...field('timezone')} />
            <Input label="Currency" required maxLength={3} hint="e.g. PKR" {...field('currency')} />
          </div>
          {apply.isError && Object.keys(errors).length === 0 && (
            <p role="alert" className="text-sm text-rose-600">{toApiError(apply.error).message}</p>
          )}
          <Button type="submit" size="lg" loading={apply.isPending}>Send for approval</Button>
        </form>
      )}
    </div>
  );
}
