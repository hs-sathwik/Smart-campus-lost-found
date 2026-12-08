import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  Code2,
  FileText,
  GraduationCap,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  Search,
  SearchX,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotifications } from '../hooks/useNotifications.js';
import { useToast } from '../context/ToastContext.jsx';

export default function DashboardLayout() {
  const { userModel, isAdmin, signOut } = useAuth();
  const { unreadCount } = useNotifications(userModel?.id);
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const sidebarItems = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/report-lost', label: 'Report Lost Item', icon: SearchX },
    { to: '/report-found', label: 'Report Found Item', icon: PackageCheck },
    { to: '/browse', label: 'Browse Campus Items', icon: Search },
    { to: '/my-reports', label: 'My Reports & Claims', icon: FileText },
    { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    ...(isAdmin
      ? [{ to: '/admin', label: 'Admin Console', icon: ShieldCheck, accent: true }]
      : []),
    { to: '/paradigms', label: 'Paradigms Docs', icon: Code2 },
  ];

  const handleSignOut = async () => {
    await signOut();
    showToast('Signed out of campus portal.', 'info');
    navigate('/');
  };

  const renderNav = (onSelect) => (
    <nav className="space-y-1">
      {sidebarItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onSelect}
            className={({ isActive }) =>
              `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-campus-600 text-white shadow-sm'
                  : item.accent
                    ? 'text-indigo-700 hover:bg-indigo-50'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            <span className="flex items-center gap-3">
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </span>
            {item.badge > 0 && (
              <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white">
                {item.badge > 9 ? '9+' : item.badge}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
          <div className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-5">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-campus-700 text-white">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <span className="block text-sm font-bold text-slate-900">Smart Campus</span>
                <span className="block text-[11px] font-medium text-campus-600">
                  Portal Workspace
                </span>
              </div>
            </Link>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-5">{renderNav(() => {})}</div>

          <div className="border-t border-slate-100 p-4">
            <div className="mb-3 flex items-center gap-3 rounded-xl bg-slate-50 p-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-campus-600 text-xs font-bold text-white">
                {userModel?.getInitials() || 'U'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {userModel?.fullName}
                </p>
                <span
                  className={`mt-0.5 inline-block rounded-full border px-2 py-0.2 text-[10px] font-semibold ${userModel?.getRoleBadgeClasses()}`}
                >
                  {userModel?.getRoleLabel()}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Link to="/" className="btn-secondary py-2 text-xs">
                <Home className="h-3.5 w-3.5" /> Home
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="btn-secondary py-2 text-xs text-rose-600 hover:border-rose-200 hover:bg-rose-50"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile Sidebar Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
              onClick={() => setSidebarOpen(false)}
            />
            <div className="relative z-10 flex w-72 flex-col bg-white shadow-xl">
              <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
                <span className="text-sm font-bold text-slate-900">Campus Navigation</span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-3 py-4">
                {renderNav(() => setSidebarOpen(false))}
              </div>
              <div className="border-t border-slate-100 p-4">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="btn-secondary w-full text-rose-600"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="text-sm font-semibold text-slate-700">
                University Lost &amp; Found Workspace
              </span>
            </div>

            <div className="flex items-center gap-3">
              <Link
                to="/notifications"
                className="relative rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
              <Link to="/" className="text-xs font-medium text-campus-600 hover:underline">
                Public Site
              </Link>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-6xl">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
