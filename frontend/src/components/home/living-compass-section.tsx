'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Compass, GraduationCap } from 'lucide-react';
import { discoveryService } from '@/services/discovery.service';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

interface CompassBranch {
  id: string;
  label: string;
  headline: string;
  description: string;
  priorityCourses: string[];
  searchKeyword: string;
  streamMatch: string;
  image: string;
  alt: string;
}

const COMPASS_BRANCHES: CompassBranch[] = [
  {
    id: 'medicine',
    label: 'Medicine',
    headline: 'Clinical Medicine & Healthcare',
    description:
      'Build a career saving lives across NMC-regulated undergraduate and postgraduate medical specialities.',
    priorityCourses: ['MBBS', 'MD'],
    searchKeyword: 'MBBS',
    streamMatch: 'Medical',
    image: '/images/stream-medicine.jpg',
    alt: 'Indian medical resident in hospital clinical corridor',
  },
  {
    id: 'dentistry',
    label: 'Dentistry',
    headline: 'Dental Sciences & Oral Surgery',
    description:
      'Explore DCI-approved undergraduate dental surgery and specialised clinical master programmes.',
    priorityCourses: ['BDS', 'MDS'],
    searchKeyword: 'Dental',
    streamMatch: 'Dental',
    image: '/images/stream-ayush-dental.jpg',
    alt: 'Indian dental science student in modern clinical lab',
  },
  {
    id: 'homoeopathy',
    label: 'Homoeopathy',
    headline: 'Homoeopathic Medicine (AYUSH)',
    description:
      'Study NCH-regulated homoeopathic clinical practice, materia medica, and holistic patient care.',
    priorityCourses: ['BHMS'],
    searchKeyword: 'BHMS',
    streamMatch: 'AYUSH',
    image: '/images/stream-ayush-dental.jpg',
    alt: 'Indian AYUSH student with clinical and botanical resources',
  },
  {
    id: 'ayurveda',
    label: 'Ayurveda',
    headline: 'Ayurvedic Medicine & Surgery',
    description:
      'Master classical and modern evidence-based Indian systems of medicine regulated by NCISM.',
    priorityCourses: ['BAMS', 'MD (Ayurveda)'],
    searchKeyword: 'Ayurveda',
    streamMatch: 'AYUSH',
    image: '/images/stream-ayush-dental.jpg',
    alt: 'Indian Ayurveda student in botanical and clinical laboratory',
  },
  {
    id: 'engineering',
    label: 'Engineering',
    headline: 'Engineering & Technology',
    description:
      'Design infrastructure, robotics, software, and deep-tech systems across AICTE & INI institutions.',
    priorityCourses: ['B.E.', 'B.Tech', 'M.Tech'],
    searchKeyword: 'Tech',
    streamMatch: 'Engineering',
    image: '/images/stream-engineering.jpg',
    alt: 'Indian engineering students working with robotics hardware',
  },
  {
    id: 'management',
    label: 'Management',
    headline: 'Management & Business Leadership',
    description:
      'Lead enterprises across corporate strategy, finance, marketing, and operations.',
    priorityCourses: ['BBA', 'BBM', 'MBA'],
    searchKeyword: 'Business',
    streamMatch: 'Management',
    image: '/images/stream-management.jpg',
    alt: 'Indian business management student presenting in seminar hall',
  },
  {
    id: 'computer-apps',
    label: 'Computer Apps',
    headline: 'Computer Applications & Software',
    description:
      'Specialise in software architecture, cloud engineering, data science, and enterprise computing.',
    priorityCourses: ['BCA', 'MCA'],
    searchKeyword: 'Computer Applications',
    streamMatch: 'Computer Applications',
    image: '/images/classroom-library.jpg',
    alt: 'Indian students researching computing and software architecture',
  },
];

const RING_RADIUS = 178;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const ARC_LENGTH = 94;

