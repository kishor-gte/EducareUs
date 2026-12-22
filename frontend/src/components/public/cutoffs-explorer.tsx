'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Search,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import {
  discoveryService,
  type PublicCutoffItem,
} from '@/services/discovery.service';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';

export function CutoffsExplorer() {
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
  const [examinationId, setExaminationId] = useState(
    () => searchParams.get('examinationId') ?? '',
  );
  const [institutionId, setInstitutionId] = useState(
    () => searchParams.get('institutionId') ?? '',
  );
  const [programmeId, setProgrammeId] = useState(
    () => searchParams.get('programmeId') ?? '',
  );
  const [quotaId, setQuotaId] = useState(
    () => searchParams.get('quotaId') ?? '',
  );
  const [reservationCategoryId, setReservationCategoryId] = useState(
    () => searchParams.get('reservationCategoryId') ?? '',
  );
  const [cutoffType, setCutoffType] = useState(
    () => searchParams.get('cutoffType') ?? '',
  );
  const [sort, setSort] = useState(
    () => searchParams.get('sort') ?? 'rank_asc',
  );
  const [page, setPage] = useState(() =>
    Math.max(1, Number(searchParams.get('page')) || 1),
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (academicSessionId) params.set('academicSessionId', academicSessionId);
    if (examinationId) params.set('examinationId', examinationId);
    if (institutionId) params.set('institutionId', institutionId);
    if (programmeId) params.set('programmeId', programmeId);
    if (quotaId) params.set('quotaId', quotaId);
    if (reservationCategoryId) {
      params.set('reservationCategoryId', reservationCategoryId);
    }
    if (cutoffType) params.set('cutoffType', cutoffType);
    if (sort && sort !== 'rank_asc') params.set('sort', sort);
    if (page > 1) params.set('page', String(page));

    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [
    debouncedSearch,
    academicSessionId,
    examinationId,
    institutionId,
    programmeId,
    quotaId,
    reservationCategoryId,
    cutoffType,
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
    queryKey: ['public-examinations-all'],
    queryFn: () => discoveryService.listExaminations({ limit: 100 }),
    staleTime: 5 * 60 * 1000,
  });

  const institutionsQuery = useQuery({
    queryKey: ['public-institutions-cutoff-filter'],
    queryFn: () => discoveryService.listInstitutions({ limit: 100 }),
    staleTime: 5 * 60 * 1000,
  });

  const programmesQuery = useQuery({
    queryKey: ['public-programmes-cutoff-filter'],
    queryFn: () => discoveryService.listProgrammes({}),
    staleTime: 5 * 60 * 1000,
  });

  const cutoffsQuery = useQuery({
    queryKey: [
      'public-cutoffs',
      debouncedSearch,
      academicSessionId,
      examinationId,
      institutionId,
      programmeId,
      quotaId,
      reservationCategoryId,
      cutoffType,
      sort,
      page,
    ],
    queryFn: () =>
      discoveryService.listCutoffs({
        search: debouncedSearch || undefined,
        academicSessionId: academicSessionId || undefined,
        examinationId: examinationId || undefined,
        institutionId: institutionId || undefined,
        programmeId: programmeId || undefined,
        quotaId: quotaId || undefined,
        reservationCategoryId: reservationCategoryId || undefined,
        cutoffType: cutoffType || undefined,
        sort,
        page,
        limit: 15,
      }),
  });

  const trendsQuery = useQuery({
    queryKey: [
      'public-cutoff-trends',
      examinationId,
      institutionId,
      programmeId,
      quotaId,
      reservationCategoryId,
    ],
    queryFn: () =>
      discoveryService.getCutoffTrends({
        examinationId: examinationId || undefined,
        institutionId: institutionId || undefined,
        programmeId: programmeId || undefined,
        quotaId: quotaId || undefined,
        reservationCategoryId: reservationCategoryId || undefined,
      }),
  });

  const clearAll = useCallback(() => {
    setSearchInput('');
    setDebouncedSearch('');
    setAcademicSessionId('');
    setExaminationId('');
    setInstitutionId('');
    setProgrammeId('');
    setQuotaId('');
    setReservationCategoryId('');
    setCutoffType('');
    setSort('rank_asc');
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
    if (examinationId && examsQuery.data?.items) {
      const ex = examsQuery.data.items.find((x) => x.id === examinationId);
      if (ex) {
        chips.push({
          key: 'exam',
          label: `Exam: ${ex.shortName || ex.name}`,
          onRemove: () => {
            setExaminationId('');
            setPage(1);
          },
        });
      }
    }
    if (institutionId && institutionsQuery.data?.items) {
      const inst = institutionsQuery.data.items.find(
        (x) => x.id === institutionId,
      );
      if (inst) {
        chips.push({
          key: 'institution',
          label: `Institution: ${inst.shortName || inst.canonicalName}`,
          onRemove: () => {
            setInstitutionId('');
            setPage(1);
          },
        });
      }
    }
    if (programmeId && programmesQuery.data?.items) {
      const prog = programmesQuery.data.items.find((x) => x.id === programmeId);
      if (prog) {
        chips.push({
          key: 'programme',
          label: `Programme: ${prog.shortName || prog.name}`,
          onRemove: () => {
            setProgrammeId('');
            setPage(1);
          },
        });
      }
    }
    if (quotaId && filters?.admissionQuotas) {
      const q = filters.admissionQuotas.find((x) => x.id === quotaId);
      if (q) {
        chips.push({
          key: 'quota',
          label: `Quota: ${q.name}`,
          onRemove: () => {
            setQuotaId('');
            setPage(1);
          },
        });
      }
    }
    if (reservationCategoryId && filters?.reservationCategories) {
      const rc = filters.reservationCategories.find(
        (x) => x.id === reservationCategoryId,
      );
      if (rc) {
        chips.push({
          key: 'category',
          label: `Category: ${rc.name}`,
          onRemove: () => {
            setReservationCategoryId('');
            setPage(1);
          },
        });
      }
    }
    if (cutoffType) {
      chips.push({
        key: 'cutoffType',
        label: `Type: ${cutoffType}`,
        onRemove: () => {
          setCutoffType('');
          setPage(1);
        },
      });
    }
    return chips;
  }, [
    debouncedSearch,
    academicSessionId,
    examinationId,
    institutionId,
    programmeId,
    quotaId,
    reservationCategoryId,
    cutoffType,
    filters,
    examsQuery.data,
    institutionsQuery.data,
    programmesQuery.data,
  ]);

  const filterPanel = (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Filter Cutoffs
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
          Examination
        </label>
        <select
          value={examinationId}
          onChange={(e) => {
            setExaminationId(e.target.value);
            setPage(1);
          }}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Examinations</option>
          {examsQuery.data?.items.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {ex.shortName || ex.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Institution
        </label>
        <select
          value={institutionId}
          onChange={(e) => {
            setInstitutionId(e.target.value);
            setPage(1);
          }}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Institutions</option>
          {institutionsQuery.data?.items.map((inst) => (
            <option key={inst.id} value={inst.id}>
              {inst.shortName
                ? `${inst.shortName} — ${inst.canonicalName}`
                : inst.canonicalName}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Programme
        </label>
        <select
          value={programmeId}
          onChange={(e) => {
            setProgrammeId(e.target.value);
            setPage(1);
          }}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Programmes</option>
          {programmesQuery.data?.items?.map((prog) => (
            <option key={prog.id} value={prog.id}>
              {prog.shortName ? `${prog.shortName} — ${prog.name}` : prog.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Admission Quota
        </label>
        <select
          value={quotaId}
          onChange={(e) => {
            setQuotaId(e.target.value);
            setPage(1);
          }}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Quotas</option>
          {filters?.admissionQuotas?.map((q) => (
            <option key={q.id} value={q.id}>
              {q.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Reservation Category
        </label>
        <select
          value={reservationCategoryId}
          onChange={(e) => {
            setReservationCategoryId(e.target.value);
            setPage(1);
          }}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Categories</option>
          {filters?.reservationCategories?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Cutoff Metric Type
        </label>
        <select
          value={cutoffType}
          onChange={(e) => {
            setCutoffType(e.target.value);
            setPage(1);
          }}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Metric Types</option>
          <option value="ALL_INDIA_RANK">All-India Rank</option>
          <option value="STATE_RANK">State Rank</option>
          <option value="SCORE">Score</option>
          <option value="PERCENTAGE">Percentage</option>
        </select>
      </div>
    </div>
  );

  return (
    <div className="edu-enhanced edu-page-enter min-h-screen bg-slate-50/60 pb-16">
      <div className="edu-hero-band">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50/90 px-3 py-1 text-[11px] font-semibold text-indigo-700">
                <Sparkles className="h-3.5 w-3.5" />
                Verified Historical Cutoff Intelligence
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Historical Cutoffs <span className="text-[var(--color-primary)]">Explorer</span>
              </h1>
              <p className="max-w-2xl text-sm text-slate-600 leading-relaxed">
                Inspect historical opening and closing ranks, scores, and
                year-wise trends across institutions, quotas, and categories.
              </p>
            </div>

            <Link href="/admissions">
              <Button variant="outline" size="sm" className="gap-1.5">
                <ClipboardList className="h-4 w-4 text-indigo-600" />
                Admission Cycles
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
                placeholder="Search by institution, programme, or examination..."
                aria-label="Search cutoffs"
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

            <div className="flex flex-wrap items-center gap-2">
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
                aria-label="Sort cutoffs"
                className="edu-select h-11 min-w-0 flex-1 sm:flex-initial max-w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium leading-normal text-slate-700 focus:border-indigo-500 focus:outline-none"
              >
                <option value="rank_asc">Closing Rank (Low–High)</option>
                <option value="rank_desc">Closing Rank (High–Low)</option>
                <option value="year_desc">Newest Academic Session</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:h-[calc(100vh-5.5rem)] lg:overflow-hidden">
          <aside className="hidden w-72 shrink-0 lg:block lg:h-full lg:overflow-y-auto edu-scroll-panel pr-1">
            <Card className="p-4 transition-all duration-300 ease-out">
              {filterPanel}
            </Card>
          </aside>

          <div className="min-w-0 flex-1 space-y-5 lg:h-full lg:overflow-y-auto edu-scroll-panel lg:pr-2">
            {/* Trend Summary Cards */}
            {trendsQuery.data && trendsQuery.data.length > 0 && (
              <Card className="p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <TrendingUp className="h-4 w-4 text-indigo-600" />
                  Comparable Closing Rank Trends (Lower rank = more competitive)
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {trendsQuery.data.slice(0, 6).map((t, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">
                          {t.session}
                        </span>
                        <Badge variant="info" className="text-[10px]">
                          {t.cutoffType}
                        </Badge>
                      </div>
                      <p className="mt-2 text-slate-600">
                        Best:{' '}
                        <strong className="text-slate-900">
                          {t.minClosingRank ?? '—'}
                        </strong>{' '}
                        • Median:{' '}
                        <strong className="text-slate-900">
                          {t.medianClosingRank ?? '—'}
                        </strong>{' '}
                        • Max:{' '}
                        <strong className="text-slate-900">
                          {t.maxClosingRank ?? '—'}
                        </strong>
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Sample size: {t.sampleSize} record
                        {t.sampleSize === 1 ? '' : 's'}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-slate-600">
                {cutoffsQuery.isLoading ? (
                  <span>Loading historical cutoff records...</span>
                ) : (
                  <>
                    Showing{' '}
                    <span className="font-semibold text-slate-900">
                      {cutoffsQuery.data?.total ?? 0}
                    </span>{' '}
                    cutoff record
                    {(cutoffsQuery.data?.total ?? 0) === 1 ? '' : 's'}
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

            {cutoffsQuery.isLoading && (
              <Skeleton className="h-72 w-full rounded-2xl" />
            )}

            {cutoffsQuery.isError && !cutoffsQuery.isLoading && (
              <ErrorState
                title="Unable to load cutoff records"
                message="Please try again."
                onRetry={() => void cutoffsQuery.refetch()}
              />
            )}

            {!cutoffsQuery.isLoading &&
              !cutoffsQuery.isError &&
              cutoffsQuery.data?.items.length === 0 && (
                <Card className="p-10 text-center">
                  <TrendingUp className="mx-auto h-10 w-10 text-slate-300" />
                  <h3 className="mt-3 text-base font-semibold text-slate-900">
                    No matching cutoff records found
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

            {!cutoffsQuery.isLoading &&
              !cutoffsQuery.isError &&
              cutoffsQuery.data &&
              cutoffsQuery.data.items.length > 0 && (
                <Card className="overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                          <th className="px-4 py-3">Institution</th>
                          <th className="px-4 py-3">Programme</th>
                          <th className="px-4 py-3">Exam &amp; Session</th>
                          <th className="px-4 py-3">Quota &amp; Category</th>
                          <th className="px-4 py-3">Opening</th>
                          <th className="px-4 py-3">Closing</th>
                          <th className="px-4 py-3 text-right">Shortlist</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {cutoffsQuery.data.items.map((c: PublicCutoffItem) => (
                          <tr key={c.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3 font-medium text-slate-900">
                              {c.offering?.institution?.slug ? (
                                <Link
                                  href={`/colleges/${c.offering.institution.slug}`}
                                  className="hover:text-indigo-700 hover:underline"
                                >
                                  {c.offering.institution.canonicalName}
                                </Link>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-700">
                              {c.offering?.programme ? (
                                <Link
                                  href={`/courses/${encodeURIComponent(c.offering.programme.slug || c.offering.programme.code)}`}
                                  className="hover:text-indigo-700 hover:underline"
                                >
                                  {c.offering.programme.name}
                                </Link>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">
                              <div>
                                {c.examination?.shortName ||
                                  c.examination?.name ||
                                  '—'}
                              </div>
                              <div className="text-slate-400">
                                {c.academicSession?.name ?? '—'}
                                {c.counsellingRound?.roundName
                                  ? ` • ${c.counsellingRound.roundName}`
                                  : ''}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">
                              <div>{c.quota?.name ?? '—'}</div>
                              <div className="text-slate-400">
                                {c.reservationCategory?.name ?? '—'}
                              </div>
                            </td>
                            <td className="px-4 py-3 font-medium text-slate-900">
                              {c.openingRank ??
                                (c.openingScore !== null &&
                                c.openingScore !== undefined
                                  ? String(c.openingScore)
                                  : '—')}
                            </td>
                            <td className="px-4 py-3 font-semibold text-indigo-700">
                              {c.closingRank ??
                                (c.closingScore !== null &&
                                c.closingScore !== undefined
                                  ? String(c.closingScore)
                                  : c.cutoffPercentage !== null &&
                                      c.cutoffPercentage !== undefined
                                    ? `${c.cutoffPercentage}%`
                                    : '—')}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <SaveBookmarkButton
                                entityType="HISTORICAL_CUTOFF"
                                entityId={c.id}
                                label={`${c.offering?.institution?.shortName ?? c.offering?.institution?.canonicalName ?? 'Institution'} Cutoff`}
                                variant="icon"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-500">
                    Historical cutoffs are provided for reference and do not
                    guarantee future admission.
                  </p>
                </Card>
              )}

            {cutoffsQuery.data && cutoffsQuery.data.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                <p className="text-xs text-slate-500">
                  Page {cutoffsQuery.data.page} of{' '}
                  {cutoffsQuery.data.totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="gap-1"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page >= cutoffsQuery.data.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="gap-1"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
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
