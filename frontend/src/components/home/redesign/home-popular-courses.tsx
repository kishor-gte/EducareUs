'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, Clock } from 'lucide-react';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';

export function HomePopularCourses() {
  const programmesQuery = useQuery({
    queryKey: ['home-redesign-programmes'],
    queryFn: () => discoveryService.listProgrammes({}),
    staleTime: 5 * 60 * 1000,
  });

  const programmes = (
    Array.isArray(programmesQuery.data)
      ? programmesQuery.data
      : programmesQuery.data?.items ?? []
  ).slice(0, 8);

  return (
    <section className="py-12 bg-[#F5F7FC]">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="font-[family-name:var(--font-home-heading)] text-2xl sm:text-3xl font-bold tracking-tight text-[#17213C]">
              Popular Courses &amp; Programmes
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Explore canonical degrees, eligibility, duration, and career pathways across India.
            </p>
          </div>
          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4338CA] hover:text-[#3730A3] shrink-0"
          >
            <span>Explore All Courses</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {programmesQuery.isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <Skeleton key={idx} className="h-44 rounded-2xl" />
            ))}
          </div>
        ) : programmesQuery.isError ? (
          <ErrorState
            message="Unable to load popular courses."
            onRetry={() => programmesQuery.refetch()}
          />
        ) : programmes.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
            No courses available yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {programmes.map((prog) => (
              <Link
                key={prog.id}
                href={`/courses/${prog.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#4338CA]/40 hover:shadow-[0_12px_28px_-10px_rgba(23,33,60,0.12)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
                      <BookOpen className="h-5 w-5" />
                    </span>
                    {prog.educationLevel?.name && (
                      <span className="rounded-md bg-[#F0FDFA] px-2.5 py-0.5 text-[11px] font-semibold text-[#0D9488]">
                        {prog.educationLevel.name}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-4 font-[family-name:var(--font-home-heading)] text-base font-bold text-[#17213C] group-hover:text-[#4338CA] transition-colors line-clamp-2">
                    {prog.shortName ? `${prog.shortName} — ${prog.name}` : prog.name}
                  </h3>

                  {prog.stream?.name && (
                    <p className="mt-1 text-xs font-medium text-[#64748B]">
                      {prog.stream.name}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs text-[#64748B]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#0D9488]" />
                    <span>Standard Duration</span>
                  </span>
                  <span className="font-semibold text-[#4338CA] inline-flex items-center gap-1">
                    Details
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
