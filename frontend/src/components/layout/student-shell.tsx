'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { EducareLogo } from '@/components/branding/educare-logo';
import { usePathname, useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  Shield,
  Sparkles,
  User,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useAuthenticatedPhoto } from '@/hooks/use-authenticated-photo';
import { useAuth } from '@/providers/auth-provider';

export interface StudentNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  upcoming?: boolean;
  badge?: number;
}

export interface StudentNavGroup {
  title: string;
  items: StudentNavItem[];
}

const ROUTE_META: Array<{
  match: string;
  group: string;
  title: string;
  subtitle: string;
}> = [
  {
    match: '/student/dashboard',
    group: 'Overview',
    title: 'Student Dashboard',
    subtitle: 'Track your profile readiness and explore pathways',
  },
  {
    match: '/student/profile',
    group: 'My Education',
    title: 'My Profile',
    subtitle: 'Complete your 7-step academic and personal profile',
  },
  {
    match: '/student/education',
    group: 'My Education',
    title: 'Academic History',
    subtitle: 'Manage Class 10, Class 12, and graduation records',
  },
  {
    match: '/student/examinations',
    group: 'My Education',
    title: 'Examinations & Ranks',
    subtitle: 'Keep entrance exam scores and percentile history updated',
  },
  {
    match: '/student/preferences',
    group: 'My Education',
    title: 'Admission Preferences',
    subtitle: 'Set target streams, budgets, and preferred states',
  },
  {
    match: '/student/shortlist',
    group: 'My Education',
    title: 'Saved & Shortlist',
    subtitle: 'Review your bookmarked colleges, programmes, exams, and cutoffs',
  },
  {
    match: '/student/scholarship-exams',
    group: 'My Education',
    title: 'Scholarship Exams',
    subtitle: 'Register, attempt live exams, view rankings, and claim scholarships',
  },
  {
    match: '/student/saved',
    group: 'My Education',
    title: 'Saved & Shortlist',
    subtitle: 'Review your bookmarked colleges, programmes, exams, and cutoffs',
  },
  {
    match: '/student/messages',
    group: 'Guidance',
    title: 'Counselor Messages',
    subtitle: 'Connect with verified admission counselors and call sessions',
  },
  {
    match: '/student/packages',
    group: 'Guidance',
    title: 'Guidance Packages',
    subtitle: 'View and activate student mentoring subscriptions',
  },
  {
    match: '/student/security',
    group: 'Account',
    title: 'Security & Privacy',
    subtitle: 'Manage sessions, password, and privacy preferences',
  },
];

export interface ShellRouteMeta {
  match: string;
  group: string;
  title: string;
  subtitle: string;
}

