'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CalendarClock,
  Clock,
  GraduationCap,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  type ScholarshipExamListItem,
  scholarshipExamsService,
} from '@/services/scholarship-exams.service';
import { homeSerifFont } from '@/components/home/redesign/home-fonts';

const HEADING_WORDS = ['Scholarship', 'Examinations'];

const HIDDEN_STATUSES = new Set([
  'DRAFT',
  'COMPLETED',
  'UNDER_EVALUATION',
  'RESULTS_PUBLISHED',
  'CANCELLED',
  'ARCHIVED',
]);

function formatShortDateTime(iso: string | null | undefined): string {
  if (!iso) return 'TBA';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'TBA';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function getExamWindowBadge(exam: ScholarshipExamListItem, nowMs: number) {
  const examStartMs = new Date(exam.examStartAt).getTime();
  const examEndMs = new Date(exam.examEndAt).getTime();
  const regCloseMs = exam.registrationCloseAt
    ? new Date(exam.registrationCloseAt).getTime()
    : examStartMs;

  if (nowMs >= examStartMs && nowMs <= examEndMs) {
    return {
      label: 'Exam Live',
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dotClass: 'bg-emerald-500 animate-pulse',
    };
  }
  if (nowMs <= regCloseMs) {
    return {
      label: 'Registration Open',
      className: 'bg-[#E8EEFC] text-[#2851BD] border-[#2851BD]/20',
      dotClass: 'bg-[#2851BD]',
    };
  }
  return {
    label: 'Starting Soon',
    className: 'bg-[#FFF5E5] text-[#9A6B16] border-[#E5B85C]/50',
    dotClass: 'bg-[#E5B85C]',
  };
}

export function HomeScholarshipExams() {
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Re-evaluate visibility every 30s so cards appear at reg open and disappear after exam end automatically
  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(interval);
  }, []);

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
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const examsQuery = useQuery({
    queryKey: ['home-redesign-scholarship-exams'],
    queryFn: () => scholarshipExamsService.listPublicExams({ limit: 50 }),
    staleTime: 60 * 1000,
    refetchInterval: 2 * 60 * 1000,
  });

  const activeExams = useMemo(() => {
    const items = examsQuery.data?.items ?? [];
    return items.filter((exam) => {
      if (HIDDEN_STATUSES.has(exam.status)) return false;
      const startIso = exam.registrationOpenAt || exam.examStartAt;
      const endIso = exam.examEndAt || exam.registrationCloseAt;
      if (!startIso || !endIso) return false;
      const startMs = new Date(startIso).getTime();
      const endMs = new Date(endIso).getTime();
      if (Number.isNaN(startMs) || Number.isNaN(endMs)) return false;
      return nowMs >= startMs && nowMs <= endMs;
    });
  }, [examsQuery.data, nowMs]);

  // Hide the section completely when there are no active exams in their registration-to-end window
  if (examsQuery.isLoading || examsQuery.isError || activeExams.length === 0) {
    return null;
  }

  return (
    <section
      ref={sectionRef}
      className={`${homeSerifFont.variable} relative overflow-hidden py-10 lg:py-12 bg-white border-b border-[#B98B42]/20`}
    >
      {/* Subtle curved golden background accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full border border-[#B98B42]/20"
      />

      <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div className="flex items-start gap-3">
            <span className="mt-1.5 h-10 w-1 rounded-full bg-[#B98B42] shrink-0" />
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2851BD] mb-1">
                <Sparkles className="h-3.5 w-3.5 text-[#B98B42]" />
                <span>Open Now</span>
              </span>
              <h2 className="font-[family-name:var(--font-home-serif)] text-[clamp(1.75rem,2.8vw,2.45rem)] font-normal tracking-tight text-[#102445] flex flex-wrap gap-x-2">
                {HEADING_WORDS.map((word, i) => (
                  <span
                    key={word}
                    style={{ transitionDelay: `${i * 75}ms` }}
                    className={`inline-block transition-all duration-500 ${
                      inView
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-3'
                    }`}
                  >
                    {word}
                  </span>
                ))}
              </h2>
              <p className="text-sm text-[#526174] mt-1">
                Register for active scholarship examinations before their window closes.
              </p>
            </div>
          </div>

          <Link
            href="/scholarship-exams"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2851BD] hover:text-[#173A83] transition-colors shrink-0"
          >
            <span>View All Exams</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {activeExams.map((exam, idx) => {
            const badge = getExamWindowBadge(exam, nowMs);
            return (
              <article
                key={exam.id}
                style={{ transitionDelay: `${idx * 60}ms` }}
                className={`group flex flex-col rounded-2xl border border-[#B98B42]/30 bg-[#FAF6ED]/50 hover:bg-white hover:border-[#2851BD]/45 shadow-[0_10px_28px_-16px_rgba(16,36,69,0.2)] hover:shadow-[0_18px_36px_-18px_rgba(16,36,69,0.28)] overflow-hidden transition-all duration-500 ${
                  inView
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-4'
                }`}
              >
                {/* Optional Banner or Navy-Gold Accent Header */}
                {exam.bannerImageUrl ? (
                  <div className="relative h-36 w-full overflow-hidden bg-[#102445]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={exam.bannerImageUrl}
                      alt={exam.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#102445]/60 to-transparent" />
                  </div>
                ) : (
                  <div className="h-2 w-full bg-gradient-to-r from-[#102445] via-[#2851BD] to-[#E5B85C]" />
                )}

                <div className="flex flex-1 flex-col p-5 space-y-3.5">
                  {/* Top Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#102445] px-2.5 py-1 text-[11px] font-semibold text-[#E5B85C]">
                      <GraduationCap className="h-3.5 w-3.5" />
                      <span>{exam.category?.name ?? 'Scholarship'}</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${badge.dotClass}`} />
                      <span>{badge.label}</span>
                    </span>
                  </div>

                  {/* Title & Description */}
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-[#102445] leading-snug line-clamp-2 group-hover:text-[#2851BD] transition-colors">
                      {exam.title}
                    </h3>
                    {exam.description && (
                      <p className="text-xs text-[#526174] leading-relaxed line-clamp-2">
                        {exam.description}
                      </p>
                    )}
                  </div>

                  {/* Schedule Details */}
                  <div className="rounded-xl bg-white border border-[#E7D5B3]/70 p-3 space-y-2 text-xs text-[#102438]">
                    <div className="flex items-start gap-2">
                      <CalendarClock className="h-3.5 w-3.5 text-[#2851BD] mt-0.5 shrink-0" />
                      <div className="leading-snug">
                        <span className="font-semibold text-[#102445]">Registration:</span>{' '}
                        <span className="text-[#526174]">
                          {formatShortDateTime(exam.registrationOpenAt)} –{' '}
                          {formatShortDateTime(exam.registrationCloseAt)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Clock className="h-3.5 w-3.5 text-[#B98B42] mt-0.5 shrink-0" />
                      <div className="leading-snug">
                        <span className="font-semibold text-[#102445]">Exam Window:</span>{' '}
                        <span className="text-[#526174]">
                          {formatShortDateTime(exam.examStartAt)} –{' '}
                          {formatShortDateTime(exam.examEndAt)}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-slate-100 text-[11px] font-medium text-[#526174]">
                      <span>{exam.durationMinutes} min</span>
                      <span>•</span>
                      <span>{exam.difficultyLevel}</span>
                      {exam.organisingAuthority && (
                        <>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1 truncate">
                            <ShieldCheck className="h-3 w-3 text-[#2851BD]" />
                            {exam.organisingAuthority}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Footer CTA */}
                  <div className="pt-1 mt-auto">
                    <Link
                      href="/student/scholarship-exams"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2851BD] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173A83] transition-colors shadow-sm"
                    >
                      <span>View Details &amp; Register</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
