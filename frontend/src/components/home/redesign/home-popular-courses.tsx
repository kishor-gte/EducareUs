'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Clock,
  FlaskConical,
  GraduationCap,
  HeartPulse,
  Laptop,
  Leaf,
  Stethoscope,
} from 'lucide-react';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';
import { homeSerifFont } from '@/components/home/redesign/home-fonts';

function getCourseIcon(name: string, streamName?: string) {
  const text = `${name} ${streamName ?? ''}`.toLowerCase();
  if (text.includes('ayur') || text.includes('bams')) return Leaf;
  if (text.includes('homoeo') || text.includes('bhms')) return HeartPulse;
  if (text.includes('mbbs') || text.includes('med') || text.includes('surg'))
    return Stethoscope;
  if (text.includes('admin') || text.includes('bba') || text.includes('mba'))
    return BriefcaseBusiness;
  if (text.includes('manage') || text.includes('bbm') || text.includes('comm'))
    return ChartNoAxesCombined;
  if (text.includes('comp') || text.includes('bca') || text.includes('mca') || text.includes('tech'))
    return Laptop;
  if (text.includes('sci') || text.includes('b.sc') || text.includes('m.sc'))
    return FlaskConical;
  if (text.includes('dent') || text.includes('bds')) return HeartPulse;
  return BookOpen;
}

const HEADING_WORDS = ['Popular', 'Courses', '&', 'Programmes'];

