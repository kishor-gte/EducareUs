'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Compass, Search, Sparkles } from 'lucide-react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

type SearchScope = 'colleges' | 'universities' | 'courses' | 'exams';

const SEARCH_SCOPES: Array<{
  id: SearchScope;
  label: string;
  placeholder: string;
  route: string;
}> = [
  {
    id: 'colleges',
    label: 'Colleges',
    placeholder: 'Search colleges, institutes or cities...',
    route: '/colleges',
  },
  {
    id: 'universities',
    label: 'Universities',
    placeholder: 'Search central, state or deemed universities...',
    route: '/universities',
  },
  {
    id: 'courses',
    label: 'Courses',
    placeholder: 'Search MBBS, B.Tech, MBA, BAMS, BCA...',
    route: '/courses',
  },
  {
    id: 'exams',
    label: 'Examinations',
    placeholder: 'Search NEET, JEE, CAT, GATE, CLAT...',
    route: '/exams',
  },
];

// Coordinates are aligned strictly with viewBox="0 0 600 460" endpoints so
// every SVG branch terminates cleanly behind its corresponding medallion center.
const HERO_BRANCHES = [
  {
    title: 'Medicine & Clinical',
    tags: 'MBBS · MD',
    img: '/images/stream-medicine.jpg',
    alt: 'Indian medical student with stethoscope in modern teaching hospital',
    href: '/courses?search=MBBS',
    cxPercent: 32,
    cyPercent: 24,
  },
  {
    title: 'Engineering & Tech',
    tags: 'B.Tech · M.Tech',
    img: '/images/stream-engineering.jpg',
    alt: 'Indian engineering students collaborating in robotics laboratory',
    href: '/courses?search=B.Tech',
    cxPercent: 79,
    cyPercent: 25,
  },
  {
    title: 'Dentistry & AYUSH',
    tags: 'BDS · BAMS · BHMS',
    img: '/images/stream-ayush-dental.jpg',
    alt: 'Indian dental and AYUSH healthcare student in clinical laboratory',
    href: '/courses?search=BDS',
    cxPercent: 32,
    cyPercent: 75,
  },
  {
    title: 'Management & IT',
    tags: 'BBA · MBA · BCA · MCA',
    img: '/images/stream-management.jpg',
    alt: 'Indian postgraduate management student presenting in seminar hall',
    href: '/courses?search=MBA',
    cxPercent: 79,
    cyPercent: 75,
  },
];

