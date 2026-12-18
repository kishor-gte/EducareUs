'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  LogOut,
  Menu,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Badge } from '@/components/ui/card';
import { useAuth } from '@/providers/auth-provider';

export interface SidebarNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  upcoming?: boolean;
  badge?: number;
}

export interface SidebarNavGroup {
  title: string;
  items: SidebarNavItem[];
}

export function DashboardShell({
  title,
  groups,
  roleLabel,
  children,
}: {
  title: string;
  groups: SidebarNavGroup[];
  roleLabel: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const displayName =
    user?.adminSummary?.displayName ??
    user?.profile?.fullName ??
    user?.email ??
    'User';

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  const renderNav = (isMobile = false) => (
    <nav
      aria-label={`${roleLabel} navigation`}
      className="flex-1 min-h-0 overflow-y-auto overscroll-contain py-3.5 px-2.5 space-y-5"
    >
      {groups.map((group) => (
        <div key={group.title}>
          {(!collapsed || isMobile) && (
            <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {group.title}
            </p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== '/student/dashboard' &&
                  item.href !== '/admin/dashboard' &&
                  item.href !== '/counselor/dashboard' &&
                  pathname.startsWith(item.href));

              return (
                <li key={item.href + item.label}>
                  <Link
                    href={item.href}
                    onClick={() => isMobile && setMobileOpen(false)}
                    title={collapsed && !isMobile ? item.label : undefined}
                    className={`group relative flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-[13px] transition-all duration-150 ${
                      active
                        ? 'bg-indigo-50/90 text-indigo-700 font-semibold shadow-[inset_3px_0_0_0_#4F46E5]'
                        : 'text-slate-600 font-medium hover:bg-slate-100/80 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                          active
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-slate-100/90 text-slate-500 group-hover:bg-white group-hover:text-indigo-600'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      {(!collapsed || isMobile) && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </span>
                    {(!collapsed || isMobile) &&
                      typeof item.badge === 'number' &&
                      item.badge > 0 && (
                        <span className="min-w-5 h-5 px-1.5 inline-flex items-center justify-center rounded-full bg-emerald-600 text-white text-[11px] font-semibold tabular-nums shadow-2xs">
                          {item.badge > 99 ? '99+' : item.badge}
                        </span>
                      )}
                    {(!collapsed || isMobile) && item.upcoming && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200/80">
                        Soon
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="edu-enhanced min-h-screen lg:h-screen lg:overflow-hidden flex bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:h-full flex-col bg-white border-r border-slate-200/90 shrink-0 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[74px]' : 'w-[254px]'
        }`}
      >
        <div className="h-16 px-3.5 border-b border-slate-200/80 flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
              <GraduationCap className="h-4 w-4" />
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <span className="block text-sm font-bold tracking-tight text-slate-900 truncate">
                  Educare<span className="text-indigo-600">Us</span>
                </span>
                <span className="block text-[10px] font-semibold text-slate-400 tracking-wide uppercase">
                  {roleLabel} Console
                </span>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg border border-slate-200/80 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-600 text-slate-500 transition-colors cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {renderNav(false)}

        <div className="p-3 border-t border-slate-200/80 bg-slate-50/50">
          <button
            type="button"
            onClick={() => void handleLogout()}
            title={collapsed ? 'Logout' : undefined}
            className="w-full flex items-center justify-center lg:justify-start gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="edu-modal-backdrop fixed inset-0 z-50 lg:hidden flex bg-slate-900/50"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="edu-drawer w-[276px] max-w-[85vw] bg-white h-full flex flex-col border-r border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-4 border-b border-slate-200/80 flex items-center justify-between">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
                  <GraduationCap className="h-4 w-4" />
                </span>
                <div>
                  <span className="block text-sm font-bold text-slate-900">
                    Educare<span className="text-indigo-600">Us</span>
                  </span>
                  <span className="block text-[10px] font-semibold uppercase text-slate-400">
                    {roleLabel} Console
                  </span>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderNav(true)}
            <div className="p-3 border-t border-slate-200/80">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void handleLogout();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col lg:h-full lg:overflow-hidden">
        <header className="h-16 shrink-0 bg-white/95 backdrop-blur-sm border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <span className="hidden sm:inline-block text-[10px] font-semibold uppercase tracking-wider text-indigo-600">
                {roleLabel} Workspace
              </span>
              <h1 className="text-sm sm:text-base font-bold tracking-tight text-slate-900 truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Badge variant="primary">{roleLabel}</Badge>
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100/80 border border-slate-200/80 text-xs font-medium text-slate-700 max-w-[180px] truncate">
              {displayName}
            </span>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-5 lg:p-6 min-w-0 lg:overflow-y-auto overscroll-contain">
          <div className="edu-page-enter">{children}</div>
        </main>
      </div>
    </div>
  );
}
