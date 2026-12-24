'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CalendarDays,
  ChartColumn,
  Scale,
  University,
} from 'lucide-react';

const QUICK_TOOLS = [
  {
    id: 'find-colleges',
    title: 'Find Colleges',
    desc: 'Search & explore top colleges across India',
    href: '/colleges',
    icon: University,
    variant: 'mint' as const,
    side: 'left' as const,
  },
  {
    id: 'explore-courses',
    title: 'Explore Courses',
    desc: 'Discover courses, streams & career paths',
    href: '/courses',
    icon: BookOpen,
    variant: 'cream' as const,
    side: 'left' as const,
  },
  {
    id: 'college-predictor',
    title: 'College Predictor',
    desc: 'Find colleges based on your rank or score',
    href: '/predictors',
    icon: Calculator,
    variant: 'mint' as const,
    side: 'left' as const,
  },
  {
    id: 'compare-colleges',
    title: 'Compare Colleges',
    desc: 'Side-by-side comparison of colleges & courses',
    href: '/compare',
    icon: Scale,
    variant: 'cream' as const,
    side: 'right' as const,
  },
  {
    id: 'exam-calendar',
    title: 'Exam Calendar',
    desc: 'Check important exam dates & schedules',
    href: '/exam-calendar',
    icon: CalendarDays,
    variant: 'mint' as const,
    side: 'right' as const,
  },
  {
    id: 'check-cutoffs',
    title: 'Check Cutoffs',
    desc: 'Explore past year cutoffs & trends',
    href: '/cutoffs',
    icon: ChartColumn,
    variant: 'cream' as const,
    side: 'right' as const,
  },
];

const CONNECTOR_PATHS: Record<string, { d: string; cx: number; cy: number }> = {
  'find-colleges': { d: 'M 330 90 C 405 90, 425 185, 470 215', cx: 330, cy: 90 },
  'explore-courses': { d: 'M 305 245 C 385 245, 410 245, 465 245', cx: 305, cy: 245 },
  'college-predictor': { d: 'M 330 400 C 405 400, 425 305, 470 275', cx: 330, cy: 400 },
  'compare-colleges': { d: 'M 670 90 C 595 90, 575 185, 530 215', cx: 670, cy: 90 },
  'exam-calendar': { d: 'M 695 245 C 615 245, 590 245, 535 245', cx: 695, cy: 245 },
  'check-cutoffs': { d: 'M 670 400 C 595 400, 575 305, 530 275', cx: 670, cy: 400 },
};

const HEADING_WORDS_START = ['Everything', 'You', 'Need', 'to'];
const HEADING_WORDS_HIGHLIGHT = ['Plan', 'Your', 'Future.'];