export function HomePopularCourses() {
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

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

  const programmesQuery = useQuery({
    queryKey: ['home-redesign-programmes'],
    queryFn: () => discoveryService.listProgrammes({ limit: 8 }),
    staleTime: 2 * 60 * 1000,
  });

  const programmes = programmesQuery.data?.items ?? [];

  useEffect(() => {
    if (programmes.length > 0 && selectedId === null) {
      setSelectedId(programmes[0].id);
    }
  }, [programmes, selectedId]);

  const selected =
    programmes.find((p) => p.id === selectedId) ?? programmes[0] ?? null;

  return (
    <section
      ref={sectionRef}
      className={`${homeSerifFont.variable} py-8 lg:py-10 bg-[#FAF6ED] border-b border-[#B98B42]/25`}
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div className="flex items-start gap-3">
            <span className="mt-1.5 h-9 w-1 rounded-full bg-[#B98B42] shrink-0" />
            <div>
              <h2 className="font-[family-name:var(--font-home-serif)] text-[clamp(1.65rem,2.6vw,2.25rem)] font-normal tracking-tight text-[#102445] flex flex-wrap gap-x-2">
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
              <p className="mt-1 text-xs sm:text-sm text-[#526174]">
                Explore canonical degrees, eligibility, duration, and career pathways across India.
              </p>
            </div>
          </div>

          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#2851BD] hover:text-[#102445] border-b border-[#B98B42]/60 pb-0.5 shrink-0 self-start sm:self-auto transition-colors"
          >
            <span>Explore All Courses</span>
            <ArrowRight className="h-4 w-4 text-[#B98B42]" />
          </Link>
        </div>

        {programmesQuery.isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-[38fr_62fr] gap-6">
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton key={idx} className="h-11 rounded-lg bg-[#E8EEFC]" />
              ))}
            </div>
            <Skeleton className="h-72 rounded-3xl bg-[#E8EEFC]" />
          </div>
        ) : programmesQuery.isError ? (
          <ErrorState
            message="Unable to load popular courses."
            onRetry={() => programmesQuery.refetch()}
          />
        ) : programmes.length === 0 ? (
          <div className="rounded-xl border border-[#B98B42]/30 bg-white p-8 text-center text-sm text-[#526174]">
            No courses available yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[38fr_62fr] gap-6 lg:gap-7 items-center">
            {/* Left: Borderless Programme Selector */}
            <div className="divide-y divide-[#B98B42]/25">
              {programmes.map((prog) => {
                const isSelected = selected?.id === prog.id;
                const Icon = getCourseIcon(prog.name, prog.stream?.name);
                const titleText = prog.shortName
                  ? `${prog.shortName} — ${prog.name}`
                  : prog.name;

                return (
                  <button
                    key={prog.id}
                    type="button"
                    onClick={() => setSelectedId(prog.id)}
                    className={`relative w-full flex items-center gap-3 py-2.5 px-3 text-left transition-all duration-200 cursor-pointer rounded-lg ${
                      isSelected
                        ? 'bg-[#E8EEFC] text-[#102445]'
                        : 'text-[#102438] hover:bg-[#E8EEFC]/55'
                    }`}
                  >
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full bg-[#B98B42]"
                      />
                    )}
                    <Icon
                      className={`h-4.5 w-4.5 shrink-0 ${
                        isSelected ? 'text-[#2851BD]' : 'text-[#B98B42]'
                      }`}
                    />
                    <span className="font-[family-name:var(--font-home-heading)] text-sm sm:text-[15px] font-semibold leading-snug line-clamp-2">
                      {titleText}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right: Dynamic Curved Royal-Blue Course Spotlight */}
            {selected && (() => {
              const SpotlightIcon = getCourseIcon(
                selected.name,
                selected.stream?.name
              );
              return (
                <div className="relative overflow-hidden rounded-tl-[48px] rounded-tr-2xl rounded-b-2xl bg-gradient-to-br from-[#173A83] via-[#2851BD] to-[#102445] text-white border border-[#E5B85C]/60 p-6 sm:p-8 shadow-[0_20px_48px_-18px_rgba(16,36,69,0.45)]">
                  {/* Subtle golden decorative arc */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-16 -right-16 h-56 w-56 rounded-full border border-[#E5B85C]/25"
                  />

                  <div className="relative z-10 grid grid-cols-1 sm:grid-cols-[1fr_180px] gap-6 items-center">
                    <div className="space-y-4 min-w-0">
                      <h3 className="font-[family-name:var(--font-home-serif)] text-[clamp(1.4rem,2.2vw,1.95rem)] font-normal leading-snug text-white">
                        {selected.shortName && (
                          <span className="text-[#E5B85C]">{selected.shortName} — </span>
                        )}
                        <span>{selected.name}</span>
                      </h3>

                      <div className="space-y-2.5 text-xs sm:text-sm text-[#E8EEFC]">
                        {selected.stream?.name && (
                          <p className="flex items-center gap-2.5">
                            <SpotlightIcon className="h-4 w-4 shrink-0 text-[#E5B85C]" />
                            <span>{selected.stream.name}</span>
                          </p>
                        )}
                        {selected.educationLevel?.name && (
                          <p className="flex items-center gap-2.5">
                            <GraduationCap className="h-4 w-4 shrink-0 text-[#E5B85C]" />
                            <span>{selected.educationLevel.name}</span>
                          </p>
                        )}
                        <p className="flex items-center gap-2.5">
                          <Clock className="h-4 w-4 shrink-0 text-[#E5B85C]" />
                          <span>Standard Duration</span>
                        </p>
                      </div>

                      <div className="pt-2">
                        <Link
                          href={`/courses/${selected.slug}`}
                          className="group inline-flex items-center gap-2 h-10 rounded-full bg-[#E5B85C] px-6 text-xs sm:text-sm font-semibold text-[#102445] shadow-sm hover:bg-[#d6a748] transition-colors"
                        >
                          <span>Details</span>
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </Link>
                      </div>
                    </div>

                    {/* Dynamic Subject-Specific Dimensional Illustration */}
                    <div className="flex items-center justify-center">
                      <div className="relative flex h-40 w-40 items-center justify-center rounded-full bg-[#102445]/70 border-2 border-[#E5B85C]/50 shadow-inner edu-float-slow">
                        <SpotlightIcon className="h-16 w-16 text-[#E5B85C] stroke-[1.4]" />
                        <span className="absolute -top-2 -right-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#2851BD] border border-[#E5B85C] text-white shadow-sm">
                          <GraduationCap className="h-5 w-5" />
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </section>
  );
}
