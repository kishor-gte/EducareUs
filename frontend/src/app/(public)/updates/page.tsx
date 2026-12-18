'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Bell, Calendar, ExternalLink, GraduationCap } from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { paginateItems, PaginationBar } from '@/components/ui/pagination';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';

function formatDate(iso?: string | null) {
  if (!iso) return 'TBA';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'TBA';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function UpdatesPage() {
  const [examPage, setExamPage] = useState(1);
  const [admissionPage, setAdmissionPage] = useState(1);
  const updatesQuery = useQuery({
    queryKey: ['public-updates'],
    queryFn: () => discoveryService.listUpdates(),
  });

  return (
    <div className="edu-enhanced edu-page-enter min-h-screen bg-slate-50/60 pb-16">
      <div className="edu-hero-band">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <Bell className="h-4 w-4" />
            Live Notifications
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Education &amp; Admission Updates
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Verified examination schedules and active admission cycles published
            by EducareUs.
          </p>
        </div>
      </div>

      <div className="mx-auto mt-6 max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        {updatesQuery.isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-48 w-full rounded-2xl" />
            <Skeleton className="h-48 w-full rounded-2xl" />
          </div>
        ) : updatesQuery.isError ? (
          <ErrorState
            message="Unable to load updates."
            onRetry={() => void updatesQuery.refetch()}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <Calendar className="h-5 w-5 text-indigo-600" />
                Examination Schedules
              </h2>
              {(updatesQuery.data?.examSchedules ?? []).length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  No published examination schedules available yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {paginateItems(
                    updatesQuery.data?.examSchedules ?? [],
                    examPage,
                    8,
                  ).items.map((sch) => (
                    <div
                      key={sch.id}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          href={`/exams/${sch.examSession.examination.slug}`}
                          className="font-semibold text-slate-900 hover:text-indigo-700"
                        >
                          {sch.examSession.examination.shortName ||
                            sch.examSession.examination.name}{' '}
                          — {sch.eventName}
                        </Link>
                        <Badge variant={sch.isTentative ? 'warning' : 'success'}>
                          {sch.isTentative ? 'Tentative' : 'Confirmed'}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {sch.examSession.sessionLabel} ·{' '}
                        {formatDate(sch.startDate)}
                        {sch.endDate ? ` – ${formatDate(sch.endDate)}` : ''}
                      </p>
                    </div>
                  ))}
                  <PaginationBar
                    {...paginateItems(
                      updatesQuery.data?.examSchedules ?? [],
                      examPage,
                      8,
                    )}
                    onPageChange={setExamPage}
                  />
                </div>
              )}
            </Card>

            <Card className="p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <GraduationCap className="h-5 w-5 text-indigo-600" />
                Active Admission Cycles
              </h2>
              {(updatesQuery.data?.admissionCycles ?? []).length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  No active admission cycles available yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {paginateItems(
                    updatesQuery.data?.admissionCycles ?? [],
                    admissionPage,
                    8,
                  ).items.map((cyc) => (
                    <div
                      key={cyc.id}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          href="/admissions"
                          className="font-semibold text-slate-900 hover:text-indigo-700"
                        >
                          {cyc.cycleName}
                        </Link>
                        <Badge variant="info">{cyc.cycleCode}</Badge>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        {cyc.authority?.name && (
                          <span>
                            {cyc.authority.shortName || cyc.authority.name}
                          </span>
                        )}
                        {cyc.academicSession?.name && (
                          <span>· {cyc.academicSession.name}</span>
                        )}
                        {cyc.state?.name && <span>· {cyc.state.name}</span>}
                        {cyc.authority?.websiteUrl && (
                          <a
                            href={cyc.authority.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                          >
                            Portal <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                  <PaginationBar
                    {...paginateItems(
                      updatesQuery.data?.admissionCycles ?? [],
                      admissionPage,
                      8,
                    )}
                    onPageChange={setAdmissionPage}
                  />
                </div>
              )}
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
