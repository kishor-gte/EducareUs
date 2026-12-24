'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  Landmark,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';
import {
  discoveryService,
  type PublicAdmissionItem,
} from '@/services/discovery.service';

export function AdmissionsDirectory() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [searchInput, setSearchInput] = useState(
    () => searchParams.get('search') ?? '',
  );
  const [debouncedSearch, setDebouncedSearch] = useState(
    () => searchParams.get('search') ?? '',
  );
  const [academicSessionId, setAcademicSessionId] = useState(
    () => searchParams.get('academicSessionId') ?? '',
  );
  const [authorityId, setAuthorityId] = useState(
    () => searchParams.get('authorityId') ?? '',
  );
  const [stateId, setStateId] = useState(
    () => searchParams.get('stateId') ?? '',
  );
  const [sort, setSort] = useState(
    () => searchParams.get('sort') ?? 'name_asc',
  );
  const [page, setPage] = useState(() =>
    Math.max(1, Number(searchParams.get('page')) || 1),
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (academicSessionId) params.set('academicSessionId', academicSessionId);
    if (authorityId) params.set('authorityId', authorityId);
    if (stateId) params.set('stateId', stateId);
    if (sort && sort !== 'name_asc') params.set('sort', sort);
    if (page > 1) params.set('page', String(page));

    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [
    debouncedSearch,
    academicSessionId,
    authorityId,
    stateId,
    sort,
    page,
    pathname,
    router,
  ]);

  useEffect(() => {
    const t = setTimeout(() => {
      const trimmed = searchInput.trim();
      if (trimmed !== debouncedSearch) {
        setDebouncedSearch(trimmed);
        setPage(1);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput, debouncedSearch]);

  const filtersQuery = useQuery({
    queryKey: ['public-filters'],
    queryFn: () => discoveryService.getFilterOptions(),
    staleTime: 5 * 60 * 1000,
  });

  const admissionsQuery = useQuery({
    queryKey: [
      'public-admissions',
      debouncedSearch,
      academicSessionId,
      authorityId,
      stateId,
      sort,
      page,
    ],
    queryFn: () =>
      discoveryService.listAdmissions({
        search: debouncedSearch || undefined,
        academicSessionId: academicSessionId || undefined,
        authorityId: authorityId || undefined,
        stateId: stateId || undefined,
        sort,
        page,
        limit: 8,
      }),
  });

  const clearAll = useCallback(() => {
    setSearchInput('');
    setDebouncedSearch('');
    setAcademicSessionId('');
    setAuthorityId('');
    setStateId('');
    setSort('name_asc');
    setPage(1);
  }, []);

  const filters = filtersQuery.data;

  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> =
      [];
    if (debouncedSearch) {
      chips.push({
        key: 'search',
        label: `Search: "${debouncedSearch}"`,
        onRemove: () => {
          setSearchInput('');
          setDebouncedSearch('');
          setPage(1);
        },
      });
    }
    if (academicSessionId && filters?.academicSessions) {
      const s = filters.academicSessions.find(
        (x) => x.id === academicSessionId,
      );
      if (s) {
        chips.push({
          key: 'session',
          label: `Session: ${s.name}`,
          onRemove: () => {
            setAcademicSessionId('');
            setPage(1);
          },
        });
      }
    }
    if (authorityId && filters?.admissionAuthorities) {
      const a = filters.admissionAuthorities.find((x) => x.id === authorityId);
      if (a) {
        chips.push({
          key: 'authority',
          label: `Authority: ${a.shortName || a.name}`,
          onRemove: () => {
            setAuthorityId('');
            setPage(1);
          },
        });
      }
    }
    if (stateId && filters?.states) {
      const st = filters.states.find((x) => x.id === stateId);
      if (st) {
        chips.push({
          key: 'state',
          label: `State: ${st.name}`,
          onRemove: () => {
            setStateId('');
            setPage(1);
          },
        });
      }
    }
    return chips;
  }, [debouncedSearch, academicSessionId, authorityId, stateId, filters]);

  const filterPanel = (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Filter Admissions
        </h2>
        {activeChips.length > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            Reset all
          </button>
        )}
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Academic Session
        </label>
        <select
          value={academicSessionId}
          onChange={(e) => {
            setAcademicSessionId(e.target.value);
            setPage(1);
          }}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Academic Sessions</option>
          {filters?.academicSessions?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Admission Authority
        </label>
        <select
          value={authorityId}
          onChange={(e) => {
            setAuthorityId(e.target.value);
            setPage(1);
          }}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Authorities</option>
          {filters?.admissionAuthorities?.map((a) => (
            <option key={a.id} value={a.id}>
              {a.shortName ? `${a.shortName} — ${a.name}` : a.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          State / Union Territory
        </label>
        <select
          value={stateId}
          onChange={(e) => {
            setStateId(e.target.value);
            setPage(1);
          }}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All States &amp; UTs</option>
          {filters?.states.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <div className="edu-enhanced edu-page-enter min-h-screen bg-slate-50/60">
      <div className="edu-hero-band">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50/90 px-3 py-1 text-[11px] font-semibold text-indigo-700">
                <Sparkles className="h-3.5 w-3.5" />
                All-India Admission &amp; Counselling Intelligence
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Admissions &amp; <span className="text-[var(--color-primary)]">Counselling Cycles</span>
              </h1>
              <p className="max-w-2xl text-sm text-slate-600 leading-relaxed">
                Explore central and state admission cycles, counselling rounds,
                sanctioned seat matrices, and fee information across India.
              </p>
            </div>

            <Link href="/cutoffs">
              <Button variant="outline" size="sm" className="gap-1.5">
                <TrendingUp className="h-4 w-4 text-indigo-600" />
                Cutoff Explorer
              </Button>
            </Link>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by admission cycle, code, authority, or state..."
                aria-label="Search admissions"
                className="edu-input h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setDebouncedSearch('');
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setMobileFiltersOpen(true)}
                className="h-11 gap-1.5 px-3.5 lg:hidden shrink-0"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
                {activeChips.length > 0 && (
                  <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-xs font-semibold text-white">
                    {activeChips.length}
                  </span>
                )}
              </Button>

              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                aria-label="Sort admissions"
                className="edu-select h-11 min-w-0 flex-1 sm:flex-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium leading-normal text-slate-700 focus:border-indigo-500 focus:outline-none"
              >
                <option value="name_asc">Cycle Name (A–Z)</option>
                <option value="name_desc">Cycle Name (Z–A)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <aside className="hidden w-72 shrink-0 lg:block lg:sticky lg:top-20">
            <Card className="max-h-[calc(100vh-6rem)] overflow-y-auto edu-scroll-panel p-4">{filterPanel}</Card>
          </aside>

          <div className="min-w-0 flex-1 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-slate-600">
                {admissionsQuery.isLoading ? (
                  <span>Loading active admission cycles...</span>
                ) : (
                  <>
                    Showing{' '}
                    <span className="font-semibold text-slate-900">
                      {admissionsQuery.data?.total ?? 0}
                    </span>{' '}
                    active admission cycle
                    {(admissionsQuery.data?.total ?? 0) === 1 ? '' : 's'}
                  </>
                )}
              </p>

              {activeChips.length > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                >
                  Clear all filters
                </button>
              )}
            </div>

            {activeChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {activeChips.map((chip) => (
                  <span
                    key={chip.key}
                    className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50/80 px-2.5 py-1 text-xs font-medium text-indigo-800"
                  >
                    {chip.label}
                    <button
                      type="button"
                      onClick={chip.onRemove}
                      aria-label={`Remove ${chip.label}`}
                      className="rounded-full p-0.5 hover:bg-indigo-200/60"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {admissionsQuery.isLoading && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Card key={i} className="p-5">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="mt-2 h-4 w-1/2" />
                    <Skeleton className="mt-4 h-16 w-full" />
                  </Card>
                ))}
              </div>
            )}

            {admissionsQuery.isError && !admissionsQuery.isLoading && (
              <ErrorState
                title="Unable to load admission cycles"
                message="Please try again."
                onRetry={() => void admissionsQuery.refetch()}
              />
            )}

            {!admissionsQuery.isLoading &&
              !admissionsQuery.isError &&
              admissionsQuery.data?.items.length === 0 && (
                <Card className="p-10 text-center">
                  <ClipboardList className="mx-auto h-10 w-10 text-slate-300" />
                  <h3 className="mt-3 text-base font-semibold text-slate-900">
                    No matching admission cycles found
                  </h3>
                  <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                    Try adjusting your search keywords or clearing filters.
                  </p>
                  {activeChips.length > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={clearAll}
                      className="mt-4"
                    >
                      Clear all filters
                    </Button>
                  )}
                </Card>
              )}

            {!admissionsQuery.isLoading &&
              !admissionsQuery.isError &&
              admissionsQuery.data &&
              admissionsQuery.data.items.length > 0 && (
                <div className="edu-stagger grid grid-cols-1 gap-4 md:grid-cols-2">
                  {admissionsQuery.data.items.map(
                    (cycle: PublicAdmissionItem) => {
                      const roundsCount =
                        cycle.counsellingSchemes?.reduce(
                          (acc, s) => acc + (s.rounds?.length ?? 0),
                          0,
                        ) ?? 0;

                      return (
                        <Card
                          key={cycle.id}
                          interactive
                          className="flex flex-col justify-between p-5"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {cycle.academicSession?.name && (
                                <Badge variant="info" className="gap-1">
                                  <Calendar className="h-3 w-3" />
                                  {cycle.academicSession.name}
                                </Badge>
                              )}
                              <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                                {cycle.cycleCode}
                              </span>
                            </div>

                            <h2 className="mt-2 text-base font-semibold text-slate-900">
                              {cycle.cycleName}
                            </h2>

                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                              {cycle.authority?.name && (
                                <span className="inline-flex items-center gap-1">
                                  <Landmark className="h-3.5 w-3.5 text-slate-400" />
                                  {cycle.authority.shortName ||
                                    cycle.authority.name}
                                </span>
                              )}
                              {cycle.state?.name && (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                                  {cycle.state.name}
                                </span>
                              )}
                            </div>

                            {roundsCount > 0 && (
                              <p className="mt-2.5 text-xs font-medium text-indigo-700">
                                {roundsCount} counselling round
                                {roundsCount === 1 ? '' : 's'} configured
                              </p>
                            )}

                            {cycle.seatMatrices &&
                              cycle.seatMatrices.length > 0 && (
                                <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
                                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                                    Participating Institutions &amp; Intake
                                  </p>
                                  {cycle.seatMatrices.slice(0, 3).map((sm) => (
                                    <div
                                      key={sm.id}
                                      className="flex items-center justify-between gap-2 text-xs"
                                    >
                                      {sm.offering?.institution?.slug ? (
                                        <Link
                                          href={`/colleges/${sm.offering.institution.slug}`}
                                          className="inline-flex min-w-0 items-center gap-1 font-medium text-slate-700 hover:text-indigo-700"
                                        >
                                          <Building2 className="h-3 w-3 shrink-0" />
                                          <span className="truncate">
                                            {
                                              sm.offering.institution
                                                .canonicalName
                                            }
                                          </span>
                                        </Link>
                                      ) : (
                                        <span>Institution</span>
                                      )}
                                      <span className="shrink-0 font-semibold text-slate-900">
                                        {sm.totalApprovedSeats} seats
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                          </div>

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                            <div className="flex items-center gap-1.5">
                              <Link
                                href={
                                  cycle.academicSession?.id
                                    ? `/cutoffs?academicSessionId=${encodeURIComponent(cycle.academicSession.id)}`
                                    : '/cutoffs'
                                }
                              >
                                <Button variant="outline" size="sm">
                                  View Cutoffs
                                </Button>
                              </Link>
                              <SaveBookmarkButton
                                entityType="ADMISSION_CYCLE"
                                entityId={cycle.id}
                                label={cycle.cycleName}
                                variant="pill"
                              />
                            </div>
                            {cycle.authority?.websiteUrl && (
                              <a
                                href={cycle.authority.websiteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                              >
                                Official Portal
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </Card>
                      );
                    },
                  )}
                </div>
              )}

            {admissionsQuery.data && admissionsQuery.data.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-xs">
                <p className="text-xs text-[#64748B]">
                  Page{' '}
                  <strong className="font-semibold text-[#14213D]">
                    {admissionsQuery.data.page}
                  </strong>{' '}
                  of{' '}
                  <strong className="font-semibold text-[#14213D]">
                    {admissionsQuery.data.totalPages}
                  </strong>
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="h-8 gap-1 px-2.5 text-xs border-[#E2E8F0]"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Previous
                  </Button>
                  {Array.from(
                    { length: admissionsQuery.data.totalPages },
                    (_, idx) => idx + 1,
                  ).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        setPage(p);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      aria-label={`Go to page ${p}`}
                      aria-current={
                        p === admissionsQuery.data.page ? 'page' : undefined
                      }
                      className={`h-8 min-w-8 rounded-lg px-2 text-xs font-semibold transition-colors cursor-pointer ${
                        p === admissionsQuery.data.page
                          ? 'bg-[#4338CA] text-white shadow-xs'
                          : 'border border-[#E2E8F0] bg-white text-[#14213D] hover:bg-[#EEEDFF] hover:text-[#4338CA]'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page >= admissionsQuery.data.totalPages}
                    onClick={() => {
                      setPage((p) =>
                        Math.min(admissionsQuery.data.totalPages, p + 1),
                      );
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="h-8 gap-1 px-2.5 text-xs border-[#E2E8F0]"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="edu-modal-backdrop fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/45"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="edu-drawer relative ml-auto flex h-full w-full max-w-sm flex-col bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <span className="text-sm font-semibold text-slate-900">
                Filters
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">{filterPanel}</div>
            <div className="flex items-center gap-2 border-t border-slate-200 p-4">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={clearAll}
              >
                Reset
              </Button>
              <Button
                type="button"
                className="flex-1"
                onClick={() => setMobileFiltersOpen(false)}
              >
                Apply Filters
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
