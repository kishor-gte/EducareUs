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
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const workspaceHref =
    user?.role === 'ADMIN'
      ? '/admin/dashboard'
      : user?.role === 'COUNSELOR'
        ? '/counselor/dashboard'
        : '/student/dashboard';

  const handleLogout = async () => {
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
        className="w-full flex h-16 items-center justify-between gap-3 px-[clamp(16px,2vw,48px)]"
      >
        {/* Logo */}
        <Link href="/" className="flex items-center shrink-0">
          <Image
            src="/images/branding/educareus-logo.svg"
            alt="EducareUs — Discover · Compare · Get Guidance"
            width={190}
            height={43}
            priority
            className="h-8 sm:h-9 xl:h-10 w-auto"
          />
        </Link>

        {/* Desktop Nav */}
        <nav
          className="hidden xl:flex items-center gap-[clamp(4px,0.6vw,12px)] min-w-0"
          aria-label="Homepage navigation"
        >
          {NAV_DROPDOWNS.map((group) => {
            const isOpen = openMenu === group.label;
            const active = pathname === group.href;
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
                  className={`inline-flex items-center gap-1 rounded-lg px-2 xl:px-2.5 py-2 text-[13px] xl:text-sm font-medium whitespace-nowrap transition-colors ${
                    active || isOpen
                      ? 'bg-[#EEF2FF] text-[#4338CA]'
                      : 'text-[#17213C] hover:bg-slate-100 hover:text-[#4338CA]'
                  }`}
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="absolute left-0 top-full pt-1.5 w-60 z-50">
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

        {/* Right Actions */}
        <div className="hidden xl:flex items-center gap-2 shrink-0">
          <Link
            href="/colleges"
            aria-label="Search colleges"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#64748B] hover:border-[#4338CA]/40 hover:text-[#4338CA] transition-colors shrink-0"
          >
            <Search className="h-4 w-4" />
          </Link>

          {!isLoading && user ? (
            <>
              <Link
                href={workspaceHref}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-[13px] xl:text-sm font-semibold text-[#17213C] whitespace-nowrap hover:border-[#4338CA]/40 hover:text-[#4338CA] transition-colors"
              >
                <LayoutDashboard className="h-4 w-4 text-[#4338CA]" />
                <span>Workspace</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-[13px] xl:text-sm font-medium text-red-600 whitespace-nowrap hover:bg-red-50 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-lg border border-[#E2E8F0] bg-white px-3 text-[13px] xl:text-sm font-semibold text-[#17213C] whitespace-nowrap hover:bg-slate-50 transition-colors"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="inline-flex h-9 items-center rounded-lg bg-[#4338CA] px-3 text-[13px] xl:text-sm font-semibold text-white whitespace-nowrap hover:bg-[#3730A3] transition-colors"
              >
                Register
              </Link>
            </>
          )}

          <Link
            href={user ? '/student/messages' : '/student/packages'}
            className="inline-flex h-9 items-center rounded-lg bg-[#F59E0B] px-3.5 text-[13px] xl:text-sm font-semibold text-white whitespace-nowrap shadow-sm hover:bg-[#D97706] transition-colors"
          >
            Get Counselling
          </Link>
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle mobile menu"
          aria-expanded={mobileOpen}
          className="inline-flex xl:hidden h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#17213C]"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 space-y-4 shadow-lg max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {NAV_DROPDOWNS.map((group) => (
              <Link
                key={group.label}
                href={group.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg bg-[#F5F7FC] px-3 py-2.5 text-sm font-semibold text-[#17213C] hover:text-[#4338CA]"
              >
                {group.label}
              </Link>
            ))}
          </div>

          <div className="border-t border-[#E2E8F0] pt-3 flex flex-col gap-2">
            <Link
              href={user ? '/student/messages' : '/student/packages'}
              onClick={() => setMobileOpen(false)}
              className="rounded-lg bg-[#F59E0B] py-2.5 text-center text-sm font-semibold text-white"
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
              <Link
                href={workspaceHref}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg bg-[#4338CA] py-2.5 text-center text-sm font-semibold text-white"
              >
                Open Student Workspace
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