export function HomeQuickTools() {
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const leftTools = QUICK_TOOLS.filter((t) => t.side === 'left');
  const rightTools = QUICK_TOOLS.filter((t) => t.side === 'right');

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden py-12 lg:py-16 bg-[#FAF6ED] border-b border-[#E7D5B3]"
    >
      {/* Subtle organic background accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 bg-[#E8EEFC]/70 edu-organic-morph"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 bg-[#FFF4E2]/70 edu-organic-morph"
      />

      <div className="relative w-full px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-14 space-y-10 lg:space-y-12">
        {/* Editorial Heading with Word-by-Word Reveal */}
        <div className="max-w-3xl space-y-2.5">
          <div
            className={`inline-flex flex-col gap-1.5 transition-all duration-500 ${
              inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            <span className="text-xs sm:text-sm font-semibold tracking-wide text-[#102438]">
              Your Education, Simplified
            </span>
            <span className="h-1 w-14 rounded-full bg-[#B98B42]" />
          </div>

          <h2 className="font-[family-name:var(--font-home-heading)] text-[clamp(2rem,3.2vw,3rem)] font-extrabold tracking-tight leading-[1.15] text-[#102438] flex flex-wrap gap-x-2.5 gap-y-1">
            {HEADING_WORDS_START.map((word, i) => (
              <span
                key={word}
                style={{ transitionDelay: `${i * 70}ms` }}
                className={`inline-block transition-all duration-500 ${
                  inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                }`}
              >
                {word}
              </span>
            ))}
            <span className="inline-flex flex-wrap gap-x-2.5">
              {HEADING_WORDS_HIGHLIGHT.map((word, i) => (
                <span
                  key={word}
                  style={{ transitionDelay: `${(HEADING_WORDS_START.length + i) * 70}ms` }}
                  className={`inline-block edu-gradient-text transition-all duration-500 ${
                    inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                  }`}
                >
                  {word}
                </span>
              ))}
            </span>
          </h2>

          <p
            style={{ transitionDelay: '350ms' }}
            className={`text-sm sm:text-base text-[#526174] transition-all duration-500 ${
              inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            Powerful discovery and admission tools for every step of your
            academic journey.
          </p>
        </div>

        {/* Organic Freeform Hub */}
        <div className="relative max-w-6xl mx-auto">
          {/* Desktop Curved SVG Connectors */}
          <svg
            viewBox="0 0 1000 490"
            fill="none"
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute inset-0 w-full h-full z-0"
            preserveAspectRatio="none"
          >
            {QUICK_TOOLS.map((tool) => {
              const path = CONNECTOR_PATHS[tool.id];
              const isHighlighted = hoveredId === tool.id;
              return (
                <g key={tool.id}>
                  <path
                    d={path.d}
                    stroke={isHighlighted ? '#2851BD' : '#B98B42'}
                    strokeWidth={isHighlighted ? 2.6 : 1.75}
                    strokeDasharray="6 4"
                    strokeDashoffset={inView ? 0 : 140}
                    style={{
                      transition: 'stroke 300ms ease, stroke-width 300ms ease, stroke-dashoffset 1s ease',
                    }}
                  />
                  <circle
                    cx={path.cx}
                    cy={path.cy}
                    r={isHighlighted ? 6 : 4.5}
                    fill="#F0B64D"
                    className="transition-all duration-300"
                  />
                </g>
              );
            })}
          </svg>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-6 lg:gap-8">
            {/* Central Logo on Mobile/Tablet (top), Middle on Desktop */}
            <div className="order-first lg:order-2 flex items-center justify-center py-2 lg:py-0">
              <div className="relative flex items-center justify-center px-10 py-10 sm:px-12 sm:py-12 bg-gradient-to-br from-[#E8EEFC] to-[#FFF5E5] edu-organic-morph shadow-[0_14px_34px_-14px_rgba(16,36,69,0.18)]">
                <div className="edu-float-slow flex flex-col items-center">
                  <Image
                    src="/images/branding/educareus-logo.svg"
                    alt="EducareUs — Discover · Compare · Get Guidance"
                    width={190}
                    height={43}
                    className="h-10 sm:h-12 w-auto"
                  />
                  <span className="mt-2 h-1 w-12 rounded-full bg-[#F0B64D]" />
                </div>
              </div>
            </div>

            {/* Left Organic Tools */}
            <div className="order-2 lg:order-1 flex flex-col gap-5 sm:gap-6">
              {leftTools.map((tool, idx) => {
                const Icon = tool.icon;
                const isMint = tool.variant === 'mint';
                const offsetClass =
                  idx === 1 ? 'lg:-translate-x-5' : 'lg:translate-x-2';
                return (
                  <Link
                    key={tool.id}
                    href={tool.href}
                    onMouseEnter={() => setHoveredId(tool.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onFocus={() => setHoveredId(tool.id)}
                    onBlur={() => setHoveredId(null)}
                    style={{ transitionDelay: `${idx * 90}ms` }}
                    className={`group relative flex items-center gap-4 p-5 sm:p-6 transition-all duration-300 ${offsetClass} ${
                      inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                    }`}
                  >
                    {/* Organic Morphing Background */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 -z-10 edu-organic-morph transition-transform duration-300 group-hover:scale-[1.04] ${
                        isMint
                          ? 'bg-gradient-to-br from-[#E8EEFC] to-[#F3F6FD]'
                          : 'bg-gradient-to-br from-[#FFF5E5] to-[#FFF9EE]'
                      }`}
                    />
                    <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center text-[#2851BD] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                      <Icon className="h-9 w-9 sm:h-10 sm:w-10 stroke-[1.6]" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-[family-name:var(--font-home-heading)] text-[clamp(1.1rem,1.4vw,1.3rem)] font-bold text-[#102438] group-hover:text-[#2851BD] group-hover:translate-x-0.5 transition-all duration-300">
                          {tool.title}
                        </h3>
                        <ArrowRight className="h-4 w-4 text-[#2851BD] shrink-0 transition-transform duration-300 group-hover:translate-x-1.5" />
                      </div>
                      <p className="mt-1 text-sm text-[#526174] leading-snug">
                        {tool.desc}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Right Organic Tools */}
            <div className="order-3 flex flex-col gap-5 sm:gap-6">
              {rightTools.map((tool, idx) => {
                const Icon = tool.icon;
                const isMint = tool.variant === 'mint';
                const offsetClass =
                  idx === 1 ? 'lg:translate-x-5' : 'lg:-translate-x-2';
                return (
                  <Link
                    key={tool.id}
                    href={tool.href}
                    onMouseEnter={() => setHoveredId(tool.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onFocus={() => setHoveredId(tool.id)}
                    onBlur={() => setHoveredId(null)}
                    style={{ transitionDelay: `${(idx + 3) * 90}ms` }}
                    className={`group relative flex items-center gap-4 p-5 sm:p-6 transition-all duration-300 ${offsetClass} ${
                      inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                    }`}
                  >
                    {/* Organic Morphing Background */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 -z-10 edu-organic-morph transition-transform duration-300 group-hover:scale-[1.04] ${
                        isMint
                          ? 'bg-gradient-to-br from-[#E8EEFC] to-[#F3F6FD]'
                          : 'bg-gradient-to-br from-[#FFF5E5] to-[#FFF9EE]'
                      }`}
                    />
                    <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center text-[#2851BD] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                      <Icon className="h-9 w-9 sm:h-10 sm:w-10 stroke-[1.6]" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-[family-name:var(--font-home-heading)] text-[clamp(1.1rem,1.4vw,1.3rem)] font-bold text-[#102438] group-hover:text-[#2851BD] group-hover:translate-x-0.5 transition-all duration-300">
                          {tool.title}
                        </h3>
                        <ArrowRight className="h-4 w-4 text-[#2851BD] shrink-0 transition-transform duration-300 group-hover:translate-x-1.5" />
                      </div>
                      <p className="mt-1 text-sm text-[#526174] leading-snug">
                        {tool.desc}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
