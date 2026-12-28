'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarClock,
  GitCompare,
  Layers,
  MapPin,
  Route,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

interface JourneyStep {
  step: string;
  title: string;
  caption: string;
  detail: string;
  chips?: string[];
  previewCategory: string;
  previewSummary: string;
  previewMetrics: Array<{ label: string; value: string }>;
  href: string;
  ctaLabel: string;
  icon: React.ElementType;
}

const JOURNEY_STEPS: JourneyStep[] = [
  {
    step: '01',
    title: 'Discover Interests',
    caption: 'Align strengths with India’s real academic landscape',
    detail:
      'Start with career pathways instead of random advice. Inspect how clinical, technical, management, and civic careers map cleanly to verified degrees.',
    previewCategory: 'Career Alignment',
    previewSummary: 'Map aptitude to regulated academic pathways across India',
    previewMetrics: [
      { label: 'Focus', value: 'Clinical · Engineering · Management' },
      { label: 'Workflow', value: 'Interest-to-Degree Mapping' },
    ],
    href: '/streams',
    ctaLabel: 'Explore Education Streams',
    icon: Sparkles,
  },
  {
    step: '02',
    title: 'Choose Education Stage',
    caption: 'After Class 10, Class 12, or Graduation',
    detail:
      'Filter options by where you stand today—whether entering PUC/Polytechnic, professional UG degrees, or postgraduate specialisation.',
    previewCategory: 'Stage Filtering',
    previewSummary: 'Structured academic progression from foundation to PG',
    previewMetrics: [
      { label: 'Entry Points', value: 'Class 10 · Class 12 · Graduate' },
      { label: 'Eligibility Check', value: 'Prerequisite & Lateral-Entry Rules' },
    ],
    href: '/colleges',
    ctaLabel: 'Browse Institutions',
    icon: Route,
  },
  {
    step: '03',
    title: 'Select Academic Stream',
    caption: 'Medicine, AYUSH, Engineering, Management, Law & more',
    detail:
      'Explore canonical streams backed by statutory regulators including NMC, DCI, NCISM, NCH, AICTE, UGC, and BCI.',
    previewCategory: 'Statutory Taxonomy',
    previewSummary: 'Regulatory alignment from Central & State councils',
    previewMetrics: [
      { label: 'Regulators', value: 'NMC · DCI · NCISM · NCH · AICTE · UGC' },
      { label: 'Master Data', value: 'Zero Duplicate Taxonomy' },
    ],
    href: '/streams',
    ctaLabel: 'Browse All Streams',
    icon: Layers,
  },
  {
    step: '04',
    title: 'Compare Canonical Courses',
    caption: 'MBBS, BDS, BAMS, BHMS, B.Tech, BBA, MBA, MCA',
    detail:
      'Review canonical qualifications, duration, study modes, and which published colleges actually offer each programme.',
    chips: ['MBBS', 'B.Tech', 'BAMS', 'MBA', 'MCA'],
    previewCategory: 'Programme Verification',
    previewSummary: 'Inspect qualification duration, modes & approved institutions',
    previewMetrics: [
      { label: 'Medical & AYUSH', value: 'MBBS · MD · BDS · MDS · BAMS · BHMS' },
      { label: 'Tech & Mgmt', value: 'B.Tech · M.Tech · BBA · MBA · BCA · MCA' },
    ],
    href: '/courses',
    ctaLabel: 'Explore Canonical Courses',
    icon: BookOpen,
  },
  {
    step: '05',
    title: 'Explore Verified Colleges',
    caption: 'Public universities, INIs & state institutions',
    detail:
      'Search published institutions by state, district, ownership, university affiliation, and statutory accreditation.',
    previewCategory: 'Institution Directory',
    previewSummary: 'Published & verified campuses with location & affiliation',
    previewMetrics: [
      { label: 'Geography', value: '28 States & 8 Union Territories' },
      { label: 'Filters', value: 'Stream · Ownership · University · State' },
    ],
    href: '/colleges',
    ctaLabel: 'Browse Colleges Directory',
    icon: Building2,
  },
  {
    step: '06',
    title: 'Discover Entrance Examinations',
    caption: 'National & state qualifying tests and schedules',
    detail:
      'Stay organised with national and state-level examinations and track official published exam calendar events.',
    chips: ['NEET', 'JEE', 'CAT', 'GATE'],
    previewCategory: 'Exam Calendar Sync',
    previewSummary: 'Verified examination authorities & official calendar windows',
    previewMetrics: [
      { label: 'Coverage', value: 'National · State · University Tests' },
      { label: 'Tracking', value: 'Tentative & Confirmed Official Dates' },
    ],
    href: '/exam-calendar',
    ctaLabel: 'Open Exam Calendar',
    icon: CalendarClock,
  },
  {
    step: '07',
    title: 'Analyse Admissions & Cutoffs',
    caption: 'Counselling rounds, seat matrices & historical ranks',
    detail:
      'Evaluate real published admission cycles, counselling schedules, and category-wise cutoff trends before locking choices.',
    previewCategory: 'Counselling Intelligence',
    previewSummary: 'Central & state rounds, seat matrices & opening/closing ranks',
    previewMetrics: [
      { label: 'Data Points', value: 'Round · Quota · Category · Rank' },
      { label: 'Transparency', value: 'Source-Backed Official Records' },
    ],
    href: '/cutoffs',
    ctaLabel: 'View Cutoffs & Admissions',
    icon: TrendingUp,
  },
  {
    step: '08',
    title: 'Make an Informed Decision',
    caption: 'Shortlist and compare side by side',
    detail:
      'Save shortlisted colleges, universities, courses, and exams to your student workspace and run clear multi-item comparisons.',
    previewCategory: 'Decision Matrix',
    previewSummary: 'Side-by-side institutional & programme evaluation',
    previewMetrics: [
      { label: 'Compare Capacity', value: 'Up to 4 Institutions / Courses' },
      { label: 'Student Workspace', value: 'Saved Shortlist & 7-Step Profile' },
    ],
    href: '/compare',
    ctaLabel: 'Launch Comparison Tool',
    icon: GitCompare,
  },
];

