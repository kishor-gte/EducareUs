'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, BookOpen, ChevronRight, GraduationCap } from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PaginationBar } from '@/components/ui/pagination';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';

const PAGE_SIZE = 24;

export default function StreamDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [page, setPage] = useState(1);

  const detailQuery = useQuery({
    queryKey: ['public-stream-detail', slug, page],
    queryFn: () =>
      discoveryService.getStreamBySlug(slug, { page, limit: PAGE_SIZE }),
  });

  if (detailQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <Link
          href="/streams"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Streams
        </Link>
        <ErrorState
          title="Stream not found or unavailable"
          message="This educational stream could not be loaded."
          onRetry={() => void detailQuery.refetch()}
        />
      </div>
    );
  }

  const stream = detailQuery.data;
  const totalProgrammes = stream.programmesTotal ?? stream.programmes.length;
  const totalPages = stream.programmesTotalPages ?? 1;

  return (
    <div className="edu-enhanced edu-page-enter min-h-screen bg-slate-50/60 pb-16">
      <div className="edu-hero-band">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-slate-500"
          >
            <Link href="/" className="hover:text-indigo-600">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/streams" className="hover:text-indigo-600">
              Streams
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-slate-800">{stream.name}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info">{stream.code}</Badge>
            <Badge variant="primary">{totalProgrammes} Programmes</Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {stream.name}
          </h1>
          {stream.description && (
            <p className="mt-2 max-w-3xl text-sm text-slate-600">
              {stream.description}
            </p>
          )}
        </div>
      </div>

      <div className="mx-auto mt-6 max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        {stream.disciplines.length > 0 && (
          <Card className="p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Disciplines under {stream.name}
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {stream.disciplines.map((d) => (
                <Link
                  key={d.discipline.id}
                  href={`/courses?disciplineId=${encodeURIComponent(d.discipline.id)}`}
                  className="inline-flex transition hover:opacity-85"
                >
                  <Badge variant="info">{d.discipline.name}</Badge>
                </Link>
              ))}
            </div>
          </Card>
        )}

        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <GraduationCap className="h-5 w-5 text-indigo-600" />
              Programmes in {stream.name} ({totalProgrammes})
            </h2>
            {totalProgrammes > 0 && (
              <Link
                href={`/courses?streamId=${encodeURIComponent(stream.id)}`}
              >
                <Button variant="outline" size="sm">
                  View All in Courses
                </Button>
              </Link>
            )}
          </div>
          {stream.programmes.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              No verified and published programmes linked to this stream yet.
            </p>
          ) : (
            <>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {stream.programmes.map((prog) => (
                  <Link
                    key={prog.id}
                    href={`/courses/${prog.slug}`}
                    className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-indigo-300 hover:shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600">
                        <BookOpen className="h-3.5 w-3.5" />
                        {prog.code}
                      </span>
                      {prog.educationLevel?.name && (
                        <Badge variant="info">{prog.educationLevel.name}</Badge>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-slate-900">
                      {prog.name}
                    </p>
                    {prog.qualification?.name && (
                      <p className="mt-1 text-xs text-slate-500">
                        {prog.qualification.name}
                        {prog.discipline?.name
                          ? ` · ${prog.discipline.name}`
                          : ''}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
              {totalPages > 1 && (
                <PaginationBar
                  className="mt-6"
                  page={page}
                  totalPages={totalPages}
                  totalItems={totalProgrammes}
                  onPageChange={setPage}
                />
              )}
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
