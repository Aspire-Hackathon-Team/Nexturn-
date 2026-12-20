import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ListOrdered,
  CalendarCheck,
  CalendarDays,
  Users,
  UserCog,
  Briefcase,
  Building2,
  Bell,
  BarChart3,
  Settings,
  Menu,
  Search,
  ChevronDown,
  LogOut,
  ExternalLink,
  X,
  ShieldCheck,
  CheckCheck,
  UserPlus,
} from 'lucide-react';
import { BrandMark } from '../components/ui/BrandMark';
import { Dropdown } from '../components/ui/Dropdown';
import { Modal } from '../components/ui/Modal';
import { StatusText } from '../components/ui/StatusText';
import { Button } from '../components/ui/Button';
import { WalkInModal } from '../components/admin/WalkInModal';
import { logout, useAuth } from '../api/auth.ts';
import { useConsole, useManage, useManageAction, useWorkspace } from '../api/workspace.ts';
import { PageLoader } from '../components/feedback/ApiFeedback';
import { useDebounce } from '../hooks/useDebounce';
import { VisitStatus } from '../components/shared/VisitStatus';
import { formatRelative, formatVisitTime, getInitials } from '../utils/formatters';
import { QUEUE_STATES, ROLES } from '../utils/constants';

const ADMIN_NAV_GROUPS = [
  {
    title: 'Operations',
    items: [
      { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true, allow: 'frontDesk' },
      { to: '/admin/queue', label: 'Live Queue', icon: ListOrdered },
    ],
  },
  {
    title: 'Scheduling',
    items: [
      { to: '/admin/appointments', label: 'Appointments', icon: CalendarCheck },
      { to: '/admin/calendar', label: 'Calendar', icon: CalendarDays },
      { to: '/admin/customers', label: 'Customers', icon: Users, allow: 'frontDesk' },
    ],
  },
  {
    title: 'Management',
    items: [
      { to: '/admin/staff', label: 'Staff', icon: UserCog, allow: 'frontDesk' },
      { to: '/admin/services', label: 'Services', icon: Briefcase, allow: 'frontDesk' },
      { to: '/admin/business', label: 'Business Profile', icon: Building2, allow: 'frontDesk' },
      { to: '/admin/team', label: 'Team & Logins', icon: ShieldCheck, allow: 'owner' },
    ],
  },
  {
    title: 'Workspace',
    items: [
      { to: '/admin/notifications', label: 'Notifications', icon: Bell, allow: 'frontDesk' },
      { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3, allow: 'owner' },
      { to: '/admin/settings', label: 'Settings', icon: Settings, allow: 'frontDesk' },
    ],
  },
];

const FLAT_NAV = ADMIN_NAV_GROUPS.flatMap((g) => g.items);

