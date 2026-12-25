'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  BookOpen,
  Cpu,
  GraduationCap,
  Landmark,
  MapPin,
  University,
} from 'lucide-react';
import { CompareToggleButton } from '@/components/compare/compare-toggle-button';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';
import { homeSerifFont } from '@/components/home/redesign/home-fonts';

function extractLabel(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'object' && 'name' in val && typeof (val as { name?: unknown }).name === 'string') {
    return ((val as { name: string }).name).trim();
  }
  return '';
}

function formatLocation(inst: { state?: unknown; district?: unknown }): string {
  const parts = [extractLabel(inst.district), extractLabel(inst.state)].filter(Boolean);
  return parts.join(', ');
}

function getTypeIcon(typeName?: string) {
  const lower = (typeName ?? '').toLowerCase();
  if (lower.includes('eng') || lower.includes('tech')) return Cpu;
  if (lower.includes('univ')) return GraduationCap;
  if (lower.includes('school') || lower.includes('higher')) return BookOpen;
  return University;
}

const HEADING_WORDS = ['Featured', 'Colleges', '&', 'Universities'];

export function HomeFeaturedInstitutions() {
  const sectionRef = useRef<HTMLElement>(null);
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

  const institutionsQuery = useQuery({
    queryKey: ['home-redesign-institutions'],
    queryFn: () => discoveryService.listInstitutions({ limit: 6, sort: 'name_asc' }),
    staleTime: 2 * 60 * 1000,
  });

  const institutions = institutionsQuery.data?.items ?? [];
  const featured = institutions[0];
  const supporting = institutions.slice(1);

  return (
    <section
      ref={sectionRef}
      className={`${homeSerifFont.variable} relative overflow-hidden py-12 lg:py-14 bg-[#FAF6ED] border-y border-[#B98B42]/25`}
    >
      {/* Subtle curved gold decorative elements */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -left-20 h-56 w-56 rounded-full border border-[#B98B42]/30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full border border-[#B98B42]/30"
      />

      <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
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
              <p className="mt-1 text-sm text-[#64748B]">
                Explore verified institutions, compare programmes, and shortlist your top choices.
              </p>
            </div>
          </div>

          <Link
            href="/colleges"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2851BD] hover:text-[#102445] border-b border-[#B98B42]/60 pb-0.5 shrink-0 self-start sm:self-auto transition-colors"
          >
            <span>View All</span>
            <ArrowUpRight className="h-4 w-4 text-[#B98B42]" />
          </Link>
        </div>

        {institutionsQuery.isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-[420px_1fr] gap-7">
            <Skeleton className="h-[420px] rounded-2xl bg-[#E8EEFC]" />
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, idx) => (
                <Skeleton key={idx} className="h-20 rounded-xl bg-[#E8EEFC]" />
              ))}
            </div>
          </div>
        ) : institutionsQuery.isError ? (
          <ErrorState
            message="Unable to load featured institutions."
            onRetry={() => institutionsQuery.refetch()}
          />
        ) : institutions.length === 0 ? (
          <div className="rounded-2xl border border-[#B98B42]/30 bg-white p-8 text-center text-sm text-[#64748B]">
            No institutions available yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] xl:grid-cols-[430px_1fr] gap-7 items-start">
            {/* Left: Featured Institution Spotlight */}
            {featured && (() => {
              const location = formatLocation(featured);
              const TypeIcon = getTypeIcon(featured.institutionType?.name);

              return (
                <div
                  className={`group overflow-hidden rounded-2xl bg-[#102445] text-white shadow-[0_18px_40px_-16px_rgba(16,36,69,0.35)] border border-[#B98B42]/40 transition-all duration-500 ${
                    inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                  }`}
                >
                  <div className="relative h-[190px] sm:h-[220px] w-full overflow-hidden bg-[#142B55]">
                    <Image
                      src="/images/campus-india.jpg"
                      alt={featured.canonicalName}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                      sizes="(max-width: 1024px) 100vw, 430px"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#102445] via-transparent to-transparent" />
                  </div>

                  <div className="p-6 space-y-4">
                    <div>
                      <h3 className="font-[family-name:var(--font-home-serif)] text-xl sm:text-2xl font-normal text-white leading-snug">
                        {featured.canonicalName}
                      </h3>
                      <span className="mt-2.5 block h-0.5 w-14 bg-[#B98B42]" />
                    </div>

                    <div className="space-y-2 text-xs sm:text-sm text-[#D5DDEB]">
                      {location && (
                        <p className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 shrink-0 text-[#B98B42]" />
                          <span>{location}</span>
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
                        {featured.ownership?.name && (
                          <span className="inline-flex items-center gap-1.5">
                            <Landmark className="h-4 w-4 shrink-0 text-[#B98B42]" />
                            <span>{featured.ownership.name}</span>
                          </span>
                        )}
                        {featured.institutionType?.name && (
                          <span className="inline-flex items-center gap-1.5">
                            <TypeIcon className="h-4 w-4 shrink-0 text-[#B98B42]" />
                            <span>{featured.institutionType.name}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <SaveBookmarkButton
                          entityType="INSTITUTION"
                          entityId={featured.id}
                        />
                        <CompareToggleButton
                          mode="INSTITUTION"
                          item={{
                            id: featured.id,
                            label: featured.canonicalName,
                            sublabel: location || undefined,
                          }}
                        />
                      </div>

                      <Link
                        href={`/colleges/${featured.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#B98B42] px-4 py-2 text-xs font-semibold text-[#102445] hover:bg-[#cfa052] transition-colors"
                      >
                        <span>View Details</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Right: Supporting Compact Directory Rows */}
            <div className="divide-y divide-[#B98B42]/30">
              {supporting.map((inst, idx) => {
                const location = formatLocation(inst);
                const TypeIcon = getTypeIcon(inst.institutionType?.name);
                const useBlueCta = idx % 2 === 1;

                return (
                  <div
                    key={inst.id}
                    style={{ transitionDelay: `${(idx + 1) * 70}ms` }}
                    className={`group py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-500 ${
                      inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-[#B98B42]/35 bg-[#E8EEFC]">
                        <Image
                          src="/images/campus-india.jpg"
                          alt={inst.canonicalName}
                          fill
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                          sizes="96px"
                        />
                      </div>

                      <div className="min-w-0 space-y-1">
                        <h3 className="font-[family-name:var(--font-home-heading)] text-sm sm:text-base font-bold text-[#102445] group-hover:text-[#2851BD] transition-colors truncate">
                          {inst.canonicalName}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B]">
                          {location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-[#B98B42]" />
                              <span>{location}</span>
                            </span>
                          )}
                          {inst.ownership?.name && (
                            <span className="inline-flex items-center gap-1">
                              <Landmark className="h-3.5 w-3.5 text-[#B98B42]" />
                              <span>{inst.ownership.name}</span>
                            </span>
                          )}
                          {inst.institutionType?.name && (
                            <span className="inline-flex items-center gap-1">
                              <TypeIcon className="h-3.5 w-3.5 text-[#B98B42]" />
                              <span>{inst.institutionType.name}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <SaveBookmarkButton
                        entityType="INSTITUTION"
                        entityId={inst.id}
                      />
                      <CompareToggleButton
                        mode="INSTITUTION"
                        item={{
                          id: inst.id,
                          label: inst.canonicalName,
                          sublabel: location || undefined,
                        }}
                      />
                      <Link
                        href={`/colleges/${inst.slug}`}
                        className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          useBlueCta
                            ? 'bg-[#2851BD] text-white hover:bg-[#1e3f99]'
                            : 'bg-[#B98B42] text-[#102445] hover:bg-[#cfa052]'
                        }`}
                      >
                        <span>View Details</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
