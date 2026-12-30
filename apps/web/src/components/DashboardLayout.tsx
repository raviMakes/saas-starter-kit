import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  ChevronDown,
  CreditCard,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Moon,
  Plus,
  ScrollText,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';

export function DashboardLayout() {
  const { user, activeOrg, switchOrg, logout, refreshUser, can } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains('dark'),
  );
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [creatingOrg, setCreatingOrg] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgName.trim()) return;
    const created = await api.post<{ id: string }>('/organizations', {
      name: newOrgName.trim(),
    });
    await refreshUser();
    switchOrg(created.id);
    setNewOrgName('');
    setCreatingOrg(false);
    setOrgMenuOpen(false);
  };

  const navItems = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, show: true },
    { to: '/dashboard/projects', label: 'Projects', icon: FolderKanban, show: can('project:read') },
    { to: '/dashboard/team', label: 'Team', icon: Users, show: can('team:read') },
    { to: '/dashboard/billing', label: 'Billing', icon: CreditCard, show: can('billing:read') },
    { to: '/dashboard/audit-logs', label: 'Audit Logs', icon: ScrollText, show: can('audit:read') },
    { to: '/dashboard/settings', label: 'Settings', icon: Settings, show: can('org:read') },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950">
      {/* Sidebar */}
      <aside className="w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 font-bold text-lg text-brand-600 dark:text-brand-500 mb-3">
            <Building2 className="w-5 h-5" />
            <span>SaaS Starter</span>
          </div>

          {/* Workspace Switcher */}
          <div className="relative">
            <button
              onClick={() => setOrgMenuOpen((v) => !v)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition"
            >
              <div className="truncate text-left">
                <div className="truncate">{activeOrg?.name || 'Select Workspace'}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {activeOrg?.planTier} · {activeOrg?.role}
                </div>
              </div>
              <ChevronDown className="w-4 h-4 shrink-0 text-slate-400" />
            </button>

            {orgMenuOpen && (
              <div className="absolute left-0 right-0 mt-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-lg z-20 p-1">
                {user?.organizations.map((org) => (
                  <button
                    key={org.id}
                    onClick={() => {
                      switchOrg(org.id);
                      setOrgMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-md text-sm flex items-center justify-between ${
                      org.id === activeOrg?.id
                        ? 'bg-brand-50 text-brand-700 dark:bg-brand-600/20 dark:text-brand-100 font-medium'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span className="truncate">{org.name}</span>
                    <span className="text-[11px] uppercase text-slate-400">{org.planTier}</span>
                  </button>
                ))}
                <div className="border-t border-slate-200 dark:border-slate-700 my-1" />
                {!creatingOrg ? (
                  <button
                    onClick={() => setCreatingOrg(true)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-brand-600 dark:text-brand-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md"
                  >
                    <Plus className="w-4 h-4" />
                    New Workspace
                  </button>
                ) : (
                  <form onSubmit={handleCreateOrg} className="p-2 space-y-2">
                    <input
                      type="text"
                      placeholder="Workspace name..."
                      value={newOrgName}
                      onChange={(e) => setNewOrgName(e.target.value)}
                      className="w-full px-2 py-1 text-sm rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                      autoFocus
                    />
                    <div className="flex gap-1">
                      <button
                        type="submit"
                        className="flex-1 bg-brand-600 text-white text-xs py-1 rounded hover:bg-brand-700"
                      >
                        Create
                      </button>
                      <button
                        type="button"
                        onClick={() => setCreatingOrg(false)}
                        className="px-2 text-xs text-slate-500 hover:text-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems
            .filter((item) => item.show)
            .map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition ${
                    active
                      ? 'bg-brand-50 text-brand-700 dark:bg-brand-600/20 dark:text-brand-100'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between px-2">
            <div className="truncate">
              <div className="text-sm font-medium truncate">{user?.name}</div>
              <div className="text-xs text-slate-500 truncate">{user?.email}</div>
            </div>
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              title="Toggle theme"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
          <button
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto">
        <div className="max-w-5xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
