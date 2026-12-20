import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BrandMark } from '../components/ui/BrandMark';
import { Button } from '../components/ui/Button';
import { useAuth } from '../api/auth.ts';
import { useCategories, useInbox } from '../api/customer.ts';

export function ClientLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, memberships } = useAuth();
  const unread = useInbox({ page_size: 1 }).data?.unread_count ?? 0;
  const categories = useCategories();
  const navigate = useNavigate();

  const navLinks = [
    { to: '/businesses', label: 'Explore' },
    { to: '/my-bookings', label: 'My Bookings' },
    { to: '/queue', label: 'Live Queue' },
    ...(user ? [{ to: '/notifications', label: unread ? `Messages (${unread})` : 'Messages' }] : []),
    ...(memberships.length > 0 ? [{ to: '/admin', label: 'Console' }] : []),
    user ? { to: '/profile', label: 'Profile' } : { to: '/login', label: 'Sign In' },
  ];

  const linkClass = ({ isActive }) =>
    `relative text-sm font-medium whitespace-nowrap shrink-0 py-1 transition-colors duration-150 ${
      isActive
        ? 'text-[#0F172A] after:absolute after:left-0 after:right-0 after:-bottom-[19px] after:h-[2px] after:bg-[#1E3A8A]'
        : 'text-slate-600 hover:text-[#0F172A]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FB] text-[#0F172A]">
      <header className="sticky top-0 z-40 bg-white/88 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link to="/" aria-label="NexTurn Home" className="whitespace-nowrap shrink-0">
            <BrandMark />
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8">
            {navLinks.map((item) => (
              <NavLink key={item.to} to={item.to} className={linkClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Button
              size="sm"
              variant="primary"
              className="hidden sm:inline-flex"
              onClick={() => navigate('/businesses')}
            >
              Book Visit
            </Button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="md:hidden h-10 w-10 inline-flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-100 bg-white px-4 py-4 space-y-1 shadow-lg shadow-slate-900/5 animate-fade-in">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive ? 'bg-slate-100 text-[#0F172A]' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="pt-2.5">
              <Button
                className="w-full"
                onClick={() => {
                  setMobileOpen(false);
                  navigate('/businesses');
                }}
              >
                Book Visit
              </Button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 animate-fade-up">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200/90 bg-white mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            <div className="space-y-3.5">
              <BrandMark />
              <p className="text-sm text-slate-600 max-w-xs leading-relaxed">
                Your Turn. Without the Wait. Smart booking and real-time queue transparency for clinics, hospitals, salons, spas, and service centers across Pakistan.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 tracking-[0.02em] mb-3.5">Customer Portal</h3>
              <ul className="space-y-2.5 text-sm text-slate-600">
                <li><Link to="/businesses" className="hover:text-[#0F172A] transition-colors">Explore Businesses</Link></li>
                {categories.data?.slice(0, 6).map((category) => (
                  <li key={category.slug}>
                    <Link to={`/businesses?category=${category.slug}`} className="hover:text-[#0F172A] transition-colors">{category.name}</Link>
                  </li>
                ))}
                <li><Link to="/my-bookings" className="hover:text-[#0F172A] transition-colors">My Bookings</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 tracking-[0.02em] mb-3.5">Account & Tracking</h3>
              <ul className="space-y-2.5 text-sm text-slate-600">
                <li><Link to="/queue" className="hover:text-[#0F172A] transition-colors">Track Live Queue</Link></li>
                <li><Link to="/login" className="hover:text-[#0F172A] transition-colors">Customer Sign In</Link></li>
                <li><Link to="/register" className="hover:text-[#0F172A] transition-colors">Create Account</Link></li>
                <li><Link to="/profile" className="hover:text-[#0F172A] transition-colors">Profile & Preferences</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 tracking-[0.02em] mb-3.5">For Businesses</h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-3.5">
                Manage appointments, call tokens, and monitor team availability from the dedicated operations console.
              </p>
              <Link
                to="/register-business"
                className="inline-flex items-center text-sm font-semibold text-[#1E3A8A] hover:text-[#172554] underline underline-offset-4 transition-colors"
              >
                Register your business
              </Link>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} NexTurn</p>
            <p>Times are shown in the time zone of each business. Waiting times are estimates.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
