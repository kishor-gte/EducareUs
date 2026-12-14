'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Landmark, MapPin, Search } from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { ErrorState, Skeleton } from '@/components/ui/states';
import {
  discoveryService,
  type PublicUniversityItem,
} from '@/services/discovery.service';

export function UniversitiesDirectory() {
  const [search, setSearch] = useState('');
  const [stateId, setStateId] = useState('');

  const filtersQuery = useQuery({
    queryKey: ['public-filters'],
    queryFn: () => discoveryService.getFilterOptions(),
  });

  const universitiesQuery = useQuery({
    queryKey: ['public-universities', search, stateId],
    queryFn: () =>
      discoveryService.listUniversities(
        search.trim() || undefined,
        stateId || undefined,
      ),
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-text)]">
          Universities Across India
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Explore verified and published Central, State, Private, Deemed, and
          Open Universities.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 absolute left-3 top-2.5 text-[var(--color-text-secondary)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search university name..."
            className="w-full h-9 pl-9 pr-3 text-sm rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
          />
        </div>
        <select
          value={stateId}
          onChange={(e) => setStateId(e.target.value)}
          className="h-9 px-3 text-sm rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
        >
          <option value="">All States</option>
          {filtersQuery.data?.states.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {universitiesQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      ) : universitiesQuery.isError ? (
        <ErrorState
          message="Unable to load universities. Please try again."
          onRetry={() => void universitiesQuery.refetch()}
        />
      ) : (universitiesQuery.data?.length ?? 0) === 0 ? (
        <Card className="p-8 text-center space-y-2">
          <Landmark className="h-8 w-8 mx-auto text-[var(--color-text-secondary)]" />
          <p className="text-sm font-medium text-[var(--color-text)]">
            No published universities match your criteria.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {universitiesQuery.data?.map((u: PublicUniversityItem) => (
            <Card key={u.id} className="p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-[var(--color-text)]">
                    {u.name}
                  </h3>
                  <Badge variant="success">Verified</Badge>
                </div>
                <p className="mt-1.5 text-xs text-[var(--color-text-secondary)] flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {u.state?.name ?? 'India'}
                  {u.universityType ? ` • ${u.universityType}` : ''}
                </p>
              </div>
              {u.websiteUrl && (
                <a
                  href={u.websiteUrl}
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
