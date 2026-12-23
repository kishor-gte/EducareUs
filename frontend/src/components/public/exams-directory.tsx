'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileCheck2,
  Globe,
  Landmark,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import {
  discoveryService,
  type PublicExaminationItem,
} from '@/services/discovery.service';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';

export function ExamsDirectory({
  competitiveOnly = false,
}: {
  competitiveOnly?: boolean;
} = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [searchInput, setSearchInput] = useState(
    () => searchParams.get('search') ?? '',
  );
  const [debouncedSearch, setDebouncedSearch] = useState(
    () => searchParams.get('search') ?? '',
  );
  const [categoryId, setCategoryId] = useState(
    () => searchParams.get('categoryId') ?? '',
  );
  const [authorityId, setAuthorityId] = useState(
    () => searchParams.get('authorityId') ?? '',
  );
  const [scopeLevel, setScopeLevel] = useState(
    () => searchParams.get('scopeLevel') ?? '',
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
    if (categoryId) params.set('categoryId', categoryId);
    if (authorityId) params.set('authorityId', authorityId);
    if (scopeLevel) params.set('scopeLevel', scopeLevel);
    if (stateId) params.set('stateId', stateId);
    if (sort && sort !== 'name_asc') params.set('sort', sort);
    if (page > 1) params.set('page', String(page));

    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [
    debouncedSearch,
    categoryId,
    authorityId,
    scopeLevel,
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

  const examsQuery = useQuery({
    queryKey: [
      'public-examinations',
      debouncedSearch,
      categoryId,
      authorityId,
      scopeLevel,
      stateId,
      competitiveOnly,
      sort,
      page,
    ],
    queryFn: () =>
      discoveryService.listExaminations({
        search: debouncedSearch || undefined,
        categoryId: categoryId || undefined,
        authorityId: authorityId || undefined,
        scopeLevel: scopeLevel || undefined,
        stateId: stateId || undefined,
        competitiveOnly: competitiveOnly || undefined,
        sort,
        page,
        limit: 8,
      }),
  });

  const clearAll = useCallback(() => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategoryId('');
    setAuthorityId('');
    setScopeLevel('');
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
    if (categoryId && filters?.examinationCategories) {
      const c = filters.examinationCategories.find((x) => x.id === categoryId);
      if (c) {
        chips.push({
          key: 'category',
          label: `Category: ${c.name}`,
          onRemove: () => {
            setCategoryId('');
            setPage(1);
          },
        });
      }
    }
    if (authorityId && filters?.examinationAuthorities) {
      const a = filters.examinationAuthorities.find(
        (x) => x.id === authorityId,
      );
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
    if (scopeLevel) {
      chips.push({
        key: 'scope',
        label: `Scope: ${scopeLevel}`,
        onRemove: () => {
          setScopeLevel('');
          setPage(1);
        },
      });
    }
    if (stateId && filters?.states) {
      const s = filters.states.find((x) => x.id === stateId);
      if (s) {
        chips.push({
          key: 'state',
          label: `State: ${s.name}`,
          onRemove: () => {
            setStateId('');
            setPage(1);
          },
        });
      }
    }
    return chips;
  }, [debouncedSearch, categoryId, authorityId, scopeLevel, stateId, filters]);

  const filterPanel = (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Filter Examinations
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
          Examination Category
        </label>
        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Categories</option>
          {filters?.examinationCategories?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Conducting Authority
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
          {filters?.examinationAuthorities?.map((a) => (
            <option key={a.id} value={a.id}>
              {a.shortName ? `${a.shortName} — ${a.name}` : a.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Scope Level
        </label>
        <select
          value={scopeLevel}
          onChange={(e) => {
            setScopeLevel(e.target.value);
            setPage(1);
          }}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Scopes</option>
          <option value="NATIONAL">National</option>
          <option value="STATE">State</option>
          <option value="UNIVERSITY">University</option>
          <option value="INSTITUTION">Institution</option>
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
    <div className="edu-enhanced edu-page-enter min-h-screen bg-[#F7F8FC]">
      {/* Premium Header Band */}
      <div className="edu-hero-band">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#4338CA]/20 bg-white/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#4338CA] shadow-xs">
                <Sparkles className="h-3.5 w-3.5 text-[#4338CA]" />
                All-India Examination Intelligence
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#14213D] sm:text-3xl">
                Entrance &amp; Competitive <span className="text-[#4338CA]">Examinations</span>
              </h1>
              <p className="max-w-2xl text-sm text-[#64748B] leading-relaxed">
                Discover verified national, state, and university entrance exams
                across Engineering, Medical, Management, Law, and Vocational
                pathways.
              </p>
            </div>

            <Link href="/exam-calendar">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 border-[#4338CA]/25 bg-white text-[#4338CA] hover:bg-[#EEEDFF]"
              >
                <Calendar className="h-4 w-4 text-[#4338CA]" />
                Exam Calendar
              </Button>
            </Link>
          </div>

          {/* Search & Sort Bar */}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by examination name, short name, code, or conducting authority..."
                aria-label="Search examinations"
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
                aria-label="Sort examinations"
                className="edu-select h-11 min-w-0 flex-1 sm:flex-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium leading-normal text-slate-700 focus:border-indigo-500 focus:outline-none"
              >
                <option value="name_asc">Name (A–Z)</option>
                <option value="name_desc">Name (Z–A)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <aside className="hidden w-72 shrink-0 lg:block lg:sticky lg:top-20">
            <Card className="max-h-[calc(100vh-6rem)] overflow-y-auto edu-scroll-panel p-4">
              {filterPanel}
            </Card>
          </aside>

          <div className="min-w-0 flex-1 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-slate-600">
                {examsQuery.isLoading ? (
                  <span>Searching verified examinations...</span>
                ) : (
                  <>
                    Showing{' '}
                    <span className="font-semibold text-slate-900">
                      {examsQuery.data?.total ?? 0}
                    </span>{' '}
                    verified examination
                    {(examsQuery.data?.total ?? 0) === 1 ? '' : 's'}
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

            {examsQuery.isLoading && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Card key={i} className="p-5">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="mt-2 h-4 w-1/2" />
                    <Skeleton className="mt-4 h-8 w-32" />
                  </Card>
                ))}
              </div>
            )}

            {examsQuery.isError && !examsQuery.isLoading && (
              <ErrorState
                title="Unable to load examinations"
                message="We could not fetch the examinations directory right now. Please try again."
                onRetry={() => void examsQuery.refetch()}
              />
            )}

            {!examsQuery.isLoading &&
              !examsQuery.isError &&
              examsQuery.data?.items.length === 0 && (
                <Card className="p-10 text-center">
                  <FileCheck2 className="mx-auto h-10 w-10 text-slate-300" />
                  <h3 className="mt-3 text-base font-semibold text-slate-900">
                    No matching examinations found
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

            {!examsQuery.isLoading &&
              !examsQuery.isError &&
              examsQuery.data &&
              examsQuery.data.items.length > 0 && (
                <div className="edu-stagger grid grid-cols-1 gap-4 md:grid-cols-2">
                  {examsQuery.data.items.map((ex: PublicExaminationItem) => {
                    const latestSession = ex.sessions?.[0];
                    const nextSchedule = latestSession?.schedules?.[0];

                    return (
                      <Card
                        key={ex.id}
                        interactive
                        className="group flex flex-col justify-between p-5"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {ex.category?.name && (
                              <Badge variant="info" className="text-[11px]">
                                {ex.category.name}
                              </Badge>
                            )}
                            {ex.scopeLevel && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                                <Globe className="h-3 w-3 text-slate-500" />
                                {ex.scopeLevel}
                              </span>
                            )}
                          </div>

                          <Link
                            href={`/exams/${encodeURIComponent(ex.slug || ex.code)}`}
                            className="mt-2 block text-base font-semibold leading-snug text-slate-900 group-hover:text-indigo-700"
                          >
                            {ex.shortName
                              ? `${ex.shortName} — ${ex.name}`
                              : ex.name}
                          </Link>

                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                            {ex.authority?.name && (
                              <span className="inline-flex items-center gap-1">
                                <Landmark className="h-3.5 w-3.5 text-slate-400" />
                                {ex.authority.shortName || ex.authority.name}
                              </span>
                            )}
                            {ex.state?.name && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                                {ex.state.name}
                              </span>
                            )}
                          </div>

                          {nextSchedule && (
                            <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs text-slate-700">
                              <span className="font-semibold text-indigo-700">
                                {latestSession.sessionLabel}:
                              </span>{' '}
                              {nextSchedule.eventName}
                              {nextSchedule.startDate
                                ? ` (${new Date(nextSchedule.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })})`
                                : ' (Dates TBA)'}
                            </div>
                          )}
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                          <div className="flex items-center gap-1.5">
                            <Link
                              href={`/exams/${encodeURIComponent(ex.slug || ex.code)}`}
                            >
                              <Button size="sm">View Exam Details</Button>
                            </Link>
                            <SaveBookmarkButton
                              entityType="EXAMINATION"
                              entityId={ex.id}
                              label={ex.shortName || ex.name}
                              variant="icon"
                            />
                          </div>

                          {ex.officialUrl && (
                            <a
                              href={ex.officialUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                            >
                              Official Website
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}

            {examsQuery.data && examsQuery.data.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-xs">
                <p className="text-xs text-[#64748B]">
                  Page{' '}
                  <strong className="font-semibold text-[#14213D]">
                    {examsQuery.data.page}
                  </strong>{' '}
                  of{' '}
                  <strong className="font-semibold text-[#14213D]">
                    {examsQuery.data.totalPages}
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
                    { length: examsQuery.data.totalPages },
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
                      aria-current={p === examsQuery.data.page ? 'page' : undefined}
                      className={`h-8 min-w-8 rounded-lg px-2 text-xs font-semibold transition-colors cursor-pointer ${
                        p === examsQuery.data.page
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
                    disabled={page >= examsQuery.data.totalPages}
                    onClick={() => {
                      setPage((p) =>
                        Math.min(examsQuery.data.totalPages, p + 1),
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
