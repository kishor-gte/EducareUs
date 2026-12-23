'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { useAuth } from '@/providers/auth-provider';

const NAV_DROPDOWNS = [
  {
    label: 'Colleges',
    href: '/colleges',
    items: [
      { label: 'All Verified Colleges', href: '/colleges' },
      { label: 'Engineering Colleges', href: '/colleges?search=Engineering' },
      { label: 'Medical Colleges', href: '/colleges?search=Medical' },
      { label: 'Management Colleges', href: '/colleges?search=Management' },
    ],
  },
  {
    label: 'Universities',
    href: '/universities',
    items: [
      { label: 'All Universities', href: '/universities' },
      { label: 'Central Universities', href: '/universities?type=CENTRAL' },
      { label: 'State Universities', href: '/universities?type=STATE' },
      { label: 'Deemed & Private', href: '/universities?type=DEEMED' },
    ],
  },
  {
    label: 'Courses',
    href: '/courses',
    items: [
      { label: 'All Canonical Courses', href: '/courses' },
      { label: 'Undergraduate (UG)', href: '/courses?level=ug' },
      { label: 'Postgraduate (PG)', href: '/courses?level=pg' },
      { label: 'Academic Streams', href: '/streams' },
    ],
  },
  {
    label: 'Exams',
    href: '/exams',
    items: [
      { label: 'All Entrance Exams', href: '/exams' },
      { label: 'Competitive Exams', href: '/exams/competitive' },
      { label: 'Exam Calendar', href: '/exam-calendar' },
      { label: 'Check Cutoffs', href: '/cutoffs' },
    ],
  },
  {
    label: 'Admissions',
    href: '/admissions',
    items: [
      { label: 'Admission Updates', href: '/admissions' },
      { label: 'College Predictor', href: '/predictors' },
      { label: 'Compare Colleges', href: '/compare' },
    ],
  },
  {
    label: 'Counselling',
    href: '/student/packages',
    items: [
      { label: 'Counselling Packages', href: '/student/packages' },
      { label: 'Talk to a Counselor', href: '/student/messages' },
      { label: 'Student Workspace', href: '/student/dashboard' },
    ],
  },
  {
    label: 'Resources',
    href: '/blogs',
    items: [
      { label: 'Education Blogs', href: '/blogs' },
      { label: 'Latest Updates', href: '/updates' },
      { label: 'FAQs', href: '/faqs' },
      { label: 'About EducareUs', href: '/about-us' },
    ],
  },
];

