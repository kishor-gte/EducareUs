'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronDown,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  User,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  INFORMATION_LINKS,
  InformationDropdown,
} from '@/components/layout/information-dropdown';
import { useAuth } from '@/providers/auth-provider';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/colleges', label: 'Colleges' },
  { href: '/universities', label: 'Universities' },
  { href: '/courses', label: 'Courses' },
  { href: '/exams', label: 'Exams' },
  { href: '/cutoffs', label: 'Cutoffs' },
  { href: '/careers', label: 'Careers' },
];

const EXPLORE_GROUPS = [
  {
    title: 'Education Pathways',
    items: [
      { label: 'After Class 10', href: '/pathways/after-10th' },
      { label: 'After Class 12', href: '/pathways/after-12th' },
      { label: 'After Graduation', href: '/pathways/after-graduation' },
      { label: 'PUC & Higher Secondary', href: '/pathways/after-10th' },
      { label: 'ITI & Vocational', href: '/streams/iti-vocational' },
      { label: 'Polytechnic & Diploma', href: '/streams/polytechnic-diploma' },
    ],
  },
  {
    title: 'Programmes & Exams',
    items: [
      { label: 'Undergraduate Programmes', href: '/courses?level=ug' },
      { label: 'Postgraduate Programmes', href: '/courses?level=pg' },
      { label: 'Professional Qualifications', href: '/courses?level=prof' },
      { label: 'Competitive Examinations', href: '/exams/competitive' },
      { label: 'Exam Calendar', href: '/exam-calendar' },
    ],
  },
  {
    title: 'Tools & Resources',
    items: [
      { label: 'College Comparison', href: '/compare' },
      { label: 'Admission Predictors', href: '/predictors' },
      { label: 'Education Updates', href: '/updates' },
    ],
  },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();

  const [exploreOpen, setExploreOpen] = useState(false);
  const [mobileInfoOpen, setMobileInfoOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const exploreRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        exploreRef.current &&
        !exploreRef.current.contains(e.target as Node)
      ) {
        setExploreOpen(false);
      }
      if (
        profileRef.current &&
        !profileRef.current.contains(e.target as Node)
      ) {
        setProfileOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExploreOpen(false);
        setProfileOpen(false);
        setMobileOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(`/colleges?q=${encodeURIComponent(q)}`);
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    setMobileOpen(false);
    await logout();
    router.push('/');
  };

  const dashboardHref =
    user?.role === 'ADMIN' ? '/admin/dashboard' : '/student/dashboard';
  const displayName =
    user?.adminSummary?.displayName ??
    user?.profile?.fullName ??
    user?.email ??
    'Account';

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-[var(--color-border)]">
      <div className="mx-auto max-w-[1440px] px-4 lg:px-8 h-14 flex items-center justify-between gap-4">
        {/* Left: Brand */}
        <Link
          href="/"
          className="flex items-center gap-2 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] rounded-md"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--color-primary)] text-white">
            <GraduationCap className="h-4 w-4" />
          </span>
          <span className="text-base font-bold tracking-tight text-[var(--color-text)]">
            Educare<span className="text-[var(--color-primary)]">Us</span>
          </span>
        </Link>

        {/* Centre: Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1"
        >
          {NAV_LINKS.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                  active
                    ? 'text-[var(--color-primary)] bg-[var(--color-primary-soft)]'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          {/* Explore Mega Menu */}
          <div ref={exploreRef} className="relative">
            <button
              type="button"
              aria-expanded={exploreOpen}
              aria-haspopup="true"
              onClick={() => setExploreOpen((o) => !o)}
              className={`inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                exploreOpen
                  ? 'text-[var(--color-primary)] bg-[var(--color-primary-soft)]'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)]'
              }`}
            >
              Explore
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${exploreOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {exploreOpen && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-[620px] bg-white border border-[var(--color-border)] rounded-lg p-4 shadow-lg grid grid-cols-3 gap-4 z-50">
                {EXPLORE_GROUPS.map((group) => (
                  <div key={group.title}>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] mb-2">
                      {group.title}
                    </p>
                    <ul className="space-y-1">
                      {group.items.map((link) => (
                        <li key={link.label}>
                          <Link
                            href={link.href}
                            onClick={() => setExploreOpen(false)}
                            className="block px-2 py-1 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] rounded"
                          >
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>

          <InformationDropdown />
        </nav>

        {/* Right: Search & Auth */}
        <div className="flex items-center gap-2 shrink-0">
          {searchOpen ? (
            <form
              onSubmit={handleSearch}
              className="hidden md:flex items-center gap-1"
            >
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search colleges, courses..."
                aria-label="Search EducareUs"
                autoFocus
                className="h-8 w-52 px-2.5 text-sm border border-[var(--color-border-strong)] rounded-md focus:outline-none focus:border-[var(--color-primary)]"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </Button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open search"
              className="hidden md:inline-flex items-center justify-center h-8 w-8 rounded-md text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text)] cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>
          )}

          {isAuthenticated && user ? (
            <div className="hidden lg:flex items-center gap-2" ref={profileRef}>
              <Link href={dashboardHref}>
                <Button variant="secondary" size="sm">
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  {user.role === 'ADMIN' ? 'Admin Dashboard' : 'My Dashboard'}
                </Button>
              </Link>
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={profileOpen}
                  onClick={() => setProfileOpen((p) => !p)}
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 text-sm font-medium border border-[var(--color-border)] rounded-md hover:bg-[var(--color-surface-secondary)] cursor-pointer"
                >
                  <User className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                  <span className="max-w-[120px] truncate">{displayName}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[var(--color-text-secondary)]" />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-48 bg-white border border-[var(--color-border)] rounded-md py-1 shadow-md z-50">
                    {user.role === 'STUDENT' && (
                      <>
                        <Link
                          href="/student/profile"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 px-3 py-1.5 text-sm text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)]"
                        >
                          <User className="h-3.5 w-3.5" />
                          My Profile
                        </Link>
                        <Link
                          href="/student/security"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 px-3 py-1.5 text-sm text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)]"
                        >
                          <Settings className="h-3.5 w-3.5" />
                          Account Settings
                        </Link>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-[var(--color-error)] hover:bg-[var(--color-error-soft)] cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="hidden lg:flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link href="/register">
                <Button variant="primary" size="sm">
                  Get Started
                </Button>
              </Link>
            </div>
          )}

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((m) => !m)}
            className="lg:hidden inline-flex items-center justify-center h-9 w-9 rounded-md border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)] cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[var(--color-border)] bg-white px-4 py-4 space-y-4">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search colleges, courses, exams..."
              aria-label="Mobile search"
              className="flex-1 h-9 px-3 text-sm border border-[var(--color-border-strong)] rounded-md"
            />
            <Button type="submit" size="sm">
              Search
            </Button>
          </form>

          <div className="grid grid-cols-2 gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="px-2.5 py-2 text-sm font-medium rounded-md text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/pathways"
              onClick={() => setMobileOpen(false)}
              className="px-2.5 py-2 text-sm font-medium rounded-md text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)]"
            >
              Pathways
            </Link>
          </div>

          <div className="border-t border-[var(--color-border)] pt-2">
            <button
              type="button"
              onClick={() => setMobileInfoOpen((o) => !o)}
              aria-expanded={mobileInfoOpen}
              className="w-full flex items-center justify-between px-2.5 py-2 text-sm font-semibold text-[var(--color-text)] rounded-md hover:bg-[var(--color-surface-secondary)] cursor-pointer"
            >
              <span>Information</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  mobileInfoOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            {mobileInfoOpen && (
              <div className="mt-1 grid grid-cols-1 gap-0.5 pl-3">
                {INFORMATION_LINKS.map((infoItem) => (
                  <Link
                    key={infoItem.href}
                    href={infoItem.href}
                    onClick={() => {
                      setMobileInfoOpen(false);
                      setMobileOpen(false);
                    }}
                    className="px-2.5 py-1.5 text-sm text-[var(--color-text-secondary)] rounded-md hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-primary)]"
                  >
                    {infoItem.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--color-border)] flex flex-col gap-2">
            {isAuthenticated && user ? (
              <>
                <Link href={dashboardHref} onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" className="w-full">
                    {user.role === 'ADMIN' ? 'Admin Dashboard' : 'My Dashboard'}
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  onClick={() => void handleLogout()}
                  className="w-full"
                >
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="w-full">
                    Sign In
                  </Button>
                </Link>
                <Link href="/register" onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" className="w-full">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
