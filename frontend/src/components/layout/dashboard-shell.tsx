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
    <div className="flex-1 overflow-y-auto overscroll-contain py-3 px-2.5 space-y-5">
      {groups.map((group) => (
        <div key={group.title}>
          {(!collapsed || isMobile) && (
            <p className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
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
                  pathname.startsWith(item.href));

              return (
                <li key={item.href + item.label}>
                  <Link
                    href={item.href}
                    onClick={() => isMobile && setMobileOpen(false)}
                    title={collapsed && !isMobile ? item.label : undefined}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors ${
                      active
                        ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                        : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="h-4 w-4 shrink-0" />
                      {(!collapsed || isMobile) && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </span>
                    {(!collapsed || isMobile) &&
                      typeof item.badge === 'number' &&
                      item.badge > 0 && (
                        <span className="min-w-5 h-5 px-1.5 inline-flex items-center justify-center rounded-full bg-emerald-600 text-white text-[11px] font-semibold tabular-nums">
                          {item.badge > 99 ? '99+' : item.badge}
                        </span>
                      )}
                    {(!collapsed || isMobile) && item.upcoming && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]">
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
    </div>
  );

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex bg-[var(--color-bg)]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:h-full flex-col bg-white border-r border-[var(--color-border)] shrink-0 transition-[width] duration-150 ${
          collapsed ? 'w-[68px]' : 'w-[240px]'
        }`}
      >
        <div className="h-14 px-3 border-b border-[var(--color-border)] flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--color-primary)] text-white">
              <GraduationCap className="h-4 w-4" />
            </span>
            {!collapsed && (
              <span className="text-sm font-bold text-[var(--color-text)] truncate">
                Educare<span className="text-[var(--color-primary)]">Us</span>
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1 rounded hover:bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {renderNav(false)}

        <div className="p-2.5 border-t border-[var(--color-border)]">
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium text-[var(--color-error)] hover:bg-[var(--color-error-soft)] cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-slate-900/40"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="w-[260px] bg-white h-full flex flex-col border-r border-[var(--color-border)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-14 px-3 border-b border-[var(--color-border)] flex items-center justify-between">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--color-primary)] text-white">
                  <GraduationCap className="h-4 w-4" />
                </span>
                <span className="text-sm font-bold text-[var(--color-text)]">
                  Educare<span className="text-[var(--color-primary)]">Us</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="p-1 rounded hover:bg-[var(--color-surface-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderNav(true)}
            <div className="p-2.5 border-t border-[var(--color-border)]">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void handleLogout();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium text-[var(--color-error)] hover:bg-[var(--color-error-soft)] cursor-pointer"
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
        <header className="h-14 shrink-0 bg-white border-b border-[var(--color-border)] px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-1.5 rounded-md border border-[var(--color-border)] text-[var(--color-text)]"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="text-base font-semibold text-[var(--color-text)] truncate">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Badge variant="primary">{roleLabel}</Badge>
            <span className="hidden sm:inline text-xs font-medium text-[var(--color-text-secondary)] max-w-[160px] truncate">
              {displayName}
            </span>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-4 lg:p-6 min-w-0 lg:overflow-y-auto overscroll-contain">
          {children}
        </main>
      </div>
    </div>
  );
}
