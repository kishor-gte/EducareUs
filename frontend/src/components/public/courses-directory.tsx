'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Search } from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';

export function CoursesDirectory() {
  const [search, setSearch] = useState('');
  const [educationLevelId, setEducationLevelId] = useState('');
  const [streamId, setStreamId] = useState('');

  const filtersQuery = useQuery({
    queryKey: ['public-filters'],
    queryFn: () => discoveryService.getFilterOptions(),
  });

  const programmesQuery = useQuery({
    queryKey: ['public-programmes', search, educationLevelId, streamId],
    queryFn: () =>
      discoveryService.listProgrammes({
        search: search.trim() || undefined,
        educationLevelId: educationLevelId || undefined,
        streamId: streamId || undefined,
      }),
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-text)]">
          Courses &amp; Programmes
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Browse active programmes across all education levels and streams.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 absolute left-3 top-2.5 text-[var(--color-text-secondary)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search course name or code..."
            className="w-full h-9 pl-9 pr-3 text-sm rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
          />
        </div>
        <select
          value={educationLevelId}
          onChange={(e) => setEducationLevelId(e.target.value)}
          className="h-9 px-3 text-sm rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
        >
          <option value="">All Education Levels</option>
          {filtersQuery.data?.educationLevels.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
        <select
          value={streamId}
          onChange={(e) => setStreamId(e.target.value)}
          className="h-9 px-3 text-sm rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
        >
          <option value="">All Streams</option>
          {filtersQuery.data?.streams.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {programmesQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : programmesQuery.isError ? (
        <ErrorState
          message="Unable to load programmes. Please try again."
          onRetry={() => void programmesQuery.refetch()}
        />
      ) : (programmesQuery.data?.length ?? 0) === 0 ? (
        <Card className="p-8 text-center space-y-2">
          <BookOpen className="h-8 w-8 mx-auto text-[var(--color-text-secondary)]" />
          <p className="text-sm font-medium text-[var(--color-text)]">
            No programmes match your selected filters.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {programmesQuery.data?.map((p) => (
            <Card key={p.id} className="p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-[var(--color-text)]">
                    {p.name}
                  </h3>
                  {p.educationLevel?.name && (
                    <Badge>{p.educationLevel.name}</Badge>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-[var(--color-text-secondary)]">
                  {[p.qualification?.name, p.stream?.name, p.discipline?.name]
                    .filter(Boolean)
                    .join(' • ') || p.code}
                </p>
              </div>
              <Link
                href="/colleges"
                className="text-xs font-medium text-[var(--color-primary)] hover:underline"
              >
                Find Colleges Offering This →
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