export function HeroBranchingSection() {
  const router = useRouter();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [scope, setScope] = useState<SearchScope>('colleges');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      const prepareStroke = (selector: string) => {
        const els = gsap.utils.toArray<SVGPathElement>(selector);
        els.forEach((el) => {
          const len = el.getTotalLength();
          gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
        });
        return els;
      };

      const trunk = prepareStroke('.hero-trunk-path');
      const forksPrimary = prepareStroke('.hero-fork-primary');
      const forksSecondary = prepareStroke('.hero-fork-secondary');

      gsap.set('.hero-junction-dot', { scale: 0, transformOrigin: 'center' });
      gsap.set('.hero-medallion', { scale: 0.86, y: 12 });

      const introTl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      introTl
        .from('.hero-copy-line', {
          y: 22,
          opacity: 0,
          duration: 0.55,
          stagger: 0.09,
          clearProps: 'opacity,transform',
        })
        .from(
          '.hero-search-card',
          {
            y: 16,
            opacity: 0,
            duration: 0.5,
            clearProps: 'opacity,transform',
          },
          '-=0.35',
        )
        .to(
          trunk,
          {
            strokeDashoffset: 0,
            duration: 0.55,
            ease: 'power2.inOut',
          },
          0.12,
        )
        .to(
          '.hero-junction-dot',
          {
            scale: 1,
            duration: 0.28,
            ease: 'back.out(2)',
          },
          0.52,
        )
        .to(
          forksPrimary,
          {
            strokeDashoffset: 0,
            duration: 0.55,
            stagger: 0.1,
            ease: 'power2.out',
          },
          0.45,
        )
        .to(
          forksSecondary,
          {
            strokeDashoffset: 0,
            duration: 0.6,
            stagger: 0.1,
            ease: 'power2.out',
          },
          0.62,
        )
        .to(
          '.hero-medallion',
          {
            scale: 1,
            y: 0,
            duration: 0.6,
            stagger: 0.1,
            ease: 'back.out(1.35)',
          },
          0.68,
        );

      // Gentle ambient motion after initial reveal (never obscures clicks)
      gsap.to('.hero-medallion-float-even', {
        y: -4,
        duration: 3.2,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 1.4,
      });
      gsap.to('.hero-medallion-float-odd', {
        y: 4,
        duration: 3.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 1.6,
      });

      // Coordinated exit parallax as user scrolls down into the Compass
      if (stageRef.current) {
        gsap.to(stageRef.current, {
          y: -18,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.5,
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const currentScope =
    SEARCH_SCOPES.find((s) => s.id === scope) ?? SEARCH_SCOPES[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push(currentScope.route);
      return;
    }
    router.push(`${currentScope.route}?search=${encodeURIComponent(trimmed)}`);
  };

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/60 border-b border-slate-200"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
        {/* Left: Editorial Copy & Search */}
        <div className="lg:col-span-6 space-y-6 relative z-20">
          <div className="hero-copy-line inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/90 px-3.5 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            All-India Education Discovery &amp; Admission Intelligence
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.07] text-slate-900">
            <span className="hero-copy-line block">
              Your future is not one path.
            </span>
            <span className="hero-copy-line block text-indigo-600 mt-1">
              It&apos;s a world of{' '}
              <span data-thread-anchor="hero-headline-end" className="inline-block">
                possibilities.
              </span>
            </span>
          </h1>

          <p className="hero-copy-line text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
            Discover the right courses, colleges, examinations and opportunities
            to shape your academic future across all 28 States and 8 Union
            Territories.
          </p>

          {/* Enhanced Category Search Card */}
          <div className="hero-search-card rounded-2xl border border-slate-200/90 bg-white p-4 shadow-md space-y-3 max-w-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">
                Find your next academic destination
              </span>
              <div
                className="flex flex-wrap gap-1"
                role="tablist"
                aria-label="Search category"
              >
                {SEARCH_SCOPES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={scope === s.id}
                    onClick={() => setScope(s.id)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      scope === s.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row gap-2"
            >
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={currentScope.placeholder}
                  aria-label={currentScope.placeholder}
                  className="w-full h-10 pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                data-thread-anchor="hero-explore-btn"
                className="inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors shrink-0 cursor-pointer"
              >
                Explore Your Future
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* Primary Actions */}
          <div className="hero-copy-line flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/colleges"
              className="inline-flex items-center gap-1.5 h-10 px-5 text-sm font-semibold rounded-xl border border-slate-300 bg-white text-slate-900 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors"
            >
              Discover Colleges
            </Link>
            <Link
              href="/pathways"
              className="inline-flex items-center gap-1.5 h-10 px-4 text-sm font-medium text-indigo-700 hover:underline"
            >
              <Compass className="h-4 w-4" />
              Explore Education
            </Link>
            <Link
              href="/careers"
              className="inline-flex items-center gap-1.5 h-10 px-4 text-sm font-medium text-slate-600 hover:text-indigo-700 hover:underline"
            >
              Find Your Career Path
            </Link>
          </div>
        </div>

        {/* Right: Organic Branching Photographic Tree (Exact Trunk-to-Medallion Coordinates) */}
        <div className="lg:col-span-6 relative">
          <div
            ref={stageRef}
            data-pathway-target="hero-stage"
            className="relative h-[320px] sm:h-[420px] lg:h-[460px] w-full select-none"
          >
            {/* Synchronised Vector Pathways — endpoints match HERO_BRANCHES cxPercent/cyPercent */}
            <svg
              viewBox="0 0 600 460"
              preserveAspectRatio="none"
              fill="none"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full pointer-events-none"
            >
              {/* Soft Ambient Trunk Halo */}
              <path
                d="M -16 286 C 64 286, 78 214, 192 214 L 312 214"
                stroke="#C7D2FE"
                strokeWidth="12"
                strokeLinecap="round"
                className="opacity-45"
              />

              {/* Main Organic Stem emerging from Search Card region into central highway */}
              <path
                d="M -16 286 C 64 286, 78 214, 192 214"
                stroke="#4F46E5"
                strokeWidth="6"
                strokeLinecap="round"
                className="hero-trunk-path"
              />

              {/* Lower-left fork: trunk -> Dentistry & AYUSH (32%, 75% => 192, 345) */}
              <path
                d="M 88 260 C 138 260, 146 345, 192 345"
                stroke="#4F46E5"
                strokeWidth="5"
                strokeLinecap="round"
                className="hero-fork-primary"
              />

              {/* Upper-left fork: central trunk -> Medicine & Clinical (32%, 24% => 192, 110) */}
              <path
                d="M 164 214 C 192 214, 192 162, 192 110"
                stroke="#4F46E5"
                strokeWidth="5"
                strokeLinecap="round"
                className="hero-fork-primary"
              />

              {/* Highway extension: central trunk -> right fork split */}
              <path
                d="M 192 214 L 312 214"
                stroke="#4F46E5"
                strokeWidth="5.5"
                strokeLinecap="round"
                className="hero-fork-primary"
              />

              {/* Top-right fork: right split -> Engineering & Tech (79%, 25% => 474, 115) */}
              <path
                d="M 312 214 C 386 214, 392 115, 474 115"
                stroke="#6366F1"
                strokeWidth="5"
                strokeLinecap="round"
                className="hero-fork-secondary"
              />

              {/* Bottom-right fork: right split -> Management & IT (79%, 75% => 474, 345) */}
              <path
                d="M 312 214 C 386 214, 392 345, 474 345"
                stroke="#4338CA"
                strokeWidth="5"
                strokeLinecap="round"
                className="hero-fork-secondary"
              />

              {/* Glowing Junction Nodes */}
              <circle
                cx="192"
                cy="214"
                r="7"
                fill="#FFFFFF"
                stroke="#4F46E5"
                strokeWidth="3.5"
                className="hero-junction-dot"
              />
              <circle
                cx="312"
                cy="214"
                r="6.5"
                fill="#4F46E5"
                className="hero-junction-dot"
              />
            </svg>

            {/* 4 Circular Photographic Medallions Centered Strictly Over Endpoints */}
            {HERO_BRANCHES.map((node, idx) => (
              <Link
                key={node.title}
                href={node.href}
                style={{
                  left: `${node.cxPercent}%`,
                  top: `${node.cyPercent}%`,
                }}
                className={`hero-medallion ${
                  idx % 2 === 0
                    ? 'hero-medallion-float-even'
                    : 'hero-medallion-float-odd'
                } group absolute z-10 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center text-center focus-visible:outline-2 focus-visible:outline-indigo-600 rounded-2xl`}
              >
                <div className="relative h-20 w-20 sm:h-28 sm:w-28 lg:h-34 lg:w-34 rounded-full p-1 bg-white shadow-xl ring-2 ring-indigo-500/35 group-hover:ring-4 group-hover:ring-indigo-600 group-hover:scale-105 transition-all duration-300 overflow-hidden">
                  <Image
                    src={node.img}
                    alt={node.alt}
                    fill
                    sizes="(max-width: 640px) 80px, (max-width: 1024px) 112px, 136px"
                    priority
                    className="rounded-full object-cover"
                  />
                </div>
                <div className="mt-1.5 rounded-xl border border-slate-200/95 bg-white/95 backdrop-blur-xs px-2.5 py-1 shadow-sm whitespace-nowrap">
                  <p className="text-[11px] sm:text-xs font-bold text-slate-900 group-hover:text-indigo-700">
                    {node.title}
                  </p>
                  <p className="text-[9px] sm:text-[10px] font-semibold text-indigo-600">
                    {node.tags}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
