'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronDown,
  Compass,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/providers/auth-provider';

const PRIMARY_NAV_LINKS = [
  { href: '/courses', label: 'Courses' },
  { href: '/colleges', label: 'Colleges' },
  { href: '/exams', label: 'Exams' },
  { href: '/admissions', label: 'Admissions' },
  { href: '/compare', label: 'Compare' },
  { href: '/updates', label: 'Updates' },
];

const EXPLORE_MEGA_GROUPS = [
  {
    title: 'Programmes & Pathways',
    items: [
      { label: 'All Academic Streams', href: '/streams', desc: 'Medicine, Engineering, AYUSH & more' },
      { label: 'Undergraduate Programmes', href: '/courses?level=ug', desc: 'MBBS, B.Tech, BBA, B.Sc & more' },
      { label: 'Postgraduate Programmes', href: '/courses?level=pg', desc: 'MD, M.Tech, MBA, MCA & more' },
      { label: 'Universities Directory', href: '/universities', desc: 'Central, State, Deemed & Private' },
    ],
  },
  {
    title: 'Exams & Intelligence',
    items: [
      { label: 'Scholarship Exams', href: '/scholarship-exams', desc: 'Online exams with cash scholarships' },
      { label: 'Competitive Examinations', href: '/exams/competitive', desc: 'National & state entrance tests' },
      { label: 'Exam Calendar', href: '/exam-calendar', desc: 'Confirmed & tentative schedules' },
      { label: 'Cutoffs & Ranks', href: '/cutoffs', desc: 'Round, quota & category records' },
      { label: 'Admission Predictors', href: '/predictors', desc: 'Rank-based college intelligence' },
    ],
  },
  {
    title: 'Guides & Resources',
    items: [
      { label: 'Education Blogs', href: '/blogs', desc: 'Counselling & career guides' },
      { label: 'FAQs', href: '/faqs', desc: 'Common admission questions' },
      { label: 'About EducareUs', href: '/about-us', desc: 'Our mission & data standards' },
      { label: 'Contact Support', href: '/contact-us', desc: 'Reach our counselling team' },
    ],
  },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, isLoading } = useAuth();

  const [scrolled, setScrolled] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);
  const megaRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMegaOpen(false);
    setUserMenuOpen(false);
    setMobileOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMegaOpen(false);
        setUserMenuOpen(false);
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

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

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
          ? 'bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_4px_20px_-6px_rgba(20,43,74,0.12)]'
          : 'bg-white border-b border-slate-200/70'
      }`}
    >
      <div className="mx-auto flex h-[clamp(3.75rem,4.4vw,4.5rem)] w-full max-w-[1440px] items-center justify-between gap-[clamp(0.5rem,1vw,1.25rem)] px-[clamp(0.75rem,2vw,2rem)]">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2 shrink-0 group">
          <span className="flex h-[clamp(2rem,2.3vw,2.25rem)] w-[clamp(2rem,2.3vw,2.25rem)] items-center justify-center rounded-xl bg-[#142B4A] text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
            <GraduationCap className="h-[clamp(1rem,1.2vw,1.25rem)] w-[clamp(1rem,1.2vw,1.25rem)]" />
          </span>
          <span className="font-[family-name:var(--font-heading)] text-[clamp(1rem,1.25vw,1.125rem)] font-extrabold tracking-tight text-[#172033] whitespace-nowrap">
            Educare<span className="text-[#2563EB]">Us</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-[clamp(2px,0.35vw,6px)] min-w-0" aria-label="Main navigation">
          {/* Explore Mega Menu Trigger */}
          <div className="relative" ref={megaRef}>
            <button
              type="button"
              onClick={() => setMegaOpen((prev) => !prev)}
              aria-expanded={megaOpen}
              className={`inline-flex items-center gap-1 rounded-lg px-[clamp(0.45rem,0.65vw,0.75rem)] py-2 text-[clamp(0.75rem,0.9vw,0.875rem)] font-medium whitespace-nowrap transition-colors ${
                megaOpen
                  ? 'bg-[#EFF6FF] text-[#2563EB]'
                  : 'text-[#172033] hover:bg-slate-100 hover:text-[#2563EB]'
              }`}
            >
              <Compass className="h-4 w-4 shrink-0 text-[#0D9488]" />
              <span>Explore</span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                  megaOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {megaOpen && (
              <div className="absolute left-0 top-full mt-2 w-[min(680px,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-6 shadow-xl ring-1 ring-slate-900/5">
                <div className="grid grid-cols-3 gap-6">
                  {EXPLORE_MEGA_GROUPS.map((group) => (
                    <div key={group.title}>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-3">
                        {group.title}
                      </p>
                      <ul className="space-y-2.5">
                        {group.items.map((item) => (
                          <li key={item.href}>
                            <Link
                              href={item.href}
                              onClick={() => setMegaOpen(false)}
                              className="block rounded-lg p-2 -mx-2 transition-colors hover:bg-[#EFF6FF] group"
                            >
                              <p className="text-sm font-semibold text-[#172033] group-hover:text-[#2563EB]">
                                {item.label}
                              </p>
                              <p className="text-xs text-[#64748B] mt-0.5">{item.desc}</p>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {PRIMARY_NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-[clamp(0.4rem,0.65vw,0.75rem)] py-2 text-[clamp(0.75rem,0.9vw,0.875rem)] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#EFF6FF] text-[#2563EB] font-semibold'
                    : 'text-[#64748B] hover:bg-slate-100 hover:text-[#172033]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="hidden lg:flex items-center gap-[clamp(0.35rem,0.6vw,0.75rem)] shrink-0">
          <Link
            href={user ? workspaceHref : '/student/dashboard'}
            className={`inline-flex items-center gap-1.5 rounded-lg px-[clamp(0.55rem,0.8vw,0.875rem)] py-2 text-[clamp(0.75rem,0.88vw,0.875rem)] font-semibold whitespace-nowrap transition-all ${
              pathname.startsWith('/student')
                ? 'bg-[#142B4A] text-white'
                : 'bg-[#EFF6FF] text-[#2563EB] hover:bg-[#2563EB] hover:text-white'
            }`}
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span className="hidden xl:inline">Student Workspace</span>
            <span className="xl:hidden">Workspace</span>
          </Link>

          {!isLoading && user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-[#172033] hover:bg-slate-50"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#142B4A] text-xs font-bold text-white">
                  {user.email?.[0]?.toUpperCase() || 'U'}
                </span>
                <span className="max-w-[100px] truncate">
                  {user.email?.split('@')[0] || 'Account'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                  <Link
                    href={workspaceHref}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[#172033] hover:bg-slate-100"
                  >
                    <LayoutDashboard className="h-4 w-4 text-[#2563EB]" />
                    Dashboard
                  </Link>
                  <Link
                    href="/student/profile"
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[#172033] hover:bg-slate-100"
                  >
                    <User className="h-4 w-4 text-[#64748B]" />
                    Profile
                  </Link>
                  <Link
                    href="/student/preferences"
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[#172033] hover:bg-slate-100"
                  >
                    <Settings className="h-4 w-4 text-[#64748B]" />
                    Preferences
                  </Link>
                  <hr className="my-1 border-slate-100" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm" className="text-[#172033]">
                  Sign In
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm" className="bg-[#142B4A] hover:bg-[#1e3a5f] text-white">
                  Get Started
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-[#172033]"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-4 shadow-lg max-h-[82vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-2">
            {PRIMARY_NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                  isActive(link.href)
                    ? 'bg-[#EFF6FF] text-[#2563EB] font-semibold'
                    : 'bg-slate-50 text-[#172033]'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="border-t border-slate-100 pt-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2">
              Explore Pathways
            </p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <Link href="/streams" onClick={() => setMobileOpen(false)} className="text-[#172033] py-1 hover:text-[#2563EB]">
                Academic Streams
              </Link>
              <Link href="/universities" onClick={() => setMobileOpen(false)} className="text-[#172033] py-1 hover:text-[#2563EB]">
                Universities
              </Link>
              <Link href="/cutoffs" onClick={() => setMobileOpen(false)} className="text-[#172033] py-1 hover:text-[#2563EB]">
                Cutoffs
              </Link>
              <Link href="/predictors" onClick={() => setMobileOpen(false)} className="text-[#172033] py-1 hover:text-[#2563EB]">
                Predictors
              </Link>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 flex flex-col gap-2">
            <Link
              href={user ? workspaceHref : '/student/dashboard'}
              className="flex items-center justify-center gap-2 rounded-lg bg-[#EFF6FF] px-4 py-2.5 text-sm font-semibold text-[#2563EB]"
            >
              <Sparkles className="h-4 w-4" />
              Student Workspace
            </Link>
            {!user ? (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  className="rounded-lg border border-slate-200 py-2.5 text-center text-sm font-semibold text-[#172033]"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="rounded-lg bg-[#142B4A] py-2.5 text-center text-sm font-semibold text-white"
                >
                  Get Started
                </Link>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-red-200 py-2.5 text-sm font-semibold text-red-600"
              >
                Sign Out
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