export function StudentShell({
  groups,
  children,
  routeMeta,
  defaultMeta,
  accountLabel,
  dashboardHref = '/student/dashboard',
  navAriaLabel = 'Student navigation',
  showAccountMenuLinks = true,
  isCounselor = false,
}: {
  groups: StudentNavGroup[];
  children: React.ReactNode;
  routeMeta?: ShellRouteMeta[];
  defaultMeta?: { group: string; title: string; subtitle: string };
  accountLabel?: string;
  dashboardHref?: string;
  navAriaLabel?: string;
  showAccountMenuLinks?: boolean;
  isCounselor?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const displayName =
    user?.profile?.fullName ??
    user?.email ??
    user?.mobileNumber ??
    (isCounselor ? 'Counselor' : 'Student');
  const initials = displayName
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const avatarUrl = useAuthenticatedPhoto(
    user?.profile?.profileImageUrl ?? null,
  );

  const metaList = routeMeta ?? ROUTE_META;
  const currentMeta =
    metaList.find((r) => pathname.startsWith(r.match)) ??
    defaultMeta ?? {
      group: 'Student Portal',
      title: 'Student Workspace',
      subtitle: 'EducarrUs Education Discovery Platform',
    };

  const resolvedAccountLabel =
    accountLabel ??
    (user?.mobileVerified ? 'Verified Student' : 'Student Account');

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    router.push('/');
  };

  const renderNav = (isMobile = false) => (
    <nav
      aria-label={navAriaLabel}
      className="flex-1 min-h-0 overflow-y-auto overscroll-contain py-4 px-3 space-y-5"
    >
      {groups.map((group) => (
        <div key={group.title}>
          {(!collapsed || isMobile) && (
            <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#A8BBDD]">
              {group.title}
            </p>
          )}
          <ul className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== dashboardHref &&
                  pathname.startsWith(item.href));

              return (
                <li key={item.href + item.label}>
                  <Link
                    href={item.href}
                    onClick={() => isMobile && setMobileOpen(false)}
                    title={collapsed && !isMobile ? item.label : undefined}
                    className={`group relative flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-[13px] transition-all duration-150 ${
                      active
                        ? 'bg-[#FEF3C7] text-[#92400E] font-semibold shadow-[inset_3px_0_0_0_#D97706]'
                        : 'text-[#F8FAFF] font-medium hover:bg-[#FFFBEB] hover:text-[#92400E]'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors ${
                          active
                            ? 'bg-[#FDE68A] text-[#92400E]'
                            : 'bg-[#FFFBEB] text-[#D97706] group-hover:bg-[#FEF3C7] group-hover:text-[#B45309]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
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
    <div className="edu-enhanced h-dvh overflow-hidden flex bg-[#EDF1F7]">
      {/* Desktop Sidebar */}
      <aside
        style={{
          background:
            'linear-gradient(180deg, #14254C 0%, #192D56 55%, #14254C 100%)',
        }}
        className={`hidden lg:flex h-full overflow-hidden flex-col border-r border-[#354B75] shrink-0 transition-[width] duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[276px]'
        }`}
      >
        {/* Brand Header */}
        <div className={`h-16 shrink-0 border-b border-[#354B75] flex items-center gap-2 ${collapsed ? 'justify-center px-2' : 'justify-between px-3'}`}>
          <Link
            href="/"
            className="flex items-center min-w-0 overflow-hidden"
          >
            {collapsed ? (
              <EducareLogo size={34} showText={false} darkSurface />
            ) : (
              <EducareLogo size={36} darkSurface />
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="shrink-0 relative z-10 inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#354B75] bg-[#20365F] hover:bg-[#2851BD] text-[#C5D8FF] hover:text-white transition-colors cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {renderNav(false)}

        {/* Sidebar Footer */}
        <div className="shrink-0 p-3 pb-4 border-t border-[#354B75] bg-[#14254C]/90 space-y-2">
          {!collapsed && (
            <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg bg-[#20365F] border border-[#354B75]">
              <div className="h-8 w-8 rounded-full overflow-hidden bg-[#2851BD] text-white flex items-center justify-center text-xs font-bold shrink-0">
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt={displayName}
                    width={32}
                    height={32}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#F8FAFF] truncate">
                  {displayName}
                </p>
                <p className="text-[10px] text-emerald-300 font-medium flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 inline-block" />
                  {resolvedAccountLabel}
                </p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => void handleLogout()}
            title={collapsed ? 'Logout' : undefined}
            className="w-full flex items-center justify-center lg:justify-start gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-[#FCA5A5] hover:bg-rose-500/15 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          className="edu-modal-backdrop fixed inset-0 z-50 lg:hidden flex bg-slate-900/50"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            style={{
              background:
                'linear-gradient(180deg, #14254C 0%, #192D56 55%, #14254C 100%)',
            }}
            className="edu-drawer w-[280px] max-w-[85vw] h-full flex flex-col border-r border-[#354B75]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-4 border-b border-[#354B75] flex items-center justify-between">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center min-w-0"
              >
                <EducareLogo size={40} darkSurface />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#354B75] bg-[#20365F] text-[#C5D8FF] hover:bg-[#2851BD] hover:text-white transition-colors shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderNav(true)}
            <div className="shrink-0 p-3 pb-4 border-t border-[#354B75] bg-[#14254C]/90">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-[#FCA5A5] hover:bg-rose-500/15 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
        <header className="shrink-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E7D5B3] bg-[#FAF6ED] text-[#14254C] hover:bg-[#E8EEFC] transition-colors cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 truncate">
                <span className="truncate">{currentMeta.group}</span>
                <span className="shrink-0">/</span>
                <span className="text-[#2851BD] truncate">{currentMeta.title}</span>
              </div>
              <h1 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                {currentMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0" ref={menuRef}>
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                isCounselor || user?.mobileVerified
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              {isCounselor || user?.mobileVerified ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {isCounselor
                ? 'Verified Counselor'
                : user?.mobileVerified
                  ? 'Verified Account'
                  : 'Verification Pending'}
            </span>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border border-slate-200 bg-white hover:border-[#8AA6EA] hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <span className="h-7 w-7 rounded-full overflow-hidden bg-gradient-to-br from-[#2851BD] to-[#B98B42] text-white flex items-center justify-center text-xs font-bold shrink-0">
                  {avatarUrl ? (
                    <Image
                      src={avatarUrl}
                      alt={displayName}
                      width={28}
                      height={28}
                      unoptimized
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </span>
                <span className="hidden md:inline text-xs font-semibold text-slate-800 max-w-[140px] truncate">
                  {displayName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="edu-dropdown absolute right-0 mt-2 w-52 bg-white border border-slate-200 py-1.5 z-50"
                >
                  <div className="px-3 py-2 border-b border-slate-100">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {displayName}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {user?.email ??
                        user?.mobileNumber ??
                        (isCounselor ? 'Counselor' : 'Student')}
                    </p>
                  </div>
                  {showAccountMenuLinks && (
                    <>
                      <Link
                        href="/student/profile"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-[#E8EEFC] hover:text-[#173A83]"
                      >
                        <User className="h-3.5 w-3.5" />
                        My Profile
                      </Link>
                      <Link
                        href="/student/security"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-[#E8EEFC] hover:text-[#173A83]"
                      >
                        <Shield className="h-3.5 w-3.5" />
                        Security &amp; Privacy
                      </Link>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain p-4 pb-8 sm:p-6 lg:p-8 min-w-0">
          <div className="edu-page-enter min-w-0">{children}</div>
        </main>
      </div>
    </div>
  );
}
