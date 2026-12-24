'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  GraduationCap,
  Landmark,
  MapPin,
  Trophy,
} from 'lucide-react';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';
import { homeSerifFont } from '@/components/home/redesign/home-fonts';

function getExamIcon(name: string, idx: number) {
  const lower = name.toLowerCase();
  if (lower.includes('rank') || lower.includes('nrt')) return Trophy;
  if (lower.includes('percentile') || lower.includes('score') || lower.includes('pet'))
    return ChartNoAxesCombined;
  if (lower.includes('state') || lower.includes('sat')) return MapPin;
  if (lower.includes('national') || lower.includes('net')) return Landmark;
  if (lower.includes('univ') || lower.includes('acad')) return GraduationCap;
  const fallbacks = [ClipboardList, Landmark, Trophy, ChartNoAxesCombined];
  return fallbacks[idx % fallbacks.length];
}

const HEADING_WORDS = ['Upcoming', 'Entrance', 'Examinations'];

export function HomeUpcomingExams() {
  const sectionRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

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
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const examsQuery = useQuery({
    queryKey: ['home-redesign-exams'],
    queryFn: () => discoveryService.listExaminations({ limit: 4 }),
    staleTime: 5 * 60 * 1000,
  });

  const exams = examsQuery.data?.items ?? [];

  const scrollByTicket = (direction: 'prev' | 'next') => {
    const el = scrollRef.current;
    if (!el) return;
    const delta = direction === 'next' ? 300 : -300;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <section
      ref={sectionRef}
      className={`${homeSerifFont.variable} relative overflow-hidden py-10 lg:py-12 bg-[#FAF6ED] border-b border-[#B98B42]/25`}
    >
      {/* Subtle curved golden background accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full border border-[#B98B42]/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full border border-[#B98B42]/25"
      />

      <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div className="flex items-start gap-3">
            <span className="mt-1.5 h-10 w-1 rounded-full bg-[#B98B42] shrink-0" />
            <div>
              <h2 className="font-[family-name:var(--font-home-serif)] text-[clamp(1.75rem,2.8vw,2.45rem)] font-normal tracking-tight text-[#102445] flex flex-wrap gap-x-2">
                {HEADING_WORDS.map((word, i) => (
                  <span
                    key={word}
                    style={{ transitionDelay: `${i * 75}ms` }}
                    className={`inline-block transition-all duration-500 ${
                      inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
                    }`}
                  >
                    {word}
                  </span>
                ))}
              </h2>
              <p className="mt-2 text-sm text-[#526174]">
                Keep track of important national, state, and university entrance exam dates.
              </p>
            </div>
          </div>

          <Link
            href="/exam-calendar"
            className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#102445] border border-[#B98B42]/60 text-xs sm:text-sm font-semibold text-white hover:bg-[#173A83] transition-colors shrink-0 self-start sm:self-auto"
          >
            <CalendarDays className="h-4 w-4 text-[#E5B85C]" />
            <span>View Calendar</span>
          </Link>
        </div>

        {examsQuery.isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-64 rounded-xl bg-[#F2E8D5]" />
            ))}
          </div>
        ) : examsQuery.isError ? (
          <ErrorState
            message="Unable to load upcoming examinations."
            onRetry={() => examsQuery.refetch()}
          />
        ) : exams.length === 0 ? (
          <div className="rounded-xl border border-[#B98B42]/30 bg-white p-8 text-center text-sm text-[#526174]">
            No examinations available yet.
          </div>
        ) : (
          <div className="space-y-4">
            <div
              ref={scrollRef}
              className="flex gap-4 lg:gap-5 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-2 -mx-2"
            >
              {exams.map((exam, idx) => {
                const Icon = getExamIcon(exam.name, idx);
                const isRoyal = idx % 2 === 1;

                return (
                  <Link
                    key={exam.id}
                    href={`/exams/${exam.slug}`}
                    style={{ transitionDelay: `${idx * 75}ms` }}
                    className={`edu-exam-ticket group snap-start shrink-0 w-[260px] sm:w-[calc((100%-16px)/2)] lg:w-[calc((100%-60px)/4)] flex flex-col justify-between rounded-xl border border-[#B98B42] overflow-hidden transition-all duration-300 hover:-translate-y-1 ${
                      isRoyal
                        ? 'bg-[#2851BD] text-white'
                        : 'bg-[#FFF5E5] text-[#102438]'
                    } ${
                      inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                    }`}
                  >
                    {/* Upper Ticket Body */}
                    <div className="p-4 sm:p-5 flex flex-col items-center text-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center transition-transform duration-300 group-hover:scale-110">
                        <Icon
                          className={`h-11 w-11 stroke-[1.6] ${
                            isRoyal ? 'text-[#FFF5E5]' : 'text-[#102445]'
                          }`}
                        />
                      </div>

                      <div className="flex items-center gap-2 w-full justify-center">
                        <span className="h-px w-6 bg-[#B98B42]/60" />
                        <span className="h-2 w-2 rotate-45 bg-[#E5B85C]" />
                        <span className="h-px w-6 bg-[#B98B42]/60" />
                      </div>

                      {exam.shortName && (
                        <span
                          className={`font-[family-name:var(--font-home-serif)] text-[clamp(1.25rem,1.6vw,1.5rem)] tracking-tight leading-none ${
                            isRoyal ? 'text-white' : 'text-[#102445]'
                          }`}
                        >
                          {exam.shortName}
                        </span>
                      )}

                      <h3
                        className={`font-[family-name:var(--font-home-heading)] text-[clamp(0.875rem,1.05vw,1rem)] font-semibold leading-snug line-clamp-2 ${
                          isRoyal ? 'text-[#E8EEFC]' : 'text-[#526174]'
                        }`}
                      >
                        {exam.name}
                      </h3>
                    </div>

                    {/* Lower Ticket Stub */}
                    <div className="bg-[#FFF5E5] text-[#102438] border-t-2 border-dotted border-[#B98B42]/70 px-4 py-3 flex flex-col items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#526174]">
                        Entrance Examination
                      </span>
                      <span className="inline-flex items-center justify-center gap-1.5 h-9 w-full rounded-full border border-[#B98B42] bg-white text-xs font-semibold text-[#102438] group-hover:bg-[#102445] group-hover:text-white transition-colors">
                        <CalendarDays className="h-3.5 w-3.5 text-[#B98B42]" />
                        <span>Schedule</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Compact Carousel Controls */}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => scrollByTicket('prev')}
                aria-label="Previous examinations"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#B98B42] bg-white text-[#102445] hover:bg-[#102445] hover:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollByTicket('next')}
                aria-label="Next examinations"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#102445] border border-[#B98B42] text-white hover:bg-[#2851BD] transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