// Spine geometry inside SVG viewBox="0 0 96 656" (8 rows x 82px each)
const ROW_HEIGHT = 82;
const NODE_POINTS = JOURNEY_STEPS.map((_, i) => ({
  x: i % 2 === 0 ? 28 : 68,
  y: i * ROW_HEIGHT + ROW_HEIGHT / 2,
}));

const S_CURVE_PATH = NODE_POINTS.reduce((acc, pt, i) => {
  if (i === 0) return `M ${pt.x} ${pt.y}`;
  const prev = NODE_POINTS[i - 1];
  const midY = (prev.y + pt.y) / 2;
  return `${acc} C ${prev.x} ${midY}, ${pt.x} ${midY}, ${pt.x} ${pt.y}`;
}, '');

export function EcosystemTransitionStrip() {
  const pillars = [
    {
      icon: Route,
      label: 'Academic Streams',
      value: 'Engineering · Medical · Law',
      href: '/streams',
    },
    {
      icon: BookOpen,
      label: 'Canonical Courses',
      value: 'NMC · AICTE · UGC Aligned',
      href: '/courses',
    },
    {
      icon: Building2,
      label: 'Verified Institutions',
      value: 'Colleges & Universities',
      href: '/colleges',
    },
    {
      icon: TrendingUp,
      label: 'Admission Intelligence',
      value: 'Exams · Seats · Cutoffs',
      href: '/admissions',
    },
  ];

  return (
    <section
      aria-label="Connected Academic Ecosystem"
      className="bg-slate-900 text-white border-b border-slate-800"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Link
                key={pillar.label}
                href={pillar.href}
                className="group flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-800/50 px-4 py-2.5 hover:border-indigo-500/60 hover:bg-indigo-950/50 transition-colors"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    {pillar.label}
                  </p>
                  <p className="text-xs font-semibold text-white truncate">
                    {pillar.value}
                  </p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-indigo-300 ml-auto shrink-0 transition-transform group-hover:translate-x-0.5" />
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function AmbitionToAdmissionSection() {
  const containerRef = useRef<HTMLElement>(null);
  const sCurveRef = useRef<SVGPathElement>(null);
  const trackerDotRef = useRef<SVGCircleElement>(null);
  const previewWrapRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [scrollUnlockedIndex, setScrollUnlockedIndex] = useState(0);
  const manualPinRef = useRef(false);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !containerRef.current || !sCurveRef.current) {
      return;
    }

    const curve = sCurveRef.current;
    const len = curve.getTotalLength();

    const ctx = gsap.context(() => {
      gsap.set(curve, { strokeDasharray: len, strokeDashoffset: len });

      gsap.to(curve, {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: '.journey-timeline-track',
          start: 'top 68%',
          end: 'bottom 68%',
          scrub: 0.45,
          onUpdate: (self) => {
            const p = self.progress;
            // Move tracking dot along the real SVG S-curve path in lockstep with scroll
            if (trackerDotRef.current) {
              const pt = curve.getPointAtLength(Math.min(len, Math.max(0, p * len)));
              trackerDotRef.current.setAttribute('cx', String(pt.x));
              trackerDotRef.current.setAttribute('cy', String(pt.y));
            }
            const nextStep = Math.min(
              JOURNEY_STEPS.length - 1,
              Math.max(0, Math.floor(p * (JOURNEY_STEPS.length - 0.15))),
            );
            setScrollUnlockedIndex(nextStep);

            const curY = window.scrollY;
            if (Math.abs(curY - lastScrollYRef.current) > 45) {
              manualPinRef.current = false;
            }
            if (!manualPinRef.current) {
              setActiveIndex(nextStep);
            }
            lastScrollYRef.current = curY;
          },
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  // Synchronised right-hand workspace preview reveal on active milestone transition
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !previewWrapRef.current) return;

    gsap.fromTo(
      previewWrapRef.current.querySelectorAll('.journey-preview-animate'),
      { y: 10, opacity: 0.35 },
      {
        y: 0,
        opacity: 1,
        duration: 0.35,
        stagger: 0.05,
        ease: 'power2.out',
        clearProps: 'opacity,transform',
      },
    );
  }, [activeIndex]);

  const handleManualSelect = (idx: number) => {
    manualPinRef.current = true;
    lastScrollYRef.current = typeof window !== 'undefined' ? window.scrollY : 0;
    setActiveIndex(idx);
  };

  const current = JOURNEY_STEPS[activeIndex] ?? JOURNEY_STEPS[0];
  const CurrentIcon = current.icon;

  return (
    <section
      ref={containerRef}
      className="py-16 lg:py-24 bg-white border-b border-slate-200"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-indigo-600">
            <MapPin className="h-3.5 w-3.5" />
            From Ambition to Admission
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Every journey begins with a question.
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Scroll along the continuous pathway—or select any step—to see how
            EducarrUs connects career discovery, verified programmes, exams, and
            comparisons into one guided progression.
          </p>
        </div>

        {/* Left: True Vertical Sinuous S-Curve Spine + 8 Steps | Right: Sticky Synchronised Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <div className="journey-timeline-track lg:col-span-7 relative flex">
            {/* Desktop Continuous Vertical S-Curve SVG Spine */}
            <div className="hidden sm:block relative w-24 shrink-0 select-none">
              <svg
                viewBox={`0 0 96 ${ROW_HEIGHT * JOURNEY_STEPS.length}`}
                className="w-24 h-full overflow-visible"
                aria-hidden="true"
              >
                {/* Faint inactive background S-curve */}
                <path
                  d={S_CURVE_PATH}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                {/* Scroll-scrubbed animated indigo S-curve */}
                <path
                  ref={sCurveRef}
                  d={S_CURVE_PATH}
                  fill="none"
                  stroke="#4F46E5"
                  strokeWidth="4"
                  strokeLinecap="round"
                />

                {/* Step Anchor Nodes Along the Exact S-Curve Coordinates */}
                {NODE_POINTS.map((pt, idx) => {
                  const isReached =
                    idx <= scrollUnlockedIndex || idx === activeIndex;
                  const isCurrent = idx === activeIndex;
                  return (
                    <g key={idx}>
                      {isCurrent && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="13"
                          fill="#4F46E5"
                          fillOpacity="0.16"
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isCurrent ? 7.5 : 6}
                        fill={isReached ? '#4F46E5' : '#FFFFFF'}
                        stroke="#4F46E5"
                        strokeWidth={isReached ? 3 : 2}
                        className="transition-all duration-300"
                      />
                      {isReached && (
                        <circle cx={pt.x} cy={pt.y} r="2.5" fill="#FFFFFF" />
                      )}
                    </g>
                  );
                })}

                {/* Travelling Luminous Scroll Indicator Dot */}
                <circle
                  ref={trackerDotRef}
                  cx={NODE_POINTS[0].x}
                  cy={NODE_POINTS[0].y}
                  r="4.5"
                  fill="#818CF8"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              </svg>
            </div>

            {/* 8 Connected Milestone Items Aligned to Row Height */}
            <div className="flex-1 flex flex-col">
              {JOURNEY_STEPS.map((item, idx) => {
                const Icon = item.icon;
                const isReached =
                  idx <= scrollUnlockedIndex || idx === activeIndex;
                const isActive = idx === activeIndex;

                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => handleManualSelect(idx)}
                    aria-pressed={isActive}
                    className={`group w-full min-h-[82px] text-left rounded-2xl border px-4 py-3 mb-0 transition-all duration-300 cursor-pointer flex items-center gap-3.5 ${
                      isActive
                        ? 'border-indigo-500 bg-indigo-50/75 shadow-sm translate-x-1'
                        : isReached
                          ? 'border-transparent bg-slate-50/70 hover:bg-indigo-50/40 hover:border-indigo-200'
                          : 'border-transparent hover:bg-slate-50 opacity-85'
                    }`}
                  >
                    <span
                      className={`sm:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                        isActive
                          ? 'bg-indigo-600 text-white'
                          : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      {item.step}
                    </span>
                    <span
                      className={`hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        isActive
                          ? 'bg-indigo-600 text-white'
                          : isReached
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold tabular-nums text-indigo-600">
                          {idx + 1}.
                        </span>
                        <span
                          className={`text-sm sm:text-base font-bold transition-colors ${
                            isActive ? 'text-slate-950' : 'text-slate-800'
                          }`}
                        >
                          {item.title}
                        </span>
                        {item.chips && (
                          <span className="hidden md:inline-flex items-center gap-1 ml-1">
                            {item.chips.map((c) => (
                              <span
                                key={c}
                                className="rounded-md bg-white border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600"
                              >
                                {c}
                              </span>
                            ))}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 truncate mt-0.5">
                        {item.caption}
                      </p>
                    </div>
                    <ArrowRight
                      className={`h-4 w-4 shrink-0 transition-transform ${
                        isActive
                          ? 'text-indigo-600 translate-x-0.5'
                          : 'text-slate-300 group-hover:text-indigo-500'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Sticky Connected Platform Preview Stage */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div
              ref={previewWrapRef}
              className="rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/75 via-white to-slate-50 p-6 sm:p-8 shadow-sm space-y-5"
            >
              <div className="journey-preview-animate flex items-center justify-between gap-2 border-b border-indigo-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                    <CurrentIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                      Step {current.step} · {current.previewCategory}
                    </p>
                    <h3 className="text-lg font-bold text-slate-900">
                      {current.title}
                    </h3>
                  </div>
                </div>
                <span className="rounded-full bg-white border border-indigo-200 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 tabular-nums">
                  {activeIndex + 1} / {JOURNEY_STEPS.length}
                </span>
              </div>

              <p className="journey-preview-animate text-sm text-slate-700 leading-relaxed">
                {current.detail}
              </p>

              {/* Connected UI Micro-Cards Preview (Mirrors Right-Side Cards in Video) */}
              <div className="journey-preview-animate space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {current.previewSummary}
                </p>
                {current.previewMetrics.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-2xl border border-slate-200/90 bg-white px-4 py-3 flex items-center justify-between gap-3 shadow-2xs"
                  >
                    <span className="text-xs font-semibold text-slate-500">
                      {m.label}
                    </span>
                    <span className="text-xs font-bold text-slate-900 text-right">
                      {m.value}
                    </span>
                  </div>
                ))}
              </div>

              <div className="journey-preview-animate pt-2 flex flex-wrap items-center justify-between gap-3">
                <Link
                  href={current.href}
                  className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-semibold hover:bg-indigo-700 transition-colors"
                >
                  {current.ctaLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleManualSelect(Math.max(0, activeIndex - 1))
                    }
                    disabled={activeIndex === 0}
                    className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleManualSelect(
                        Math.min(JOURNEY_STEPS.length - 1, activeIndex + 1),
                      )
                    }
                    disabled={activeIndex === JOURNEY_STEPS.length - 1}
                    className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
