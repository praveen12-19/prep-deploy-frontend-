import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  BookOpen,
  Briefcase,
  ClipboardCheck,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Presentation,
  Target,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { BrandMark } from '@/components/common/BrandMark';
import { useAuth } from '@/contexts/AuthContext';
import { associateApi } from '@/services/portalApi';
import { CACHE_KEYS, dataCache } from '@/lib/dataCache';
import { cn } from '@/lib/utils';
import type { AssociateDashboardData } from '@/types/portal';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/accounts', label: 'Client Accounts', icon: Briefcase },
  { to: '/admin/associates', label: 'Associates', icon: Users },
  { to: '/admin/reports', label: 'Readiness Reports', icon: FileBarChart2 },
  { to: '/admin/agent-activity', label: 'Agent Activity', icon: Activity },
];

const ASSOCIATE_NAV: NavItem[] = [
  { to: '/associate', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/associate/skill-analysis', label: 'Skill Analysis', icon: Target },
  { to: '/associate/quick-learn', label: 'Quick Learn', icon: BookOpen },
  { to: '/associate/mock-interview', label: 'Mock Interview', icon: MessageSquareText },
  { to: '/associate/assessment', label: 'Assessment', icon: ClipboardCheck },
  { to: '/associate/presentation', label: 'Presentation', icon: Presentation },
  { to: '/associate/readiness', label: 'My Readiness', icon: Award },
];

interface PortalLayoutProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function PortalLayout({ title, subtitle, actions, children }: PortalLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [assocDash, setAssocDash] = useState<AssociateDashboardData | undefined>(
    () =>
      user?.role === 'ASSOCIATE'
        ? dataCache.get<AssociateDashboardData>(CACHE_KEYS.ASSOCIATE_DASHBOARD)
        : undefined,
  );

  useEffect(() => {
    if (user?.role !== 'ASSOCIATE') {
      setAssocDash(undefined);
      return;
    }
    const cached = dataCache.get<AssociateDashboardData>(CACHE_KEYS.ASSOCIATE_DASHBOARD);
    setAssocDash(cached);
    if (cached === undefined && location.pathname !== '/associate') {
      associateApi
        .getDashboard()
        .then((fresh) => {
          dataCache.set(CACHE_KEYS.ASSOCIATE_DASHBOARD, fresh);
          setAssocDash(fresh);
        })
        .catch(() => undefined);
    }
    return dataCache.subscribe(CACHE_KEYS.ASSOCIATE_DASHBOARD, () => {
      setAssocDash(dataCache.get<AssociateDashboardData>(CACHE_KEYS.ASSOCIATE_DASHBOARD));
    });
  }, [user?.role, location.pathname]);

  useEffect(() => {
    if (
      user?.role === 'ASSOCIATE' &&
      assocDash !== undefined &&
      !assocDash.assignedAccount &&
      location.pathname !== '/associate'
    ) {
      navigate('/associate', { replace: true });
    }
  }, [user?.role, assocDash, location.pathname, navigate]);

  const items =
    user?.role === 'ADMIN'
      ? ADMIN_NAV
      : assocDash?.assignedAccount
        ? ASSOCIATE_NAV
        : ASSOCIATE_NAV.filter((item) => item.to === '/associate');

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-navy-900 text-white">
      <div className="flex items-center justify-between border-b border-navy-800 px-5 py-4">
        <div className="flex items-center gap-3">
          <BrandMark className="h-9 w-9 shrink-0" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-white">Prep &amp; Deploy</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1 text-slate-300 hover:bg-navy-800 lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-blue-600/90 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-navy-800 p-4">
        <div className="mb-3 flex flex-col items-center gap-1.5 rounded-lg bg-navy-800/80 px-3 py-3 text-center">
          <UserCircle2 className="h-8 w-8 text-teal-300" aria-hidden="true" />
          <p className="w-full truncate text-sm font-semibold text-white">{user?.fullName}</p>
        </div>
        <button
          type="button"
          onClick={() => void handleLogout()}
          data-testid="logout-btn"
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-navy-700 bg-navy-800 px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-red-600/20 hover:text-white"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-foreground">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:fixed lg:inset-y-0 lg:block">{sidebarContent}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-950/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw]">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border bg-white/95 backdrop-blur">
          <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-border p-2 text-navy-900 hover:bg-slate-50 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold tracking-tight text-navy-900 sm:text-xl">
                  {title}
                </h1>
                {subtitle && (
                  <p className="truncate text-xs text-muted-foreground sm:text-sm">{subtitle}</p>
                )}
              </div>
            </div>
            {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