export function HomeHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, isLoading } = useAuth();

  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  const workspaceHref =
    user?.role === 'ADMIN'
      ? '/admin/dashboard'
      : user?.role === 'COUNSELOR'
        ? '/counselor/dashboard'
        : '/student/dashboard';

  const workspaceLabel =
    user?.role === 'ADMIN'
      ? 'Open Admin Dashboard'
      : user?.role === 'COUNSELOR'
        ? 'Open Counselor Dashboard'
        : 'Open Student Workspace';

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    router.push('/');
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-200 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] shadow-[0_6px_24px_-8px_rgba(23,33,60,0.12)]'
          : 'bg-white border-b border-[#E2E8F0]'
      }`}
    >
      <div
        ref={navRef}
        className="w-full flex h-[clamp(3.75rem,4.4vw,4.5rem)] items-center justify-between gap-[clamp(0.5rem,1vw,1.25rem)] px-[clamp(0.75rem,2vw,3rem)]"
      >
        {/* Logo */}
        <Link href="/" className="flex items-center shrink-0">
          <Image
            src="/images/branding/educareus-logo.svg"
            alt="EducareUs — Discover · Compare · Get Guidance"
            width={190}
            height={43}
            priority
            className="h-[clamp(1.75rem,2.3vw,2.5rem)] w-auto"
          />
        </Link>

        {/* Desktop Nav (fluidly scaled from lg:1024px upwards) */}
        <nav
          className="hidden lg:flex items-center gap-[clamp(2px,0.45vw,10px)] min-w-0"
          aria-label="Homepage navigation"
        >
          {NAV_DROPDOWNS.map((group, index) => {
            const isOpen = openMenu === group.label;
            const active = pathname === group.href;
            const alignRight = index >= NAV_DROPDOWNS.length - 2;
            return (
              <div
                key={group.label}
                className="relative"
                onMouseEnter={() => setOpenMenu(group.label)}
                onMouseLeave={() => setOpenMenu(null)}
              >
                <button
                  type="button"
                  onClick={() => setOpenMenu(isOpen ? null : group.label)}
                  aria-expanded={isOpen}
                  className={`inline-flex items-center gap-[clamp(2px,0.25vw,4px)] rounded-lg px-[clamp(0.35rem,0.58vw,0.75rem)] py-[clamp(0.35rem,0.45vw,0.5rem)] text-[clamp(0.72rem,0.88vw,0.9rem)] font-medium leading-none whitespace-nowrap transition-colors ${
                    active || isOpen
                      ? 'bg-[#EEF2FF] text-[#4338CA]'
                      : 'text-[#17213C] hover:bg-slate-100 hover:text-[#4338CA]'
                  }`}
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`hidden xl:block h-[clamp(0.75rem,0.85vw,0.9rem)] w-[clamp(0.75rem,0.85vw,0.9rem)] shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div
                    className={`absolute top-full pt-1.5 w-60 z-50 ${
                      alignRight ? 'right-0' : 'left-0'
                    }`}
                  >
                    <div className="rounded-xl border border-[#E2E8F0] bg-white p-2 shadow-xl">
                      {group.items.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setOpenMenu(null)}
                          className="block rounded-lg px-3 py-2 text-sm font-medium text-[#17213C] hover:bg-[#F5F7FC] hover:text-[#4338CA] transition-colors"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Desktop Right Actions */}
        <div className="hidden lg:flex items-center gap-[clamp(0.35rem,0.55vw,0.625rem)] shrink-0">
          <Link
            href="/colleges"
            aria-label="Search colleges"
            className="inline-flex h-[clamp(2rem,2.3vw,2.375rem)] w-[clamp(2rem,2.3vw,2.375rem)] items-center justify-center rounded-lg border border-[#E2E8F0] text-[#64748B] hover:border-[#4338CA]/40 hover:text-[#4338CA] transition-colors shrink-0"
          >
            <Search className="h-[clamp(0.875rem,0.95vw,1rem)] w-[clamp(0.875rem,0.95vw,1rem)]" />
          </Link>

          {!isLoading && user ? (
            <>
              <Link
                href={workspaceHref}
                className="inline-flex h-[clamp(2rem,2.3vw,2.375rem)] items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-[clamp(0.5rem,0.75vw,0.875rem)] text-[clamp(0.72rem,0.86vw,0.875rem)] font-semibold text-[#17213C] whitespace-nowrap hover:border-[#4338CA]/40 hover:text-[#4338CA] transition-colors"
              >
                <LayoutDashboard className="h-[clamp(0.875rem,0.95vw,1rem)] w-[clamp(0.875rem,0.95vw,1rem)] text-[#4338CA] shrink-0" />
                <span>Workspace</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-[clamp(2rem,2.3vw,2.375rem)] items-center gap-1.5 rounded-lg border border-red-200 px-[clamp(0.5rem,0.75vw,0.875rem)] text-[clamp(0.72rem,0.86vw,0.875rem)] font-medium text-red-600 whitespace-nowrap hover:bg-red-50 transition-colors"
              >
                <LogOut className="h-[clamp(0.875rem,0.95vw,1rem)] w-[clamp(0.875rem,0.95vw,1rem)] shrink-0" />
                <span className="hidden xl:inline">Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-[clamp(2rem,2.3vw,2.375rem)] items-center rounded-lg border border-[#E2E8F0] bg-white px-[clamp(0.5rem,0.75vw,0.875rem)] text-[clamp(0.72rem,0.86vw,0.875rem)] font-semibold text-[#17213C] whitespace-nowrap hover:bg-slate-50 transition-colors"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="inline-flex h-[clamp(2rem,2.3vw,2.375rem)] items-center rounded-lg bg-[#4338CA] px-[clamp(0.55rem,0.75vw,0.875rem)] text-[clamp(0.72rem,0.86vw,0.875rem)] font-semibold text-white whitespace-nowrap hover:bg-[#3730A3] transition-colors"
              >
                Register
              </Link>
            </>
          )}

          <Link
            href={user ? '/student/messages' : '/student/packages'}
            className="inline-flex h-[clamp(2rem,2.3vw,2.375rem)] items-center rounded-lg bg-[#F59E0B] px-[clamp(0.6rem,0.9vw,1rem)] text-[clamp(0.72rem,0.86vw,0.875rem)] font-semibold text-white whitespace-nowrap shadow-sm hover:bg-[#D97706] transition-colors"
          >
            Get Counselling
          </Link>
        </div>

        {/* Tablet & Mobile Actions */}
        <div className="flex lg:hidden items-center gap-2 shrink-0">
          <Link
            href="/colleges"
            aria-label="Search colleges"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#64748B] hover:text-[#4338CA] transition-colors"
          >
            <Search className="h-4 w-4" />
          </Link>
          <Link
            href={user ? '/student/messages' : '/student/packages'}
            className="hidden sm:inline-flex h-9 items-center rounded-lg bg-[#F59E0B] px-3 text-[13px] font-semibold text-white whitespace-nowrap shadow-sm hover:bg-[#D97706] transition-colors"
          >
            Get Counselling
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle mobile menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#17213C] hover:bg-slate-50 transition-colors"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Tablet & Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 space-y-3 shadow-lg max-h-[82vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {NAV_DROPDOWNS.map((group) => {
              const expanded = mobileExpanded === group.label;
              return (
                <div
                  key={group.label}
                  className="rounded-lg border border-[#E2E8F0]/80 bg-[#F8FAFC] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setMobileExpanded(expanded ? null : group.label)
                    }
                    aria-expanded={expanded}
                    className="flex w-full items-center justify-between px-3 py-2.5 text-sm font-semibold text-[#17213C] hover:text-[#4338CA]"
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-150 ${
                        expanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {expanded && (
                    <div className="border-t border-[#E2E8F0]/70 bg-white px-2 py-1.5 space-y-1">
                      {group.items.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          className="block rounded-md px-2.5 py-2 text-[13px] font-medium text-[#334155] hover:bg-[#F5F7FC] hover:text-[#4338CA]"
                        >
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="border-t border-[#E2E8F0] pt-3 flex flex-col gap-2">
            <Link
              href={user ? '/student/messages' : '/student/packages'}
              onClick={() => setMobileOpen(false)}
              className="sm:hidden rounded-lg bg-[#F59E0B] py-2.5 text-center text-sm font-semibold text-white"
            >
              Get Counselling
            </Link>
            {!user ? (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg border border-[#E2E8F0] py-2.5 text-center text-sm font-semibold text-[#17213C]"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-[#4338CA] py-2.5 text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Link
                  href={workspaceHref}
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4338CA] py-2.5 text-center text-sm font-semibold text-white"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>{workspaceLabel}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 py-2.5 text-center text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
