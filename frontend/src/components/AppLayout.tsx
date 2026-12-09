import { AnimatePresence, motion } from 'framer-motion';
import {
  Building2,
  CalendarCheck2,
  CalendarDays,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authContextValue';

interface AppLayoutProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/events', label: 'Events Studio', icon: CalendarDays },
  { to: '/events/new', label: 'Create Event', icon: PlusCircle },
  { to: '/profile', label: 'Organization', icon: User },
];

export function AppLayout({ title, subtitle, actions, children }: AppLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { organization, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async (): Promise<void> => {
    await logout();
    navigate('/login', { replace: true });
  };

  const isNavItemActive = (to: string): boolean => {
    if (to === '/events') {
      return (
        location.pathname === '/events' ||
        (location.pathname.startsWith('/events/') && location.pathname !== '/events/new')
      );
    }
    return location.pathname === to;
  };

  const orgInitials = (organization?.name ?? 'EC')
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="bg-saas-canvas min-h-screen lg:flex">
      {/* Desktop Dark Gradient Sidebar */}
      <aside className="hidden w-68 shrink-0 flex-col border-r border-indigo-950/60 bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 text-slate-100 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link to="/" className="group flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-sky-400 text-white shadow-md shadow-indigo-500/30 transition group-hover:scale-105">
              <CalendarCheck2 className="h-4.5 w-4.5" />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight text-white">EventCraft</span>
              <span className="block text-[10px] font-semibold tracking-wider text-indigo-300/80 uppercase">
                Org Studio
              </span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1.5 px-3.5 py-5" aria-label="Organization navigation">
          <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Workspace
          </p>
          {navItems.map(({ to, label, icon: Icon }) => {
            const active = isNavItemActive(to);
            return (
              <NavLink
                key={to}
                to={to}
                end={to === '/events'}
                className={`relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active ? 'text-white' : 'text-slate-300/85 hover:bg-white/5 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-500 shadow-md shadow-indigo-600/35"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4 shrink-0" />
                <span className="relative z-10">{label}</span>
                {active && (
                  <ChevronRight className="relative z-10 ml-auto h-3.5 w-3.5 opacity-90" />
                )}
              </NavLink>
            );
          })}

          <div className="mt-6 rounded-2xl border border-indigo-400/20 bg-white/5 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-200">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              All-In-One Org Tools
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300/80">
              No-code landing pages, dynamic registration forms, atomic ticket caps &amp; instant
              CSV exports.
            </p>
          </div>
        </nav>

        <div className="border-t border-white/10 p-4">
          <Link
            to="/profile"
            className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 transition hover:bg-white/10"
          >
            {organization?.logo ? (
              <img
                src={organization.logo}
                alt={organization.name}
                className="h-9 w-9 shrink-0 rounded-lg object-cover ring-1 ring-white/20"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500/40 to-sky-500/40 text-xs font-bold text-indigo-200 ring-1 ring-indigo-400/40">
                {orgInitials || <Building2 className="h-4 w-4" />}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{organization?.name}</p>
              <p className="truncate text-[11px] text-slate-400">{organization?.email}</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Sticky Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-[1760px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 lg:hidden">
              <Link to="/dashboard" className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
                  <CalendarCheck2 className="h-4 w-4" />
                </div>
                <span className="text-sm font-bold text-slate-900">EventCraft</span>
              </Link>
            </div>

            <div className="hidden items-center gap-2.5 text-xs text-slate-500 lg:flex">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                Active Workspace
              </span>
              <span className="text-slate-300">/</span>
              <span className="font-semibold text-slate-700">{organization?.name}</span>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                to="/profile"
                className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-indigo-200 hover:bg-indigo-50/50 sm:inline-flex"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700">
                  {orgInitials || 'O'}
                </span>
                <span className="max-w-36 truncate">{organization?.name}</span>
              </Link>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.nav
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden border-t border-slate-200 bg-white px-4 py-3 lg:hidden"
              >
                <div className="space-y-1">
                  {navItems.map(({ to, label, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={to === '/events'}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium ${
                          isActive
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'text-slate-600 hover:bg-slate-50'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4" />
                      {label}
                    </NavLink>
                  ))}
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              </motion.nav>
            )}
          </AnimatePresence>
        </header>

        <main className="mx-auto w-full max-w-[1760px] flex-1 px-4 py-7 sm:px-6 lg:px-8">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
                {title}
              </h1>
              {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
          </div>

          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.26, ease: 'easeOut' }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
