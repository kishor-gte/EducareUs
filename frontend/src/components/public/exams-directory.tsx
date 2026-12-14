'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, FileCheck2, Search } from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';

export function ExamsDirectory() {
  const [search, setSearch] = useState('');

  const examsQuery = useQuery({
    queryKey: ['public-examinations', search],
    queryFn: () =>
      discoveryService.listExaminations({
        search: search.trim() || undefined,
      }),
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-text)]">
          Entrance &amp; Competitive Examinations
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Explore national and state entrance examinations across Medical,
          Engineering, Management, Law, and University admissions.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="h-4 w-4 absolute left-3 top-2.5 text-[var(--color-text-secondary)]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search examination name or short name..."
          className="w-full h-9 pl-9 pr-3 text-sm rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
        />
      </div>

      {examsQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : examsQuery.isError ? (
        <ErrorState
          message="Unable to load examinations. Please try again."
          onRetry={() => void examsQuery.refetch()}
        />
      ) : (examsQuery.data?.length ?? 0) === 0 ? (
        <Card className="p-8 text-center space-y-2">
          <FileCheck2 className="h-8 w-8 mx-auto text-[var(--color-text-secondary)]" />
          <p className="text-sm font-medium text-[var(--color-text)]">
            No examinations match your search.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {examsQuery.data?.map((ex) => (
            <Card key={ex.id} className="p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-[var(--color-text)]">
                    {ex.shortName ? `${ex.shortName} — ${ex.name}` : ex.name}
                  </h3>
                  {ex.category?.name && (
                    <Badge>{ex.category.name}</Badge>
                  )}
                </div>
                {ex.authority?.name && (
                  <p className="mt-1.5 text-xs text-[var(--color-text-secondary)]">
                    Conducting Authority: {ex.authority.name}
                  </p>
                )}
              </div>
              {ex.officialWebsite && (
                <a
                  href={ex.officialWebsite}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:underline"
                >
                  Official Website
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
