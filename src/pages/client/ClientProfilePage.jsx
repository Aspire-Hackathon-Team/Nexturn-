import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Bookmark, Calendar } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNexTurn } from '../../context/NexTurnContext';
import { useToast } from '../../context/ToastContext';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { isValidPakistanPhone, formatPakistanPhone } from '../../utils/formatters';
import { PK_PHONE_HINT } from '../../utils/constants';

export function ClientProfilePage() {
  const { customerUser, isCustomerAuthenticated, updateCustomerProfile, logoutCustomer, toggleSavedBusiness } = useAuth();
  const { state } = useNexTurn();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(customerUser?.name || '');
  const [phone, setPhone] = useState(customerUser?.phone || '');
  const [email, setEmail] = useState(customerUser?.email || '');

  if (!isCustomerAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="rounded-2xl bg-white border border-slate-200">
          <EmptyState
            title="Sign in to view your profile"
            description="Manage your contact details, saved locations, and notification preferences."
            action={<Button onClick={() => navigate('/login')}>Sign in</Button>}
          />
        </div>
      </div>
    );
  }

  const savedBusinesses = state.businesses.filter((b) =>
    (customerUser?.savedBusinessIds || []).includes(b.id)
  );

  const handleSave = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      addToast({ title: 'Name and email are required.', tone: 'error' });
      return;
    }
    if (phone.trim() && !isValidPakistanPhone(phone)) {
      addToast({ title: 'Enter a valid Pakistani mobile number (+92 3XX XXXXXXX or 03XX-XXXXXXX).', tone: 'error' });
      return;
    }
    updateCustomerProfile({
      name: name.trim(),
      phone: phone.trim() ? formatPakistanPhone(phone) : '',
      email: email.trim(),
    });
    if (phone.trim()) setPhone(formatPakistanPhone(phone));
    addToast({ title: 'Profile saved', tone: 'success' });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Account & profile</h1>
          <p className="mt-1 text-sm text-slate-600">Keep your contact info ready for faster checkouts.</p>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            logoutCustomer();
            addToast({ title: 'Signed out', tone: 'info' });
            navigate('/');
          }}
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSave} className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">Personal details</h2>
          <Input label="Full name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Email address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Input
            label="Mobile number (+92)"
            type="tel"
            inputMode="tel"
            placeholder="+92 300 1234567"
            hint={PK_PHONE_HINT}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <div className="pt-2">
            <Button type="submit">Save changes</Button>
          </div>
        </form>

        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Bookmark className="h-4 w-4 text-[#1E3A8A]" />
              Saved locations
            </h2>
            {savedBusinesses.length === 0 ? (
              <p className="text-sm text-slate-500">You have not saved any businesses yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {savedBusinesses.map((b) => (
                  <li key={b.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                    <Link to={`/businesses/${b.id}`} className="font-medium text-slate-900 hover:text-[#1E3A8A] truncate">
                      {b.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleSavedBusiness(b.id)}
                      className="text-xs text-slate-500 hover:text-rose-700 shrink-0"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#1E3A8A]" />
              Quick links
            </h2>
            <div className="flex flex-col gap-2 text-sm">
              <Link to="/my-bookings" className="text-[#1E3A8A] hover:underline">View My Bookings →</Link>
              <Link to="/businesses" className="text-[#1E3A8A] hover:underline">Explore Businesses →</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