export function LivingCompassSection() {
  const [activeId, setActiveId] = useState<string>('medicine');
  const sectionRef = useRef<HTMLElement>(null);
  const pointerGroupRef = useRef<SVGGElement>(null);
  const previewCardRef = useRef<HTMLDivElement>(null);
  const photoRevealRef = useRef<HTMLDivElement>(null);
  const currentAngleRef = useRef<number>(0);

  const filtersQuery = useQuery({
    queryKey: ['public-filters'],
    queryFn: () => discoveryService.getFilterOptions(),
    staleTime: 5 * 60 * 1000,
  });

  const programmesQuery = useQuery({
    queryKey: ['public-programmes-compass'],
    queryFn: () => discoveryService.listProgrammes({}),
    staleTime: 5 * 60 * 1000,
  });

  const activeIdx = Math.max(
    0,
    COMPASS_BRANCHES.findIndex((b) => b.id === activeId),
  );
  const activeBranch = COMPASS_BRANCHES[activeIdx] ?? COMPASS_BRANCHES[0];

  // Shortest-path orbital arc & spoke rotation synchronized with circular iris photo reveal
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const targetMod = (activeIdx / COMPASS_BRANCHES.length) * 360;
    const prevMod = ((currentAngleRef.current % 360) + 360) % 360;
    const delta = ((targetMod - prevMod + 540) % 360) - 180;
    const nextAngle = currentAngleRef.current + delta;
    currentAngleRef.current = nextAngle;

    if (pointerGroupRef.current) {
      if (prefersReduced) {
        gsap.set(pointerGroupRef.current, {
          rotation: nextAngle,
          svgOrigin: '210 210',
        });
      } else {
        gsap.to(pointerGroupRef.current, {
          rotation: nextAngle,
          svgOrigin: '210 210',
          duration: 0.72,
          ease: 'power3.inOut',
        });
      }
    }

    if (!prefersReduced && photoRevealRef.current && previewCardRef.current) {
      const tl = gsap.timeline();
      tl.fromTo(
        photoRevealRef.current,
        {
          clipPath: 'circle(14% at 50% 50%)',
          scale: 0.88,
        },
        {
          clipPath: 'circle(75% at 50% 50%)',
          scale: 1,
          duration: 0.56,
          ease: 'power3.out',
          clearProps: 'clipPath,transform',
        },
      ).fromTo(
        previewCardRef.current.querySelectorAll('.compass-sync-item'),
        { y: 10, opacity: 0.35 },
        {
          y: 0,
          opacity: 1,
          duration: 0.38,
          stagger: 0.045,
          ease: 'power2.out',
          clearProps: 'opacity,transform',
        },
        0.06,
      );
    }
  }, [activeIdx]);

  // Entrance wave when scrolling from Hero into Compass
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.compass-dial-shell', {
        scale: 0.94,
        y: 18,
        duration: 0.7,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 82%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const matchedStreamId = useMemo(() => {
    const streams = filtersQuery.data?.streams ?? [];
    const hit = streams.find((s) =>
      s.name.toLowerCase().includes(activeBranch.streamMatch.toLowerCase()),
    );
    return hit?.id ?? '';
  }, [filtersQuery.data?.streams, activeBranch.streamMatch]);

  const matchingProgrammes = useMemo(() => {
    const all = programmesQuery.data?.items ?? [];
    const matched = all.filter((p) => {
      const hay = `${p.name} ${p.shortName ?? ''} ${p.stream?.name ?? ''}`.toLowerCase();
      return (
        activeBranch.priorityCourses.some((code) =>
          hay.includes(code.toLowerCase()),
        ) || hay.includes(activeBranch.streamMatch.toLowerCase())
      );
    });
    // Rank exact canonical priority keywords ahead of secondary/QA matches
    return matched
      .sort((a, b) => {
        const aExact = activeBranch.priorityCourses.some(
          (code) =>
            (a.shortName ?? '').toLowerCase() === code.toLowerCase() ||
            a.name.toLowerCase().startsWith(code.toLowerCase()),
        );
        const bExact = activeBranch.priorityCourses.some(
          (code) =>
            (b.shortName ?? '').toLowerCase() === code.toLowerCase() ||
            b.name.toLowerCase().startsWith(code.toLowerCase()),
        );
        if (aExact !== bExact) return aExact ? -1 : 1;
        return (b._count?.offerings ?? 0) - (a._count?.offerings ?? 0);
      })
      .slice(0, 4);
  }, [programmesQuery.data, activeBranch]);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden py-16 lg:py-24 bg-white border-b border-slate-200"
    >
      {/* Subtle Ambient Sine-Wave Backdrop (Matches Reference Compass Canvas) */}
      <svg
        viewBox="0 0 1440 260"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 w-full h-64 opacity-35"
      >
        <path
          d="M 0 130 C 260 40, 460 220, 720 130 C 980 40, 1180 220, 1440 130"
          stroke="#C7D2FE"
          strokeWidth="1.5"
        />
        <path
          d="M 0 148 C 280 55, 480 235, 720 148 C 960 60, 1200 235, 1440 148"
          stroke="#E0E7FF"
          strokeWidth="1.5"
        />
      </svg>

      <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-indigo-600">
            <Compass className="h-3.5 w-3.5" />
            The Living Educational Compass
          </p>
          <p className="text-sm sm:text-base text-slate-600">
            Select a stream on the compass to sweep the orbital trajectory and
            inspect prioritised canonical programmes.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Desktop Interactive Orbital Compass + Mobile Touch Selector */}
          <div className="lg:col-span-6 flex flex-col items-center">
            {/* Mobile / Tablet Accessible Selector Pills */}
            <div className="flex lg:hidden flex-wrap justify-center gap-2 mb-4">
              {COMPASS_BRANCHES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setActiveId(b.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    activeId === b.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-indigo-50'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            {/* Desktop Orbital Compass Dial */}
            <div
              data-pathway-target="compass-dial"
              className="compass-dial-shell hidden lg:flex relative h-[420px] w-[420px] items-center justify-center"
            >
              {/* Precision Compass Ticks & Sweeping Orbital Arc SVG */}
              <svg
                viewBox="0 0 420 420"
                className="absolute inset-0 h-full w-full pointer-events-none"
                aria-hidden="true"
              >
                {/* Outer Ring + Subtle Degree Ticks */}
                <circle
                  cx="210"
                  cy="210"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="2"
                  strokeDasharray="4 6"
                />
                <circle
                  cx="210"
                  cy="210"
                  r={124}
                  fill="#EEF2FF"
                  fillOpacity="0.35"
                  stroke="#E0E7FF"
                  strokeWidth="1.5"
                />

                {/* Cardinal Reference Markers (N / E / S / W) */}
                <text
                  x="210"
                  y="14"
                  textAnchor="middle"
                  className="fill-slate-400 text-[10px] font-bold"
                >
                  N
                </text>
                <text
                  x="210"
                  y="413"
                  textAnchor="middle"
                  className="fill-slate-400 text-[10px] font-bold"
                >
                  S
                </text>
                <text
                  x="11"
                  y="214"
                  textAnchor="middle"
                  className="fill-slate-400 text-[10px] font-bold"
                >
                  W
                </text>
                <text
                  x="409"
                  y="214"
                  textAnchor="middle"
                  className="fill-slate-400 text-[10px] font-bold"
                >
                  E
                </text>

                {/* Rotating Spoke + Sweeping Indigo Orbital Arc centered on top (0 deg -> target deg) */}
                <g ref={pointerGroupRef}>
                  {/* Highlighted Circumference Arc around active spoke */}
                  <circle
                    cx="210"
                    cy="210"
                    r={RING_RADIUS}
                    fill="none"
                    stroke="#4F46E5"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={`${ARC_LENGTH} ${RING_CIRCUMFERENCE}`}
                    strokeDashoffset={ARC_LENGTH / 2}
                    transform="rotate(-90 210 210)"
                    opacity="0.9"
                  />
                  {/* Radial Pointer Line from Inner Ring to Active Node */}
                  <line
                    x1="210"
                    y1="106"
                    x2="210"
                    y2="34"
                    stroke="#4F46E5"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {/* Active Orbit Orb */}
                  <circle
                    cx="210"
                    cy="32"
                    r="6"
                    fill="#4F46E5"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                </g>
              </svg>

              {/* Center Question Circle */}
              <div className="relative z-10 h-48 w-48 rounded-full bg-white border border-indigo-200/90 shadow-lg flex flex-col items-center justify-center text-center px-5">
                <h2 className="text-lg font-extrabold leading-snug tracking-tight text-slate-900">
                  What do you aspire to become?
                </h2>
                <span className="mt-2 inline-flex items-center rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                  {activeBranch.label}
                </span>
              </div>

              {/* Orbital Stream Nodes */}
              {COMPASS_BRANCHES.map((b, idx) => {
                const rad =
                  ((idx / COMPASS_BRANCHES.length) * 360 - 90) *
                  (Math.PI / 180);
                const x = Number((Math.cos(rad) * RING_RADIUS).toFixed(3));
                const y = Number((Math.sin(rad) * RING_RADIUS).toFixed(3));
                const isSelected = activeId === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setActiveId(b.id)}
                    aria-pressed={isSelected}
                    style={{
                      transform: `translate(${x}px, ${y}px)`,
                    }}
                    className={`absolute z-20 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-300 cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-md scale-110 ring-4 ring-indigo-100'
                        : 'bg-white text-slate-700 border border-slate-200 shadow-xs hover:border-indigo-400 hover:text-indigo-700'
                    }`}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Synchronised Circular Iris Photo Reveal & Canonical Programmes */}
          <div className="lg:col-span-6">
            <div
              ref={previewCardRef}
              className="rounded-3xl border border-slate-200 bg-slate-50/75 p-6 sm:p-8 space-y-5 shadow-xs"
            >
              <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start">
                <div
                  ref={photoRevealRef}
                  className="relative h-28 w-28 sm:h-32 sm:w-32 shrink-0 rounded-full overflow-hidden ring-4 ring-white shadow-md bg-indigo-100"
                >
                  <Image
                    src={activeBranch.image}
                    alt={activeBranch.alt}
                    fill
                    sizes="128px"
                    className="object-cover"
                  />
                </div>
                <div className="space-y-2 text-center sm:text-left">
                  <span className="compass-sync-item inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                    Priority Academic Pathway
                  </span>
                  <h3 className="compass-sync-item text-xl sm:text-2xl font-bold text-slate-900">
                    {activeBranch.headline}
                  </h3>
                  <p className="compass-sync-item text-sm text-slate-600 leading-relaxed">
                    {activeBranch.description}
                  </p>
                </div>
              </div>

              {/* Priority & Live Programmes */}
              <div className="compass-sync-item space-y-2 pt-2 border-t border-slate-200">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Prioritised Canonical Programmes
                </p>
                <div className="flex flex-wrap gap-2">
                  {matchingProgrammes.length > 0
                    ? matchingProgrammes.map((p) => (
                        <Link
                          key={p.id}
                          href={
                            p.slug
                              ? `/courses/${encodeURIComponent(p.slug)}`
                              : `/courses?search=${encodeURIComponent(p.name)}`
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-600 hover:text-white transition-colors"
                        >
                          <GraduationCap className="h-3.5 w-3.5" />
                          {p.shortName || p.name}
                        </Link>
                      ))
                    : activeBranch.priorityCourses.map((label) => (
                        <Link
                          key={label}
                          href={`/courses?search=${encodeURIComponent(label)}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-600 hover:text-white transition-colors"
                        >
                          <GraduationCap className="h-3.5 w-3.5" />
                          {label}
                        </Link>
                      ))}
                </div>
              </div>

              <div className="compass-sync-item flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={
                    matchedStreamId
                      ? `/courses?streamId=${encodeURIComponent(matchedStreamId)}`
                      : `/courses?search=${encodeURIComponent(activeBranch.searchKeyword)}`
                  }
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors"
                >
                  Explore {activeBranch.label} Courses
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href={
                    matchedStreamId
                      ? `/colleges?streamId=${encodeURIComponent(matchedStreamId)}`
                      : '/colleges'
                  }
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-100 transition-colors"
                >
                  Find {activeBranch.label} Colleges
                </Link>
                <Link
                  href="/streams"
                  className="text-xs font-semibold text-indigo-600 hover:underline ml-auto"
                >
                  {filtersQuery.data?.streams?.length
                    ? `View all ${filtersQuery.data.streams.length} streams →`
                    : 'View all streams →'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
