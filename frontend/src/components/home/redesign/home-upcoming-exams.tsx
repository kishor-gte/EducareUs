'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Calendar, ClipboardCheck } from 'lucide-react';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';

export function HomeUpcomingExams() {
  const examsQuery = useQuery({
    queryKey: ['home-redesign-exams'],
    queryFn: () => discoveryService.listExaminations({ limit: 4 }),
    staleTime: 5 * 60 * 1000,
  });

  const exams = examsQuery.data?.items ?? [];

  return (
    <section className="py-12 bg-white border-b border-[#E2E8F0]">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="font-[family-name:var(--font-home-heading)] text-2xl sm:text-3xl font-bold tracking-tight text-[#17213C]">
              Upcoming Entrance Examinations
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Keep track of important national, state, and university entrance exam dates.
            </p>
          </div>
          <Link
            href="/exam-calendar"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4338CA] hover:text-[#3730A3] shrink-0"
          >
            <span>View Calendar</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {examsQuery.isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : examsQuery.isError ? (
          <ErrorState
            message="Unable to load upcoming examinations."
            onRetry={() => examsQuery.refetch()}
          />
        ) : exams.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F5F7FC] p-8 text-center text-sm text-[#64748B]">
            No examinations available yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exams.map((exam) => (
              <Link
                key={exam.id}
                href={`/exams/${exam.slug}`}
                className="group flex items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-[#F5F7FC]/60 p-4 sm:p-5 transition-all duration-200 hover:border-[#4338CA]/40 hover:bg-white hover:shadow-md"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
                    <ClipboardCheck className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-[family-name:var(--font-home-heading)] text-base font-bold text-[#17213C] truncate group-hover:text-[#4338CA] transition-colors">
                      {exam.shortName ? `${exam.shortName} — ${exam.name}` : exam.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#64748B] truncate">
                      Entrance Examination
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#F0FDFA] px-2.5 py-1 text-xs font-semibold text-[#0D9488]">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Schedule</span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#64748B] group-hover:text-[#4338CA] transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
