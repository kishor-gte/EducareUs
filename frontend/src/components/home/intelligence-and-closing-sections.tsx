'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  Bell,
  BookmarkCheck,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Compass,
  FileSpreadsheet,
  GitCompare,
  GraduationCap,
  HelpCircle,
  HeartHandshake,
  LayoutDashboard,
  Route,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
  X,
} from 'lucide-react';
import { CompareToggleButton } from '@/components/compare/compare-toggle-button';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { useAuth } from '@/providers/auth-provider';
import {
  MODE_LABEL,
  useComparison,
  useIsHydrated,
} from '@/providers/comparison-provider';
import { discoveryService } from '@/services/discovery.service';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

function formatIsoDate(dateStr?: string | null): string {
  if (!dateStr) return 'Schedule Awaited';
  const dt = new Date(dateStr);
  if (Number.isNaN(dt.getTime())) return 'Schedule Awaited';
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function ExaminationIntelligenceSection() {
  const sectionRef = useRef<HTMLElement>(null);

  const examsQuery = useQuery({
    queryKey: ['home-examinations'],
    queryFn: () =>
      discoveryService.listExaminations({
        limit: 6,
        sort: 'name_asc',
      }),
    staleTime: 2 * 60 * 1000,
  });

  const calendarQuery = useQuery({
    queryKey: ['home-exam-calendar'],
    queryFn: () => discoveryService.listExamCalendar({}),
    staleTime: 2 * 60 * 1000,
  });

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.exam-section-reveal', {
        y: 16,
        duration: 0.55,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 85%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const exams = examsQuery.data?.items ?? [];
  const calendarEvents = (calendarQuery.data ?? []).slice(0, 4);

  return (
    <section
      ref={sectionRef}
      className="py-16 lg:py-24 bg-white border-b border-slate-200"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="exam-section-reveal flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-indigo-600">
              <CalendarClock className="h-3.5 w-3.5" />
              Examination Intelligence
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Stay ahead of every opportunity.
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Track national and state entrance examinations, conducting
              authorities, and official examination calendar dates without
              guesswork.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              href="/exam-calendar"
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-indigo-200 bg-indigo-50 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
            >
              <CalendarClock className="h-3.5 w-3.5" />
              View Exam Calendar
            </Link>
            <Link
              href="/exams"
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Explore Exams
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Published Exams */}
          <div className="exam-section-reveal lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Published Entrance Examinations
              </h3>
              <Link
                href="/exams/competitive"
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                Competitive Exams →
              </Link>
            </div>

            {examsQuery.isLoading && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2"
                  >
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-5 w-3/4" />
                  </div>
                ))}
              </div>
            )}

            {examsQuery.isError && !examsQuery.isLoading && (
              <ErrorState
                title="Unable to load examinations"
                message="Could not load published examination entries right now."
                onRetry={() => void examsQuery.refetch()}
              />
            )}

            {!examsQuery.isLoading &&
              !examsQuery.isError &&
              exams.length === 0 && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 space-y-2">
                  <p className="text-sm font-semibold text-slate-800">
                    Examination directory updates automatically as schedules are
                    published.
                  </p>
                  <p className="text-xs text-slate-600">
                    Open the Exams or Competitive Exams directory to explore
                    verified conducting authorities and upcoming national cycles.
                  </p>
                </div>
              )}

            {!examsQuery.isLoading && !examsQuery.isError && exams.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {exams.map((exam) => (
                  <article
                    key={exam.id}
                    className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-4 hover:bg-white hover:border-indigo-300 hover:shadow-sm transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                          {exam.category?.name ||
                            exam.scopeLevel ||
                            'Entrance Exam'}
                        </span>
                        <SaveBookmarkButton
                          entityType="EXAMINATION"
                          entityId={exam.id}
                          label={exam.shortName || exam.name}
                          variant="icon"
                        />
                      </div>
                      <Link
                        href={`/exams/${encodeURIComponent(exam.slug)}`}
                        className="block text-sm font-bold text-slate-900 group-hover:text-indigo-700 line-clamp-2"
                      >
                        {exam.shortName
                          ? `${exam.shortName} — ${exam.name}`
                          : exam.name}
                      </Link>
                      {exam.authority?.name && (
                        <p className="text-xs text-slate-600 truncate">
                          Authority:{' '}
                          <span className="font-medium text-slate-800">
                            {exam.authority.shortName || exam.authority.name}
                          </span>
                        </p>
                      )}
                    </div>
                    <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between text-xs">
                      <span className="text-slate-500">
                        {exam.state?.name || exam.scopeLevel || 'All India'}
                      </span>
                      <Link
                        href={`/exams/${encodeURIComponent(exam.slug)}`}
                        className="font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1"
                      >
                        View Exam
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Calendar Preview */}
          <div className="exam-section-reveal lg:col-span-5 rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50/70 via-white to-slate-50 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  Live Schedule Feed
                </p>
                <h3 className="text-lg font-bold text-slate-900">
                  Verified Exam Calendar Events
                </h3>
              </div>
              <CalendarClock className="h-5 w-5 text-indigo-600" />
            </div>

            {calendarQuery.isLoading ? (
              <div className="space-y-2.5">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-xl" />
                ))}
              </div>
            ) : calendarEvents.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
                <p className="text-sm font-semibold text-slate-800">
                  No dated calendar milestones published yet.
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  EducareUs only displays official verified dates—visit the full
                  Exam Calendar for newly announced application and exam
                  windows.
                </p>
                <Link
                  href="/exam-calendar"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline pt-1"
                >
                  Open Exam Calendar
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {calendarEvents.map((ev) => (
                  <Link
                    key={ev.id}
                    href={`/exams/${encodeURIComponent(ev.examSession.examination.slug)}`}
                    className="block rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-indigo-300 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                      <span className="text-indigo-600">
                        {ev.examSession.examination.shortName ||
                          ev.examSession.examination.name}
                      </span>
                      <span className="text-slate-500">
                        {formatIsoDate(ev.startDate)}
                        {ev.isTentative ? ' (Tentative)' : ''}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-slate-900">
                      {ev.eventName}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function AdmissionsIntelligenceSection() {
  const sectionRef = useRef<HTMLElement>(null);

  const admissionsQuery = useQuery({
    queryKey: ['home-admissions'],
    queryFn: () => discoveryService.listAdmissions({ limit: 3 }),
    staleTime: 2 * 60 * 1000,
  });

  const cutoffsQuery = useQuery({
    queryKey: ['home-cutoffs'],
    queryFn: () => discoveryService.listCutoffs({ limit: 3 }),
    staleTime: 2 * 60 * 1000,
  });

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.adm-tool-card', {
        y: 16,
        duration: 0.48,
        stagger: 0.055,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 84%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const admissions = admissionsQuery.data?.items ?? [];
  const cutoffs = cutoffsQuery.data?.items ?? [];

  const TOOLS = [
    {
      title: 'Admission Cycles & Seat Matrix',
      description:
        'Explore official counselling authorities, active rounds, and approved seat distributions.',
      href: '/admissions',
      cta: 'Explore Admissions',
      icon: FileSpreadsheet,
      liveLabel:
        admissions.length > 0
          ? `${admissionsQuery.data?.total ?? admissions.length} verified cycle(s)`
          : 'Central & State Counselling',
    },
    {
      title: 'Cutoffs & Historical Rank Trends',
      description:
        'Inspect opening and closing ranks across quotas, rounds, and reservation categories.',
      href: '/cutoffs',
      cta: 'View Cutoffs',
      icon: TrendingUp,
      liveLabel:
        cutoffs.length > 0
          ? `${cutoffsQuery.data?.total ?? cutoffs.length} verified cutoff record(s)`
          : 'Rank & Score Intelligence',
    },
    {
      title: 'Rank & Admission Predictors',
      description:
        'Evaluate admission eligibility scenarios alongside official exam and category rules.',
      href: '/predictors',
      cta: 'Open Predictors',
      icon: Sparkles,
      liveLabel: 'Guided Eligibility Tool',
    },
    {
      title: 'Side-by-Side Comparison',
      description:
        'Compare colleges, universities, or canonical programmes across verified attributes.',
      href: '/compare',
      cta: 'Compare Options',
      icon: Scale,
      liveLabel: 'Up to 4 entities',
    },
    {
      title: 'Career Pathways Explorer',
      description:
        'Connect degrees to long-term professional trajectories across regulated fields.',
      href: '/careers',
      cta: 'Explore Careers',
      icon: Route,
      liveLabel: 'Outcome Mapping',
    },
    {
      title: 'Scholarships & Financial Aid',
      description:
        'Review merit, means-based, central, and state scholarship assistance routes.',
      href: '/scholarships',
      cta: 'View Scholarships',
      icon: GraduationCap,
      liveLabel: 'Fee & Aid Guidance',
    },
  ];

  return (
    <section
      ref={sectionRef}
      className="py-16 lg:py-24 bg-[var(--color-bg)] border-b border-slate-200"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-indigo-600">
              <TrendingUp className="h-3.5 w-3.5" />
              Admissions, Seats &amp; Decision Tools
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Clarity changes everything.
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Move beyond rumours and scattered PDFs with structured admission
              cycles, cutoff intelligence, career pathways, and side-by-side
              evaluation tools.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/admissions"
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 hover:border-indigo-300"
            >
              Admissions Directory
            </Link>
            <Link
              href="/cutoffs"
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Cutoff Explorer
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.title}
                href={tool.href}
                className="adm-tool-card group rounded-2xl border border-slate-200 bg-white p-5 hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                      {tool.liveLabel}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-700">
                      {tool.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      {tool.description}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
                  {tool.cta}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>

        {(admissions.length > 0 || cutoffs.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {admissions.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    Verified Admission Cycles
                  </h3>
                  <Link
                    href="/admissions"
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    View all →
                  </Link>
                </div>
                <div className="space-y-2">
                  {admissions.map((ad) => (
                    <div
                      key={ad.id}
                      className="rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {ad.cycleName}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {ad.authority?.shortName ||
                            ad.authority?.name ||
                            'Official Authority'}
                          {ad.academicSession?.name
                            ? ` · ${ad.academicSession.name}`
                            : ''}
                        </p>
                      </div>
                      <span className="text-[11px] font-semibold text-indigo-600 shrink-0">
                        {ad.cycleCode}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {cutoffs.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    Published Cutoff Snapshots
                  </h3>
                  <Link
                    href="/cutoffs"
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Inspect Cutoffs →
                  </Link>
                </div>
                <div className="space-y-2">
                  {cutoffs.map((cu) => (
                    <div
                      key={cu.id}
                      className="rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {cu.offering?.institution?.canonicalName ||
                            cu.examination?.name ||
                            'Cutoff Record'}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {cu.offering?.programme?.shortName ||
                            cu.offering?.programme?.name ||
                            cu.cutoffType}
                          {cu.reservationCategory?.code
                            ? ` · ${cu.reservationCategory.code}`
                            : ''}
                        </p>
                      </div>
                      <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md shrink-0">
                        {cu.closingRank
                          ? `Closing Rank ${cu.closingRank}`
                          : cu.cutoffPercentage
                            ? `${cu.cutoffPercentage}%`
                            : cu.cutoffType}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

const COMPARISON_DIMENSIONS = [
  { label: 'Regulatory Verification & Approvals', leftScale: 0.94, rightScale: 0.88 },
  { label: 'Academic Programmes & Specialisations', leftScale: 0.86, rightScale: 0.78 },
  { label: 'University Affiliation & Accreditation', leftScale: 0.91, rightScale: 0.82 },
  { label: 'Admission Cycle & Quota Clarity', leftScale: 0.82, rightScale: 0.89 },
];

export function DarkComparisonShowcaseSection() {
  const isHydrated = useIsHydrated();
  const { mode, items, removeItem, clearAll } = useComparison();
  const sectionRef = useRef<HTMLElement>(null);
  const cardsGridRef = useRef<HTMLDivElement>(null);

  const collegesQuery = useQuery({
    queryKey: ['home-colleges-discovery', ''],
    queryFn: () =>
      discoveryService.listInstitutions({ limit: 6, sort: 'name_asc' }),
    staleTime: 2 * 60 * 1000,
  });

  const programmesQuery = useQuery({
    queryKey: ['public-programmes-compass'],
    queryFn: () => discoveryService.listProgrammes({}),
    staleTime: 5 * 60 * 1000,
  });

  const quickColleges = [...(collegesQuery.data?.items ?? [])]
    .sort(
      (a, b) =>
        (a.canonicalName.toUpperCase().startsWith('QAP') ? 1 : 0) -
        (b.canonicalName.toUpperCase().startsWith('QAP') ? 1 : 0),
    )
    .slice(0, 3);

  const quickProgrammes = [...(programmesQuery.data ?? [])]
    .sort(
      (a, b) =>
        (a.name.toUpperCase().startsWith('QAP') ? 1 : 0) -
        (b.name.toUpperCase().startsWith('QAP') ? 1 : 0),
    )
    .slice(0, 3);

  const selectedItems = isHydrated ? items : [];
  const activeModeLabel =
    isHydrated && mode ? MODE_LABEL[mode] : 'No category selected yet';

  // Coordinated dark section reveal + metric bar scaleX + companion panel slide-in
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      const bars = gsap.utils.toArray<HTMLElement>('.dark-metric-bar-fill');
      gsap.fromTo(
        bars,
        { scaleX: 0, transformOrigin: 'left center' },
        {
          scaleX: 1,
          duration: 0.72,
          stagger: 0.075,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 76%',
            toggleActions: 'play none none reverse',
          },
        },
      );

      gsap.from('.dark-companion-drawer', {
        x: 28,
        y: 12,
        duration: 0.68,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 78%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  // Subtle card pop when items are added/removed in live comparison
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !cardsGridRef.current || selectedItems.length === 0)
      return;

    const tiles = cardsGridRef.current.querySelectorAll('.dark-selected-tile');
    if (!tiles.length) return;
    gsap.fromTo(
      tiles,
      { scale: 0.94, y: 8 },
      {
        scale: 1,
        y: 0,
        duration: 0.35,
        stagger: 0.05,
        ease: 'back.out(1.4)',
        clearProps: 'transform',
      },
    );
  }, [selectedItems.length]);

  return (
    <section
      ref={sectionRef}
      className="py-16 lg:py-24 bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#0F172A] text-white border-b border-slate-800 overflow-hidden"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-indigo-300">
              <GitCompare className="h-3.5 w-3.5" />
              Intelligence Behind Every Decision
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Better information.
              <span className="block text-indigo-300">Better decisions.</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
              Toggle institutions or courses into your matrix and inspect how
              regulatory approvals, offerings, and admission readiness align side
              by side.
            </p>
          </div>
          <Link
            href="/compare"
            className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-indigo-600 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-500 transition-colors shrink-0 self-start md:self-auto"
          >
            Open Full Comparison Matrix
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Structured Matrix Board + Progressive Bar Choreography */}
          <div className="lg:col-span-7 rounded-3xl border border-indigo-500/30 bg-slate-900/75 p-6 sm:p-7 space-y-6 flex flex-col justify-between">
            <div className="space-y-5">
              {/* Interactive Entity Pickers */}
              <div className="space-y-3">
                {quickColleges.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Toggle Verified Colleges into Comparison
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {quickColleges.map((c) => (
                        <div
                          key={c.id}
                          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-1.5 text-xs"
                        >
                          <span className="max-w-[180px] truncate text-slate-200 font-medium">
                            {c.shortName || c.canonicalName}
                          </span>
                          <CompareToggleButton
                            mode="INSTITUTION"
                            item={{
                              id: c.id,
                              label: c.canonicalName,
                              sublabel: c.state?.name ?? null,
                            }}
                            variant="pill"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {quickProgrammes.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Or Toggle Canonical Courses
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {quickProgrammes.map((p) => (
                        <div
                          key={p.id}
                          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-1.5 text-xs"
                        >
                          <span className="max-w-[180px] truncate text-slate-200 font-medium">
                            {p.shortName || p.name}
                          </span>
                          <CompareToggleButton
                            mode="PROGRAMME"
                            item={{
                              id: p.id,
                              label: p.shortName
                                ? `${p.shortName} — ${p.name}`
                                : p.name,
                              sublabel: p.stream?.name ?? null,
                            }}
                            variant="pill"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Reference-Aligned Side-by-Side Comparison Bars */}
              <div className="rounded-2xl border border-slate-800 bg-slate-950/55 p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2.5">
                  <span className="font-bold text-indigo-300">
                    Evaluation Dimension
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-300">
                    <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      VS
                    </span>
                    Side-by-Side Readiness
                  </span>
                </div>

                <div className="space-y-3">
                  {COMPARISON_DIMENSIONS.map((dim) => (
                    <div key={dim.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-300">
                        <span className="font-medium">{dim.label}</span>
                        <span className="text-indigo-300 font-semibold">
                          Verified Schema
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="dark-metric-bar-fill h-full rounded-full bg-indigo-500"
                            style={{ width: `${dim.leftScale * 100}%` }}
                          />
                        </div>
                        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="dark-metric-bar-fill h-full rounded-full bg-indigo-300"
                            style={{ width: `${dim.rightScale * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Companion Matrix Preview Drawer (Slides In Coordinated) */}
          <div
            data-pathway-target="dark-matrix"
            className="dark-companion-drawer lg:col-span-5"
          >
            <div className="h-full rounded-3xl border border-indigo-400/35 bg-slate-900/90 backdrop-blur-xs p-6 sm:p-7 space-y-5 shadow-2xl flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                      Live Comparison Matrix
                    </p>
                    <p className="text-sm font-semibold text-white">
                      {activeModeLabel} ({selectedItems.length}/4 selected)
                    </p>
                  </div>
                  {selectedItems.length > 0 && (
                    <button
                      type="button"
                      onClick={clearAll}
                      className="text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {selectedItems.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/60 p-6 text-center space-y-2.5">
                    <Scale className="h-8 w-8 text-indigo-400 mx-auto" />
                    <p className="text-sm font-semibold text-white">
                      Select any 2 colleges, universities, or courses to preview
                      comparison here.
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Your choices sync straight into the persistent bottom
                      comparison tray across every directory.
                    </p>
                  </div>
                ) : (
                  <div
                    ref={cardsGridRef}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                  >
                    {selectedItems.map((it) => (
                      <div
                        key={it.id}
                        className="dark-selected-tile rounded-2xl border border-indigo-500/40 bg-slate-800/90 p-4 flex flex-col justify-between gap-2 shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-white line-clamp-2">
                            {it.label}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeItem(it.id)}
                            aria-label={`Remove ${it.label}`}
                            className="text-slate-400 hover:text-white cursor-pointer shrink-0"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-300 pt-2 border-t border-slate-700/80">
                          <span className="truncate">
                            {it.sublabel || 'Verified Entity'}
                          </span>
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold shrink-0">
                            <ShieldCheck className="h-3 w-3" />
                            Ready
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-400">
                  Side-by-side matrix compares all published records
                </span>
                <Link
                  href="/compare"
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-white text-slate-900 text-xs font-bold hover:bg-indigo-50 transition-colors shrink-0"
                >
                  Compare Now
                  <ArrowRight className="h-3.5 w-3.5 text-indigo-600" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function WorkspaceUpdatesGuidanceSection() {
  const { user, isAuthenticated } = useAuth();
  const dashboardHref =
    user?.role === 'ADMIN' ? '/admin/dashboard' : '/student/dashboard';
  const displayName =
    user?.adminSummary?.displayName ??
    user?.profile?.fullName ??
    user?.email ??
    'Student';

  return (
    <section className="py-16 lg:py-24 bg-white border-b border-slate-200">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Personal Academic Workspace (Auth-Aware) */}
        <div className="rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-white to-slate-50 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-indigo-600">
              <UserCheck className="h-3.5 w-3.5" />
              Personal Academic Workspace
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Your ambitions. Your opportunities. Your space.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              {isAuthenticated && user
                ? `Welcome back, ${displayName}. Keep your seven-step academic profile up to date, manage saved shortlists, and track your chosen entrance examinations in one place.`
                : 'Build a structured seven-step student profile covering personal background, education history, and exam participation to organise your shortlists and comparisons.'}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {isAuthenticated && user ? (
                <>
                  <Link
                    href={dashboardHref}
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    Go to My Dashboard
                  </Link>
                  {user.role === 'STUDENT' && (
                    <>
                      <Link
                        href="/student/profile"
                        className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:border-indigo-300"
                      >
                        My Profile Wizard
                      </Link>
                      <Link
                        href="/student/shortlist"
                        className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:border-indigo-300"
                      >
                        <BookmarkCheck className="h-4 w-4 text-indigo-600" />
                        Saved Shortlist
                      </Link>
                    </>
                  )}
                </>
              ) : (
                <>
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors"
                  >
                    Create Free Student Account
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:border-indigo-300"
                  >
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                icon: CheckCircle2,
                title: '7-Step Academic Profile',
                text: 'Structured tracking of academic stage, exams & preferences.',
              },
              {
                icon: BookmarkCheck,
                title: 'Persistent Shortlist',
                text: 'Bookmark verified colleges, universities, courses & exams.',
              },
              {
                icon: GitCompare,
                title: 'Saved Comparisons',
                text: 'Compare up to four shortlisted academic choices side by side.',
              },
              {
                icon: ShieldCheck,
                title: 'Protected Student Privacy',
                text: 'OTP-verified registration with optional MFA account security.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1.5 shadow-2xs"
                >
                  <Icon className="h-4 w-4 text-indigo-600" />
                  <p className="text-xs font-bold text-slate-900">
                    {card.title}
                  </p>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {card.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Human Educational Guidance + Admission Updates Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-slate-50/70 p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-center">
            <div
              data-thread-anchor="guidance-photo"
              className="relative h-52 w-full sm:w-52 shrink-0 rounded-2xl overflow-hidden shadow-sm border border-slate-200"
            >
              <Image
                src="/images/guidance-counselor.jpg"
                alt="Educator mentoring an Indian student with academic pathway charts"
                fill
                sizes="(max-width: 640px) 100vw, 208px"
                className="object-cover"
              />
            </div>
            <div className="space-y-3">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600">
                <HeartHandshake className="h-3.5 w-3.5" />
                Thoughtful Guidance
              </p>
              <h3 className="text-2xl font-bold text-slate-900">
                Technology structures discovery. Understanding guides decisions.
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Great education decisions happen when students and families
                have clean, verified facts rather than commercial pressure. Use
                EducareUs guides across pathways, careers, and official admission
                rules to discuss choices with clarity.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/careers"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  Explore Career Guidance
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-indigo-600 hover:underline"
                >
                  Contact Support Team →
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600">
                <Bell className="h-3.5 w-3.5" />
                Education &amp; Admission Updates
              </p>
              <h3 className="text-xl font-bold text-slate-900">
                Official circulars &amp; platform releases
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Follow verified updates covering admission counselling notices,
                exam calendar additions, and newly published institution
                records.
              </p>
              <div className="space-y-2 pt-2">
                <Link
                  href="/updates"
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40"
                >
                  <span>Admission &amp; Policy Updates Feed</span>
                  <ArrowRight className="h-3.5 w-3.5 text-indigo-600" />
                </Link>
                <Link
                  href="/about"
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40"
                >
                  <span>How EducareUs Verifies Official Sources</span>
                  <ArrowRight className="h-3.5 w-3.5 text-indigo-600" />
                </Link>
              </div>
            </div>
            <Link
              href="/updates"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
            >
              View All Updates
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

const HOME_FAQS = [
  {
    q: 'How does EducareUs verify institution, course, and university information?',
    a: 'Every institution, university, and programme published on EducareUs is curated in the administration workspace against statutory and official sources—such as institutional prospectuses, UGC, AICTE, NMC, DCI, NCISM, NCH, NIRF, and NAAC records—and must pass verification before publication.',
  },
  {
    q: 'Is creating a Student Account required to browse colleges and courses?',
    a: 'No. Public directories across Colleges, Universities, Courses, Streams, Examinations, Admissions, and Cutoffs are open to everyone. Creating a free student account unlocks saved Shortlists, your 7-step academic profile wizard, and personalised dashboard tracking.',
  },
  {
    q: 'Can I compare medical, AYUSH, engineering, and management options side by side?',
    a: 'Yes. Select up to four colleges, universities, or programmes anywhere across the platform to populate your Comparison Tray and inspect them side by side in the dedicated comparison view.',
  },
  {
    q: 'What if official fee or sanctioned intake data is not yet confirmed for an institute?',
    a: 'EducareUs never fabricates unconfirmed figures. Unverified or awaited fields are clearly marked so students and parents always know which values are backed by verified official sources.',
  },
];

export function HomeFaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="py-16 lg:py-20 bg-[var(--color-bg)] border-b border-slate-200">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-3">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-indigo-600">
              <HelpCircle className="h-3.5 w-3.5" />
              Frequently Asked Questions
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Questions students &amp; families ask.
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Clear answers about verification standards, public directories,
              student privacy, and comparison tools.
            </p>
            <Link
              href="/faq"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline pt-1"
            >
              Read Full FAQ Directory
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="lg:col-span-8 space-y-3">
            {HOME_FAQS.map((item, idx) => {
              const isOpen = openIdx === idx;
              const panelId = `home-faq-panel-${idx}`;
              const btnId = `home-faq-btn-${idx}`;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
                >
                  <h3>
                    <button
                      id={btnId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenIdx(isOpen ? null : idx)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer"
                    >
                      <span className="text-sm font-bold text-slate-900">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-indigo-600 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </h3>
                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={btnId}
                      className="px-5 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3"
                    >
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ClosingCtaSection() {
  const closingRef = useRef<HTMLElement>(null);
  const { isAuthenticated, user } = useAuth();
  const dashboardHref =
    user?.role === 'ADMIN' ? '/admin/dashboard' : '/student/dashboard';

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (typeof window !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        ScrollTrigger.refresh();
      });
    }

    if (prefersReduced || !closingRef.current) return;

    const ctx = gsap.context(() => {
      const paths = gsap.utils.toArray<SVGPathElement>('.closing-circuit-path');
      paths.forEach((p) => {
        const len = p.getTotalLength();
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
      });

      gsap.set('.closing-endpoint-dot', { scale: 0, transformOrigin: 'center' });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: closingRef.current,
          start: 'top 80%',
          toggleActions: 'play none none reverse',
        },
      });

      tl.to(paths, {
        strokeDashoffset: 0,
        duration: 1.15,
        stagger: 0.08,
        ease: 'power2.out',
      })
        .to(
          '.closing-endpoint-dot',
          {
            scale: 1,
            duration: 0.35,
            stagger: 0.08,
            ease: 'back.out(2)',
          },
          '-=0.45',
        )
        .from(
          '.closing-plane-glide',
          {
            x: -18,
            y: 22,
            scale: 0.8,
            duration: 0.85,
            ease: 'power3.out',
            clearProps: 'transform',
          },
          0.15,
        );
    }, closingRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={closingRef}
      className="relative overflow-hidden bg-[#1E1B4B] text-white pt-20 pb-24"
    >
      {/* Background Graduate Photography + Soft Indigo Atmospheric Layer */}
      <Image
        src="/images/graduate-sunset.jpg"
        alt="Indian graduates looking towards bright sunlit campus horizon"
        fill
        sizes="100vw"
        className="object-cover opacity-20"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/95 via-[#1E1B4B]/85 to-[#312E81]/80" />

      {/* Symmetric Multi-Branch Converging Circuit Lines (Matches Reference Closing Chapter) */}
      <svg
        viewBox="0 0 1200 320"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
        className="absolute inset-0 h-full w-full pointer-events-none opacity-65"
      >
        {/* Left Converging Branches */}
        <path
          d="M 0 110 C 120 110, 140 218, 250 218 L 495 218"
          stroke="#818CF8"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="closing-circuit-path"
        />
        <path
          d="M 0 218 L 285 218 C 350 218, 390 250, 495 250"
          stroke="#A5B4FC"
          strokeWidth="2"
          strokeLinecap="round"
          className="closing-circuit-path"
        />

        {/* Right Converging Branches */}
        <path
          d="M 1200 110 C 1080 110, 1060 218, 950 218 L 705 218"
          stroke="#818CF8"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="closing-circuit-path"
        />
        <path
          d="M 1200 218 L 915 218 C 850 218, 810 250, 705 250"
          stroke="#A5B4FC"
          strokeWidth="2"
          strokeLinecap="round"
          className="closing-circuit-path"
        />

        {/* Glowing Symmetrical Endpoint Nodes Flanking Center CTA */}
        <circle
          cx="495"
          cy="218"
          r="5"
          fill="#818CF8"
          className="closing-endpoint-dot"
        />
        <circle
          cx="705"
          cy="218"
          r="5"
          fill="#818CF8"
          className="closing-endpoint-dot"
        />
        <circle
          cx="495"
          cy="250"
          r="4"
          fill="#C7D2FE"
          className="closing-endpoint-dot"
        />
        <circle
          cx="705"
          cy="250"
          r="4"
          fill="#C7D2FE"
          className="closing-endpoint-dot"
        />
      </svg>

      <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/40 bg-indigo-500/20 px-3.5 py-1 text-xs font-semibold text-indigo-200">
          <Compass className="h-3.5 w-3.5" />
          All-India Higher Education Companion
        </span>

        <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white max-w-3xl mx-auto leading-tight">
          The future isn&apos;t found.
          <span className="block text-indigo-300 mt-1">It&apos;s built.</span>
        </h2>

        <p className="text-sm sm:text-base text-slate-200 max-w-xl mx-auto leading-relaxed">
          Begin your academic journey with verified courses, accredited Indian
          colleges, transparent admission insights, and your own personalised
          student workspace.
        </p>

        <div
          data-pathway-target="closing-cta"
          className="flex flex-wrap items-center justify-center gap-3 pt-2"
        >
          {isAuthenticated && user ? (
            <>
              <Link
                href={dashboardHref}
                className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-white text-indigo-950 text-sm font-bold hover:bg-indigo-50 transition-colors shadow-lg"
              >
                <LayoutDashboard className="h-4 w-4 text-indigo-600" />
                Go to My Dashboard
              </Link>
              <Link
                href="/colleges"
                className="inline-flex items-center gap-1.5 h-11 px-5 rounded-xl border border-indigo-300/50 bg-indigo-950/60 text-sm font-semibold text-white hover:bg-indigo-900/70 transition-colors"
              >
                Discover Colleges
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-white text-indigo-950 text-sm font-bold hover:bg-indigo-50 transition-colors shadow-lg"
              >
                Create Free Student Account
                <ArrowRight className="h-4 w-4 text-indigo-600" />
              </Link>
              <Link
                href="/pathways"
                className="inline-flex items-center gap-1.5 h-11 px-5 rounded-xl border border-indigo-300/50 bg-indigo-950/60 text-sm font-semibold text-white hover:bg-indigo-900/70 transition-colors"
              >
                Explore Pathways
              </Link>
            </>
          )}
        </div>

        {/* Upward-Gliding Directional Paper-Plane Vector (Matches Video Closing Arrow) */}
        <div
          aria-hidden="true"
          className="closing-plane-glide inline-flex items-center justify-center pt-1 text-indigo-300/90"
        >
          <Send className="h-7 w-7 -rotate-12 stroke-[2]" />
        </div>
      </div>
    </section>
  );
}
