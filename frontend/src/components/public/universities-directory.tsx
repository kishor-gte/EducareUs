'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Landmark, MapPin, Search } from 'lucide-react';
import { CompareToggleButton } from '@/components/compare/compare-toggle-button';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { ErrorState, Skeleton } from '@/components/ui/states';
import {
  discoveryService,
  type PublicUniversityItem,
} from '@/services/discovery.service';

export function UniversitiesDirectory() {
  const [search, setSearch] = useState('');
  const [stateId, setStateId] = useState('');
  const [universityCategory, setUniversityCategory] = useState('');

  const filtersQuery = useQuery({
    queryKey: ['public-filters'],
    queryFn: () => discoveryService.getFilterOptions(),
  });

  const universitiesQuery = useQuery({
    queryKey: ['public-universities', search, stateId, universityCategory],
    queryFn: () =>
      discoveryService.listUniversities(
        search.trim() || undefined,
        stateId || undefined,
        universityCategory || undefined,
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
        <select
          value={universityCategory}
          onChange={(e) => setUniversityCategory(e.target.value)}
          className="h-9 px-3 text-sm rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
        >
          <option value="">All Categories</option>
          <option value="CENTRAL_UNIVERSITY">Central University</option>
          <option value="STATE_PUBLIC">State Public University</option>
          <option value="STATE_UNIVERSITY">State University</option>
          <option value="DEEMED_UNIVERSITY">Deemed University</option>
          <option value="PRIVATE_UNIVERSITY">Private University</option>
          <option value="INSTITUTE_OF_NATIONAL_IMPORTANCE">
            Institute of National Importance
          </option>
        </select>
        {(search || stateId || universityCategory) && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearch('');
              setStateId('');
              setUniversityCategory('');
            }}
          >
            Clear Filters
          </Button>
        )}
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
                  <Link
                    href={`/universities/${encodeURIComponent(u.slug)}`}
                    className="text-base font-semibold text-[var(--color-text)] hover:text-indigo-700 hover:underline"
                  >
                    {u.name}
                  </Link>
                  <Badge variant="success">Verified</Badge>
                </div>
                <p className="mt-1.5 text-xs text-[var(--color-text-secondary)] flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {u.state?.name ?? 'India'}
                  {u.universityCategory || u.universityType
                    ? ` • ${u.universityCategory ?? u.universityType}`
                    : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1.5">
                  <Link href={`/universities/${encodeURIComponent(u.slug)}`}>
                    <Button variant="outline" size="sm">
                      View Details
                    </Button>
                  </Link>
                  <SaveBookmarkButton
                    entityType="UNIVERSITY"
                    entityId={u.id}
                    label={u.shortName || u.name}
                    variant="icon"
                  />
                  <CompareToggleButton
                    mode="UNIVERSITY"
                    item={{
                      id: u.id,
                      label: u.shortName || u.name,
                      sublabel: u.universityCategory ?? u.universityType ?? null,
                    }}
                    variant="icon"
                  />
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
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
