'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { EducareLogo } from '@/components/branding/educare-logo';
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
      { label: 'Scholarship Exams', href: '/scholarship-exams' },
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
      { label: 'Education Loan Info', href: '/student/messages' },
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
      { label: 'About EducarrUs', href: '/about-us' },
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
  const [logoPreviewOpen, setLogoPreviewOpen] = useState(false);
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
        setLogoPreviewOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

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
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? 'bg-[#FAF6ED]/95 backdrop-blur-md border-b border-[#B98B42]/60 shadow-[0_8px_24px_-10px_rgba(16,36,69,0.16)]'
          : 'bg-[#FAF6ED] border-b border-[#E7D5B3]'
      }`}
    >
      <div
        ref={navRef}
        className="w-full flex h-[64px] lg:h-[70px] items-center justify-between gap-[clamp(0.75rem,1.6vw,2rem)] pl-2 sm:pl-3 lg:pl-4 pr-[clamp(0.75rem,2vw,2.5rem)]"
      >
        {/* Logo */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setLogoPreviewOpen(true)}
            aria-label="Preview EducarrUs logo"
            title="Click to view full logo"
            className="rounded-full focus:outline-none focus:ring-2 focus:ring-[#E5B85C] transition-transform hover:scale-105 cursor-pointer shrink-0"
          >
            <EducareLogo size={54} showText={false} priority />
          </button>
          <Link
            href="/"
            className="flex flex-col justify-center leading-tight whitespace-nowrap"
          >
            <span className="font-[family-name:var(--font-home-heading)] text-xl sm:text-[24px] font-extrabold tracking-[0.04em] leading-[1.15] text-[#102445]">
              Educarr<span className="text-[#E5B85C]">Us</span>
            </span>
            <span className="mt-0.5 text-[9px] sm:text-[9.5px] font-semibold tracking-[0.04em] leading-none text-[#102445]/85">
              Discover · Compare · Guide
            </span>
          </Link>
        </div>

        {/* Desktop Nav */}
        <nav
          className="hidden xl:flex flex-1 justify-center items-center gap-[clamp(2px,0.35vw,8px)] px-2 min-w-0"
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
                  className={`relative inline-flex items-center gap-1 rounded-lg px-[clamp(0.3rem,0.45vw,0.6rem)] py-2 text-[clamp(0.72rem,0.8vw,0.88rem)] font-semibold leading-none whitespace-nowrap transition-colors duration-200 ${
                    active || isOpen
                      ? 'bg-[#F2E8D5] text-[#102445]'
                      : 'text-[#102445] hover:bg-[#F2E8D5]/75 hover:text-[#2851BD]'
                  }`}
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`hidden xl:block h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#B98B42]' : ''
                    }`}
                  />
                  {(active || isOpen) && (
                    <span className="absolute bottom-0.5 left-2.5 right-2.5 h-0.5 rounded-full bg-[#B98B42]" />
                  )}
                </button>

                {isOpen && (
                  <div
                    className={`absolute top-full pt-2 w-60 z-50 ${
                      alignRight ? 'right-0' : 'left-0'
                    }`}
                  >
                    <div className="rounded-xl border border-[#E7D5B3] bg-[#FAF6ED] p-1.5 shadow-xl">
                      {group.items.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setOpenMenu(null)}
                          className="block rounded-lg px-3 py-2 text-sm font-medium text-[#102445] hover:bg-[#F2E8D5] hover:text-[#2851BD] transition-colors"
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
        <div className="hidden xl:flex items-center gap-2.5 shrink-0">

          {!isLoading && user ? (
            <>
              <Link
                href={workspaceHref}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#2851BD] bg-[#FAF6ED] px-2.5 2xl:px-3.5 text-xs 2xl:text-sm font-semibold text-[#2851BD] whitespace-nowrap hover:bg-[#E8EEFC] transition-all"
              >
                <LayoutDashboard className="h-4 w-4 text-[#2851BD] shrink-0" />
                <span>Workspace</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Logout"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-200 px-2.5 2xl:px-3.5 text-xs 2xl:text-sm font-medium text-red-600 whitespace-nowrap hover:bg-red-50 transition-colors"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span className="hidden 2xl:inline">Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-lg border border-[#2851BD] bg-[#FAF6ED] px-3.5 text-xs sm:text-sm font-semibold text-[#2851BD] whitespace-nowrap hover:bg-[#E8EEFC] transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="inline-flex h-9 items-center rounded-lg bg-[#2851BD] px-3.5 text-xs sm:text-sm font-semibold text-white whitespace-nowrap hover:bg-[#173A83] transition-colors"
              >
                Sign Up
              </Link>
            </>
          )}

          <Link
            href={user ? '/student/messages' : '/student/packages'}
            className="inline-flex h-9 items-center rounded-lg bg-[#E5B85C] px-4 text-xs sm:text-sm font-semibold text-[#102445] whitespace-nowrap shadow-xs hover:bg-[#d6a748] transition-colors"
          >
            Get Counselling
          </Link>
        </div>

        {/* Tablet & Mobile Actions */}
        <div className="flex xl:hidden items-center gap-2 shrink-0">
          <Link
            href={user ? '/student/messages' : '/student/packages'}
            className="hidden sm:inline-flex h-9 items-center rounded-lg bg-[#E5B85C] px-3 text-[13px] font-semibold text-[#102445] whitespace-nowrap shadow-xs hover:bg-[#d6a748] transition-colors"
          >
            Get Counselling
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle mobile menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7D5B3] text-[#102445] hover:bg-slate-50 transition-colors"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Tablet & Mobile Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-[#E7D5B3] bg-white px-4 py-4 space-y-3 shadow-lg max-h-[82vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {NAV_DROPDOWNS.map((group) => {
              const expanded = mobileExpanded === group.label;
              return (
                <div
                  key={group.label}
                  className="rounded-lg border border-[#E7D5B3]/80 bg-[#F8FAFC] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setMobileExpanded(expanded ? null : group.label)
                    }
                    aria-expanded={expanded}
                    className="flex w-full items-center justify-between px-3 py-2.5 text-sm font-semibold text-[#102445] hover:text-[#2851BD]"
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#526174] transition-transform duration-150 ${
                        expanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {expanded && (
                    <div className="border-t border-[#E7D5B3]/70 bg-white px-2 py-1.5 space-y-1">
                      {group.items.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          className="block rounded-md px-2.5 py-2 text-[13px] font-medium text-[#334155] hover:bg-[#FAF6ED] hover:text-[#2851BD]"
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

          <div className="border-t border-[#E7D5B3] pt-3 flex flex-col gap-2">
            <Link
              href={user ? '/student/messages' : '/student/packages'}
              onClick={() => setMobileOpen(false)}
              className="sm:hidden rounded-lg bg-[#E5B85C] py-2.5 text-center text-sm font-semibold text-white"
            >
              Get Counselling
            </Link>
            {!user ? (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg border border-[#E7D5B3] py-2.5 text-center text-sm font-semibold text-[#102445]"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-[#2851BD] py-2.5 text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Link
                  href={workspaceHref}
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2851BD] py-2.5 text-center text-sm font-semibold text-white"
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

      {/* Full Logo Preview Modal */}
      {logoPreviewOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#102445]/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="EducarrUs logo preview"
          onClick={() => setLogoPreviewOpen(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-3xl bg-[#FAF6ED] border-2 border-[#E5B85C] p-6 shadow-[0_24px_64px_rgba(16,36,69,0.45)] flex flex-col items-center text-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLogoPreviewOpen(false)}
              aria-label="Close logo preview"
              className="absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E7D5B3] bg-white text-[#102445] hover:bg-[#102445] hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="rounded-full bg-white p-2 ring-2 ring-[#E5B85C]/50 shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/branding/educareus-emblem.png"
                alt="EducarrUs full emblem"
                className="h-64 w-64 sm:h-72 sm:w-72 rounded-full object-contain"
              />
            </div>

            <div className="space-y-1">
              <p className="font-[family-name:var(--font-home-heading)] text-2xl font-extrabold tracking-[0.04em] text-[#102445]">
                Educarr<span className="text-[#E5B85C]">Us</span>
              </p>
              <p className="text-xs font-semibold tracking-wide text-[#526174]">
                Discover · Compare · Get Guidance
              </p>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
