'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import {
  discoveryService,
  type PublicInstitutionItem,
} from '@/services/discovery.service';

export function CollegesDirectory() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [stateId, setStateId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [institutionTypeId, setInstitutionTypeId] = useState('');
  const [ownershipIds, setOwnershipIds] = useState<string[]>([]);
  const [streamId, setStreamId] = useState('');
  const [studyModeId, setStudyModeId] = useState('');
  const [sort, setSort] = useState('name_asc');
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const filtersQuery = useQuery({
    queryKey: ['public-filters'],
    queryFn: () => discoveryService.getFilterOptions(),
  });

  const districtsQuery = useQuery({
    queryKey: ['public-districts', stateId],
    queryFn: () => discoveryService.listDistricts(stateId),
    enabled: Boolean(stateId),
  });

  const institutionsQuery = useQuery({
    queryKey: [
      'public-institutions',
      debouncedSearch,
      stateId,
      districtId,
      institutionTypeId,
      ownershipIds.join(','),
      streamId,
      studyModeId,
      sort,
      page,
    ],
    queryFn: () =>
      discoveryService.listInstitutions({
        search: debouncedSearch || undefined,
        stateId: stateId || undefined,
        districtId: districtId || undefined,
        institutionTypeId: institutionTypeId || undefined,
        ownershipIds:
          ownershipIds.length > 0 ? ownershipIds.join(',') : undefined,
        streamId: streamId || undefined,
        studyModeId: studyModeId || undefined,
        sort,
        page,
        limit: 12,
      }),
  });

  const clearAll = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStateId('');
    setDistrictId('');
    setInstitutionTypeId('');
    setOwnershipIds([]);
    setStreamId('');
    setStudyModeId('');
    setSort('name_asc');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    debouncedSearch ||
      stateId ||
      districtId ||
      institutionTypeId ||
      ownershipIds.length > 0 ||
      streamId ||
      studyModeId,
  );

  const filterPanel = (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[var(--color-text)]">
          Filters
        </h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-medium text-[var(--color-primary)] hover:underline"
          >
            Clear All
          </button>
        )}
      </div>

      <div>
        <label className="block text-xs font-medium text-[var(--color-text)] mb-1">
          State / Union Territory
        </label>
        <select
          value={stateId}
          onChange={(e) => {
            setStateId(e.target.value);
            setDistrictId('');
            setPage(1);
          }}
          className="w-full h-9 px-2.5 text-sm rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
        >
          <option value="">All States</option>
          {filtersQuery.data?.states.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-[var(--color-text)] mb-1">
          District
        </label>
        <select
          value={districtId}
          disabled={!stateId || districtsQuery.isLoading}
          onChange={(e) => {
            setDistrictId(e.target.value);
            setPage(1);
          }}
          className="w-full h-9 px-2.5 text-sm rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] disabled:opacity-60"
        >
          <option value="">
            {!stateId
              ? 'Please select your state first'
              : districtsQuery.isLoading
                ? 'Loading districts...'
                : 'All Districts'}
          </option>
          {districtsQuery.data?.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-[var(--color-text)] mb-1">
          Institution Type
        </label>
        <select
          value={institutionTypeId}
          onChange={(e) => {
            setInstitutionTypeId(e.target.value);
            setPage(1);
          }}
          className="w-full h-9 px-2.5 text-sm rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
        >
          <option value="">All Types</option>
          {filtersQuery.data?.institutionTypes.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-[var(--color-text)] mb-1">
          Stream
        </label>
        <select
          value={streamId}
          onChange={(e) => {
            setStreamId(e.target.value);
            setPage(1);
          }}
          className="w-full h-9 px-2.5 text-sm rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
        >
          <option value="">All Streams</option>
          {filtersQuery.data?.streams.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-[var(--color-text)] mb-1">
          Study Mode
        </label>
        <select
          value={studyModeId}
          onChange={(e) => {
            setStudyModeId(e.target.value);
            setPage(1);
          }}
          className="w-full h-9 px-2.5 text-sm rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
        >
          <option value="">All Study Modes</option>
          {filtersQuery.data?.studyModes.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-[var(--color-text)] mb-1.5">
          Ownership
        </label>
        <div className="space-y-1.5">
          {filtersQuery.data?.ownerships.map((o) => {
            const checked = ownershipIds.includes(o.id);
            return (
              <label
                key={o.id}
                className="flex items-center gap-2 text-xs text-[var(--color-text)] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => {
                    setOwnershipIds((prev) =>
                      checked
                        ? prev.filter((id) => id !== o.id)
                        : [...prev, o.id],
                    );
                    setPage(1);
                  }}
                />
                <span>{o.name}</span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text)]">
            Colleges &amp; Institutions
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Explore verified and published schools, PUCs, ITIs, polytechnics,
            engineering, medical, and degree institutions across India.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="lg:hidden"
            onClick={() => setMobileFiltersOpen(true)}
          >
            <SlidersHorizontal className="h-4 w-4 mr-1.5" />
            Filters
          </Button>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort institutions"
            className="h-9 px-3 text-sm rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
          >
            <option value="name_asc">Name (A–Z)</option>
            <option value="name_desc">Name (Z–A)</option>
            <option value="established_asc">Oldest First</option>
            <option value="established_desc">Newest First</option>
          </select>
        </div>
      </div>

      {/* Search Bar & Count */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-xl">
          <Search className="h-4 w-4 absolute left-3 top-2.5 text-[var(--color-text-secondary)]" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by institution name..."
            className="w-full h-9 pl-9 pr-3 text-sm rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
          />
        </div>
        <p className="text-xs font-medium text-[var(--color-text-secondary)]">
          {institutionsQuery.isLoading
            ? 'Loading institutions...'
            : institutionsQuery.isError
              ? 'Unable to load institutions'
              : `${institutionsQuery.data?.total ?? 0} verified institution(s) found`}
        </p>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-black/40 flex justify-end">
          <div className="w-80 max-w-full bg-[var(--color-surface)] h-full p-5 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <span className="font-semibold text-sm">Filter Institutions</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-3">
          <Card className="p-4 sticky top-20">{filterPanel}</Card>
        </aside>

        <div className="lg:col-span-9 space-y-4">
          {institutionsQuery.isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Skeleton className="h-44" />
              <Skeleton className="h-44" />
              <Skeleton className="h-44" />
              <Skeleton className="h-44" />
            </div>
          ) : institutionsQuery.isError ? (
            <ErrorState
              message="Unable to load institutions. Please try again."
              onRetry={() => void institutionsQuery.refetch()}
            />
          ) : (institutionsQuery.data?.items.length ?? 0) === 0 ? (
            <Card className="p-8 text-center space-y-3">
              <Building2 className="h-10 w-10 mx-auto text-[var(--color-text-secondary)]" />
              <p className="text-sm font-medium text-[var(--color-text)]">
                No institutions match your selected filters.
              </p>
              {hasActiveFilters && (
                <Button type="button" variant="outline" size="sm" onClick={clearAll}>
                  Clear All Filters
                </Button>
              )}
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {institutionsQuery.data?.items.map(
                  (inst: PublicInstitutionItem) => (
                    <Card
                      key={inst.id}
                      className="p-5 flex flex-col justify-between gap-4 hover:border-[var(--color-primary)]/50 transition-colors"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-base font-semibold text-[var(--color-text)] leading-snug">
                            {inst.canonicalName}
                          </h3>
                          <Badge variant="success">
                            <CheckCircle2 className="h-3 w-3 mr-1 inline" />
                            Verified
                          </Badge>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-secondary)]">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {[inst.district?.name, inst.state?.name]
                              .filter(Boolean)
                              .join(', ') || 'Location not available'}
                          </span>
                          {inst.institutionType?.name && (
                            <span>• {inst.institutionType.name}</span>
                          )}
                          {inst.ownership?.name && (
                            <span>• {inst.ownership.name}</span>
                          )}
                        </div>

                        {inst.description && (
                          <p className="text-xs text-[var(--color-text-secondary)] line-clamp-2">
                            {inst.description}
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-[var(--color-border)] flex items-center justify-between gap-2">
                        <Link
                          href={`/colleges/${inst.slug}`}
                          className="inline-flex items-center justify-center h-8 px-3 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)]"
                        >
                          View Details
                        </Link>
                        {inst.websites?.[0]?.url && (
                          <a
                            href={inst.websites[0].url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-[var(--color-primary)] hover:underline"
                          >
                            Official Site
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </Card>
                  ),
                )}
              </div>

              {/* Pagination */}
              {(institutionsQuery.data?.totalPages ?? 1) > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <span className="text-xs text-[var(--color-text-secondary)]">
                    Page {page} of {institutionsQuery.data?.totalPages}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page >= (institutionsQuery.data?.totalPages ?? 1)}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
