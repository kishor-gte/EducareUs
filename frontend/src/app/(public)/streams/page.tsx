'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, Layers } from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { paginateItems, PaginationBar } from '@/components/ui/pagination';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';

export default function StreamsPage() {
  const [page, setPage] = useState(1);
  const streamsQuery = useQuery({
    queryKey: ['public-streams'],
    queryFn: () => discoveryService.listStreams(),
  });

  return (
    <div className="edu-enhanced edu-page-enter min-h-screen bg-slate-50/60 pb-16">
      <div className="edu-hero-band">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <Layers className="h-4 w-4" />
            Academic Taxonomy
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Educational Streams
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Explore active educational streams, disciplines, and programmes
            across India.
          </p>
        </div>
      </div>

      <div className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
        {streamsQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-36 rounded-2xl" />
            ))}
          </div>
        ) : streamsQuery.isError ? (
          <ErrorState
            message="Unable to load educational streams."
            onRetry={() => void streamsQuery.refetch()}
          />
        ) : (streamsQuery.data ?? []).length === 0 ? (
          <Card className="p-8 text-center text-sm text-slate-500">
            No active streams are available yet.
          </Card>
        ) : (
          <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {paginateItems(streamsQuery.data ?? [], page, 12).items.map((s) => (
              <Link key={s.id} href={`/streams/${s.slug}`} className="group block">
                <Card
                  interactive
                  className="flex h-full flex-col justify-between gap-4 p-5"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <BookOpen className="h-4 w-4" />
                      </span>
                      <Badge variant="info">{s.code}</Badge>
                    </div>
                    <h2 className="text-base font-bold text-slate-900 group-hover:text-indigo-700">
                      {s.name}
                    </h2>
                    {s.description && (
                      <p className="line-clamp-2 text-xs text-slate-600">
                        {s.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-medium text-slate-500">
                    <span>
                      {s._count?.programmes ?? 0} programmes ·{' '}
                      {s._count?.disciplines ?? 0} disciplines
                    </span>
                    <ArrowRight className="h-4 w-4 text-indigo-600 transition-transform group-hover:translate-x-1" />
                  </div>
                </Card>
              </Link>
            ))}
          </div>
          <PaginationBar
            className="mt-6"
            {...paginateItems(streamsQuery.data ?? [], page, 12)}
            onPageChange={setPage}
          />
          </>
        )}
      </div>
    </div>
  );
}