export function AdminLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user } = useAuth();
  const { memberships, slug, name, status, role, timezone, isOwner, isFrontDesk } = useWorkspace();
  const { choose, walkInOpen, setWalkInOpen } = useConsole();
  const board = useManage('queue/', { live: true }).data;
  const inbox = useManage('notifications/', { params: { page_size: 8 }, enabled: isFrontDesk }).data;
  const markRead = useManageAction();
  const navigate = useNavigate();
  const location = useLocation();

  // Wire Cmd/Ctrl+K to open global workspace search
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const queue = QUEUE_STATES[board?.queue.state] ?? QUEUE_STATES.NOT_STARTED;
  const waiting = board?.counts.waiting ?? 0;
  const unreadCount = inbox?.unread_count ?? 0;
  const allowed = (item) => !item.allow || (item.allow === 'owner' ? isOwner : isFrontDesk);
  const signOut = async () => {
    await logout();
    navigate('/admin/login');
  };

  const currentNavLabel =
    FLAT_NAV.find((item) => (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)))?.label ??
    'Console';

  const searchText = useDebounce(searchQuery.trim(), 300);
  const searching = searchOpen && searchText.length > 1;
  const foundVisits = useManage('appointments/', { params: { search: searchText, page_size: 6 }, enabled: searching });
  const foundCustomers = useManage('customers/', { params: { search: searchText, page_size: 4 }, enabled: searching && isFrontDesk });
  const openResult = (path) => {
    setSearchOpen(false);
    setSearchQuery('');
    navigate(path);
  };

  const renderSidebarContent = (onNavigate) => (
    <div className="flex flex-col h-full bg-[#0A1120] text-slate-200 border-r border-white/5">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/8 shrink-0">
        <Link to="/admin" onClick={onNavigate} aria-label="NexTurn Admin Home">
          <BrandMark inverted />
        </Link>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Active Workspace Summary */}
      <div className="mx-3 mt-4 mb-2 rounded-xl bg-white/[0.045] ring-1 ring-white/8 px-3.5 py-3">
        <p className="text-[11px] font-medium text-slate-400 mb-0.5">Active location</p>
        <p className="text-sm font-semibold text-white truncate">{name}</p>
        <p className="text-[11px] text-slate-400 truncate mt-0.5 tabular-nums">
          {ROLES[role]} · {waiting} waiting
        </p>
      </div>

      <nav aria-label="Admin sidebar navigation" className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
        {ADMIN_NAV_GROUPS.filter((group) => group.items.some(allowed)).map((group) => (
          <div key={group.title}>
            <p className="px-3 mb-1.5 text-[11px] font-medium text-slate-400/80">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.filter(allowed).map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-all duration-150 whitespace-nowrap ${
                        isActive
                          ? 'bg-white/12 text-white ring-1 ring-white/10 shadow-xs'
                          : 'text-slate-300/90 hover:text-white hover:bg-white/[0.06]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0 opacity-85" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                    {item.to === '/admin/queue' && waiting > 0 && (
                      <span className="ml-auto text-[11px] font-mono tabular-nums text-indigo-200/90">
                        {waiting}
                      </span>
                    )}
                    {item.to === '/admin/notifications' && unreadCount > 0 && (
                      <span className="ml-auto text-[11px] font-mono tabular-nums text-amber-200">
                        {unreadCount}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-white/8 space-y-0.5 shrink-0">
        <Link
          to="/"
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.07] transition-colors"
        >
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Customer Portal</span>
        </Link>
        <button
          type="button"
          onClick={signOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.07] transition-colors"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F8FB] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 sticky top-0 h-screen">
        {renderSidebarContent(null)}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-[70] lg:hidden flex bg-slate-950/55 backdrop-blur-[2px] animate-fade-in"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="w-72 max-w-[85vw] h-full shadow-2xl animate-drawer-left">
            {renderSidebarContent(() => setDrawerOpen(false))}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/92 backdrop-blur-md border-b border-slate-200/85 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin navigation"
              className="lg:hidden h-10 w-10 inline-flex items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 shrink-0 transition-colors"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex items-center gap-2 text-sm">
              <span className="hidden sm:inline text-slate-400">Admin</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <span className="font-semibold text-slate-900 truncate">{currentNavLabel}</span>
            </div>
            <div className="hidden xl:flex items-center gap-2.5 pl-4 ml-2 border-l border-slate-200">
              <StatusText
                status={board?.queue.state}
                label={`Queue ${queue.label.toLowerCase()}`}
                tone={queue.tone}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Prominent Add Walk-in Customer CTA */}
            {isFrontDesk && <Button
              variant="indigo"
              size="sm"
              onClick={() => setWalkInOpen(true)}
              className="shrink-0"
              aria-label="Add Walk-in Customer"
            >
              <UserPlus className="h-4 w-4" />
              <span className="hidden sm:inline">Add Walk-in Customer</span>
              <span className="sm:hidden">Walk-in</span>
            </Button>}

            {/* Business Switcher */}
            <Dropdown
              align="right"
              trigger={
                <button
                  type="button"
                  className="hidden sm:inline-flex items-center gap-2 h-9 px-3 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-xs font-medium text-slate-800 max-w-[210px] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors"
                  aria-label="Switch business location"
                >
                  <Building2 className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                  <span className="truncate">{name}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                </button>
              }
            >
              <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-500 border-b border-slate-100">
                Switch Location
              </div>
              {memberships.map((item) => (
                <button
                  key={item.business}
                  type="button"
                  onClick={() => choose(item.business)}
                  className={`w-full text-left px-3 py-2 text-xs hover:bg-slate-50 flex flex-col transition-colors ${
                    item.business === slug ? 'bg-indigo-50/50 font-semibold text-[#1E3A8A]' : 'text-slate-700'
                  }`}
                >
                  <span className="truncate">{item.business_name}</span>
                  <span className="text-[11px] font-normal text-slate-500">{ROLES[item.role]}</span>
                </button>
              ))}
            </Dropdown>

            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search appointments, customers, or tokens"
              className="h-9 px-2.5 sm:px-3 inline-flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-slate-50/80 hover:bg-slate-100 text-xs text-slate-500 transition-colors"
            >
              <Search className="h-4 w-4 shrink-0 text-slate-500" />
              <span className="hidden md:inline whitespace-nowrap">Search</span>
              <kbd className="hidden md:inline font-mono text-[10px] text-slate-400 border border-slate-200 bg-white rounded px-1.5 py-0.5 leading-none">
                ⌘K
              </kbd>
            </button>

            {/* Notification Center */}
            {isFrontDesk && <Dropdown
              align="right"
              trigger={
                <button
                  type="button"
                  aria-label={`Notifications (${unreadCount} unread)`}
                  className="relative h-9 w-9 inline-flex items-center justify-center rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#1E3A8A] text-[10px] font-mono font-semibold text-white flex items-center justify-center tabular-nums ring-2 ring-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
              }
            >
              <div className="w-80 max-w-[calc(100vw-2rem)]" onClick={(e) => e.stopPropagation()}>
                <div className="px-3.5 py-2.5 flex items-center justify-between border-b border-slate-100">
                  <span className="text-xs font-semibold text-slate-900">Notifications</span>
                  <button
                    type="button"
                    onClick={() => markRead.mutate({ path: 'notifications/read-all/' })}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1E3A8A] hover:underline"
                  >
                    <CheckCheck className="h-3 w-3" />
                    Mark all read
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {!inbox?.results.length ? (
                    <p className="px-3 py-6 text-center text-xs text-slate-500">No notifications yet.</p>
                  ) : (
                    inbox.results.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => !n.read_at && markRead.mutate({ path: `notifications/${n.id}/read/` })}
                        className={`w-full text-left px-3.5 py-2.5 hover:bg-slate-50 transition-colors ${
                          n.read_at ? 'opacity-70' : 'bg-indigo-50/35'
                        }`}
                      >
                        <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                        <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.body}</p>
                        <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                          {formatRelative(n.created_at)}
                        </p>
                      </button>
                    ))
                  )}
                </div>
                <div className="px-3 py-2 border-t border-slate-100 text-center bg-slate-50/60">
                  <Link
                    to="/admin/notifications"
                    className="text-xs font-semibold text-[#1E3A8A] hover:underline"
                  >
                    View all notifications
                  </Link>
                </div>
              </div>
            </Dropdown>}

            {/* Profile Menu */}
            <Dropdown
              align="right"
              trigger={
                <button
                  type="button"
                  className="inline-flex items-center gap-2 h-9 pl-1.5 pr-2.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors"
                  aria-label="Open admin profile menu"
                >
                  <span className="h-6 w-6 rounded-lg bg-[#0F172A] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                    {getInitials(user.full_name)}
                  </span>
                  <span className="hidden md:inline text-xs font-medium text-slate-800 max-w-[110px] truncate">
                    {user.full_name}
                  </span>
                </button>
              }
            >
              <div className="px-3.5 py-2 border-b border-slate-100">
                <p className="text-xs font-semibold text-slate-900 truncate">{user.full_name}</p>
                <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 transition-colors"
              >
                My Account
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 transition-colors"
              >
                View Customer Portal
              </button>
              <button
                type="button"
                onClick={signOut}
                className="w-full text-left px-3.5 py-2 text-xs text-rose-700 hover:bg-rose-50 border-t border-slate-100 mt-1 transition-colors"
              >
                Sign out
              </button>
            </Dropdown>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto animate-fade-up" key={`${slug}${location.pathname}${location.search}`}>
          {status !== 'APPROVED' && (
            <p className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {status === 'PENDING'
                ? 'This business is waiting for approval. You can set up hours, services and staff now; bookings start after approval.'
                : 'This business is not active on NexTurn, so customers cannot book it.'}
            </p>
          )}
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      {/* Global Search Modal */}
      <Modal
        open={searchOpen}
        onClose={() => {
          setSearchOpen(false);
          setSearchQuery('');
        }}
        title="Search workspace"
        description={`Searching inside ${name}`}
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              autoFocus
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by customer name, booking reference or token..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 text-sm focus:border-[#1E3A8A] focus:ring-3 focus:ring-[#1E3A8A]/10 outline-none"
            />
          </div>

          {searchText.length < 2 ? (
            <p className="text-xs text-slate-500 py-5 text-center">Type at least two letters or numbers.</p>
          ) : (
            <div className="divide-y divide-slate-100" aria-live="polite">
              {foundVisits.data?.results.map((visit) => (
                <button
                  key={visit.reference}
                  type="button"
                  onClick={() => openResult(`/admin/appointments?search=${encodeURIComponent(visit.reference)}`)}
                  className="w-full px-2 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 text-sm"
                >
                  <span className="min-w-0">
                    <span className="font-mono font-semibold text-[#1E3A8A] mr-2">{visit.token}</span>
                    {visit.customer_name}
                    <span className="block text-xs text-slate-500 tabular-nums">{formatVisitTime(visit, timezone)}</span>
                  </span>
                  <VisitStatus status={visit.status} />
                </button>
              ))}
              {foundCustomers.data?.results.map((customer) => (
                <button
                  key={customer.id}
                  type="button"
                  onClick={() => openResult(`/admin/customers?search=${encodeURIComponent(customer.phone)}`)}
                  className="w-full px-2 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 text-sm"
                >
                  <span className="font-medium text-slate-900">{customer.full_name}</span>
                  <span className="text-xs text-slate-500">Customer · {customer.phone}</span>
                </button>
              ))}
              {!foundVisits.isFetching && !foundVisits.data?.results.length && !foundCustomers.data?.results.length && (
                <p className="text-sm text-slate-500 text-center py-6">Nothing found for “{searchText}”.</p>
              )}
            </div>
          )}
        </div>
      </Modal>

      {/* Global Walk-in Customer Modal */}
      {walkInOpen && <WalkInModal onClose={() => setWalkInOpen(false)} />}
    </div>
  );
}
