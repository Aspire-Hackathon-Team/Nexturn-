import { useState } from 'react';
import { ExternalLink, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { rows } from '../../api/customer.ts';
import { errorText, fieldErrors } from '../../api/errors.ts';
import { useManage, useManageAction, useWorkspace } from '../../api/workspace.ts';
import { useToast } from '../../context/ToastContext';
import { WeekEditor } from '../../components/admin/WeekEditor';
import { QueryState } from '../../components/feedback/ApiFeedback';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { MediaImage } from '../../components/ui/MediaImage';
import { PK_CITIES, WEEKDAYS } from '../../utils/constants';
import { formatDate, formatTime12h, zoneLabel } from '../../utils/formatters';

const CARD = 'rounded-2xl bg-white border border-slate-200 p-6 space-y-4';
const ALL = { params: { page_size: 100 } };

/** Each card saves itself, because each one is its own address in the API. */
export function BusinessProfilePage() {
  const { slug, timezone, isOwner, status } = useWorkspace();
  const profile = useManage('profile/');
  const hours = useManage('opening-hours/');
  const staff = rows(useManage('professionals/', ALL).data);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Business profile</h1>
          <p className="mt-1 text-sm text-slate-600">
            {isOwner ? 'Details, photo, opening hours, breaks and closed days.' : 'Only the owner can change these details.'} Times in {zoneLabel(timezone)}.
          </p>
        </div>
        {status === 'APPROVED' && (
          <Link to={`/businesses/${slug}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E3A8A] hover:underline">
            See the public page <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      <QueryState query={profile}>
        {(data) => (
          <>
            <Photo profile={data} canEdit={isOwner} />
            <General profile={data} canEdit={isOwner} />
          </>
        )}
      </QueryState>
      {hours.data && <Hours saved={hours.data} canEdit={isOwner} />}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Breaks staff={staff} canEdit={isOwner} />
        <Closures staff={staff} canEdit={isOwner} />
      </div>
    </div>
  );
}

function Photo({ profile, canEdit }) {
  const { addToast } = useToast();
  const save = useManageAction();
  const upload = (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      addToast({ title: 'The photo must be smaller than 5 MB', tone: 'error' });
      return;
    }
    const body = new FormData();
    body.append('file', file);
    save.mutate({ method: 'put', path: 'photo/', body }, { onSuccess: () => addToast({ title: 'Photo saved', tone: 'success' }) });
  };
  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col sm:flex-row gap-5 sm:items-center">
      <MediaImage key={profile.photo} src={profile.photo} alt={profile.name} fallbackTitle="No photo yet" className="h-32 w-full sm:w-52 rounded-xl object-cover" />
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Cover photo</h2>
        <p className="text-xs text-slate-500">JPEG, PNG or WebP, at most 5 MB.</p>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <label className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border border-slate-200 text-xs font-medium cursor-pointer hover:bg-slate-50 focus-within:ring-2 focus-within:ring-[#1E3A8A] ${save.isPending ? 'opacity-50 pointer-events-none' : ''}`}>
              <ImagePlus className="h-4 w-4" />
              {save.isPending ? 'Working...' : 'Choose photo'}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} className="sr-only" />
            </label>
            {profile.photo && (
              <Button size="sm" variant="ghost" disabled={save.isPending} onClick={() => save.mutate({ method: 'delete', path: 'photo/' })}>Remove</Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const FIELDS = ['name', 'specialty', 'phone', 'email', 'city', 'neighborhood', 'address', 'latitude', 'longitude', 'description'];

function General({ profile, canEdit }) {
  const { addToast } = useToast();
  const [form, setForm] = useState(() => Object.fromEntries(FIELDS.map((key) => [key, profile[key] ?? ''])));
  const save = useManageAction({ inline: true });
  const errors = fieldErrors(save.error);
  const field = (key) => ({ value: form[key], onChange: (event) => setForm({ ...form, [key]: event.target.value }), error: errors[key] });

  const submit = (event) => {
    event.preventDefault();
    save.mutate(
      { method: 'patch', path: 'profile/', body: { ...form, latitude: form.latitude || null, longitude: form.longitude || null } },
      { onSuccess: () => addToast({ title: 'Profile saved', tone: 'success' }) }
    );
  };

  return (
    <form onSubmit={submit}>
      <fieldset disabled={!canEdit} className={CARD}>
        <h2 className="text-base font-semibold text-slate-900">General information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Business name" required {...field('name')} />
          <Input label="Specialty" {...field('specialty')} />
          <Input label="Phone" type="tel" required {...field('phone')} />
          <Input label="Email" type="email" required {...field('email')} />
          <Input label="City" required list="pk-cities" {...field('city')} />
          <Input label="Area" {...field('neighborhood')} />
          <Input label="Latitude (optional)" inputMode="decimal" {...field('latitude')} />
          <Input label="Longitude (optional)" inputMode="decimal" {...field('longitude')} />
        </div>
        <datalist id="pk-cities">{PK_CITIES.map((city) => <option key={city} value={city} />)}</datalist>
        <Input label="Street address" required {...field('address')} />
        <Textarea label="Public description" {...field('description')} />
        {save.isError && Object.keys(errors).length === 0 && <p role="alert" className="text-sm text-rose-600">{errorText(save.error)}</p>}
        {canEdit && <Button type="submit" loading={save.isPending}>Save details</Button>}
      </fieldset>
    </form>
  );
}

function Hours({ saved, canEdit }) {
  const { addToast } = useToast();
  const [week, setWeek] = useState(saved);
  const save = useManageAction({ inline: true });
  const submit = (event) => {
    event.preventDefault();
    save.mutate({ method: 'put', path: 'opening-hours/', body: week }, { onSuccess: () => addToast({ title: 'Opening hours saved', tone: 'success' }) });
  };
  return (
    <form onSubmit={submit} className={CARD}>
      <h2 className="text-base font-semibold text-slate-900">Opening hours</h2>
      <WeekEditor value={week} onChange={setWeek} start="opens_at" end="closes_at" disabled={!canEdit} />
      {save.isError && <p role="alert" className="text-sm text-rose-600">{errorText(save.error)}</p>}
      {canEdit && <Button type="submit" loading={save.isPending}>Save hours</Button>}
    </form>
  );
}

function WhoSelect({ staff, value, onChange }) {
  return (
    <Select label="For" value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">Whole business</option>
      {staff.map((person) => <option key={person.id} value={person.id}>{person.display_name}</option>)}
    </Select>
  );
}

/** List with an add form, shared by breaks and closed days. */
function TimeOff({ title, path, empty, describe, staff, canEdit, form, setForm, start, body, onAdded, children }) {
  const list = useManage(path, ALL);
  const add = useManageAction({ inline: true });
  const remove = useManageAction();
  const who = (id) => (id ? staff.find((person) => person.id === id)?.display_name : 'Whole business');
  const submit = (event) => {
    event.preventDefault();
    add.mutate({ path, body: { ...body, professional: form.professional ? Number(form.professional) : null } }, { onSuccess: (row) => { setForm(start); onAdded?.(row); } });
  };
  const items = rows(list.data);
  return (
    <div className={CARD}>
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      <ul className="divide-y divide-slate-100">
        {items.length === 0 && <li className="text-xs text-slate-500 py-2">{empty}</li>}
        {items.map((item) => {
          const [name, when] = describe(item);
          return (
            <li key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
              <div>
                <p className="font-medium text-slate-900">{name}</p>
                <p className="text-xs text-slate-500 tabular-nums">{when} · {who(item.professional)}</p>
              </div>
              {canEdit && <Button size="icon" variant="ghost" aria-label={`Remove ${name}`} disabled={remove.isPending} onClick={() => remove.mutate({ method: 'delete', path: `${path}${item.id}/` })}><Trash2 className="h-4 w-4 text-rose-600" /></Button>}
            </li>
          );
        })}
      </ul>
      {canEdit && (
        <form onSubmit={submit} className="pt-4 border-t border-slate-100 space-y-3">
          {children}
          <WhoSelect staff={staff} value={form.professional} onChange={(professional) => setForm({ ...form, professional })} />
          {add.isError && <p role="alert" className="text-sm text-rose-600">{errorText(add.error)}</p>}
          <Button type="submit" size="sm" variant="secondary" loading={add.isPending}><Plus className="h-3.5 w-3.5" /> Add</Button>
        </form>
      )}
    </div>
  );
}

const NEW_BREAK = { label: '', weekday: '', starts_at: '13:00', ends_at: '14:00', professional: '' };

function Breaks(props) {
  const [form, setForm] = useState(NEW_BREAK);
  const field = (key) => ({ value: form[key], onChange: (event) => setForm({ ...form, [key]: event.target.value }) });
  return (
    <TimeOff
      {...props}
      title="Breaks"
      path="breaks/"
      empty="No breaks."
      form={form}
      setForm={setForm}
      start={NEW_BREAK}
      body={{ ...form, weekday: form.weekday === '' ? null : Number(form.weekday) }}
      describe={(item) => [item.label || 'Break', `${item.weekday === null ? 'Every day' : WEEKDAYS[item.weekday]}, ${formatTime12h(item.starts_at)} – ${formatTime12h(item.ends_at)}`]}
    >
      <div className="grid grid-cols-2 gap-3">
        <Input label="Name" placeholder="Lunch" {...field('label')} />
        <Select label="Day" {...field('weekday')}>
          <option value="">Every day</option>
          {WEEKDAYS.map((day, index) => <option key={day} value={index}>{day}</option>)}
        </Select>
        <Input label="From" type="time" required {...field('starts_at')} />
        <Input label="To" type="time" required {...field('ends_at')} />
      </div>
    </TimeOff>
  );
}

const NEW_CLOSURE = { reason: '', starts_on: '', ends_on: '', professional: '' };

function Closures(props) {
  const { addToast } = useToast();
  const [form, setForm] = useState(NEW_CLOSURE);
  const field = (key) => ({ value: form[key], onChange: (event) => setForm({ ...form, [key]: event.target.value }) });
  return (
    <TimeOff
      {...props}
      title="Holidays, closed days and leave"
      path="closures/"
      empty="No closed days."
      form={form}
      setForm={setForm}
      start={NEW_CLOSURE}
      body={{ ...form, ends_on: form.ends_on || form.starts_on }}
      describe={(item) => [item.reason || 'Closed', item.starts_on === item.ends_on ? formatDate(item.starts_on) : `${formatDate(item.starts_on)} to ${formatDate(item.ends_on)}`]}
      onAdded={(row) =>
        row.affected_bookings.length > 0 &&
        addToast({
          title: `${row.affected_bookings.length} booking(s) are in this period`,
          description: `They are not cancelled by themselves: ${row.affected_bookings.join(', ')}`,
          tone: 'warning',
          duration: 15000,
        })
      }
    >
      <Input label="Reason" placeholder="Eid holiday" {...field('reason')} />
      <div className="grid grid-cols-2 gap-3">
        <Input label="First day" type="date" required {...field('starts_on')} />
        <Input label="Last day" type="date" min={form.starts_on} {...field('ends_on')} hint="Empty means one day." />
      </div>
    </TimeOff>
  );
}
