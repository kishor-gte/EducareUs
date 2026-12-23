'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileCheck2,
  Globe,
  Landmark,
  Loader2,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import {
  discoveryService,
  type PublicExaminationItem,
} from '@/services/discovery.service';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';

interface ScopeTheme {
  headerBg: string;
  accentBar: string;
  iconBg: string;
  iconText: string;
  badgeBg: string;
  badgeText: string;
  label: string;
}

function getExamScopeTheme(scopeLevel?: string | null): ScopeTheme {
  const scope = (scopeLevel ?? '').toUpperCase();
  if (scope === 'NATIONAL') {
    return {
      headerBg: 'bg-[#EEEDFF]/75',
      accentBar: 'bg-[#4338CA]',
      iconBg: 'bg-[#EEEDFF]',
      iconText: 'text-[#4338CA]',
      badgeBg: 'bg-[#EEEDFF]',
      badgeText: 'text-[#4338CA]',
      label: 'National',
    };
  }
  if (scope === 'STATE') {
    return {
      headerBg: 'bg-[#E8F7F2]/80',
      accentBar: 'bg-[#0D9488]',
      iconBg: 'bg-[#E8F7F2]',
      iconText: 'text-[#0D9488]',
      badgeBg: 'bg-[#E8F7F2]',
      badgeText: 'text-[#0D9488]',
      label: 'State',
    };
  }
  if (scope === 'UNIVERSITY') {
    return {
      headerBg: 'bg-[#EAF2FF]/85',
      accentBar: 'bg-[#2563EB]',
      iconBg: 'bg-[#EAF2FF]',
      iconText: 'text-[#2563EB]',
      badgeBg: 'bg-[#EAF2FF]',
      badgeText: 'text-[#2563EB]',
      label: 'University',
    };
  }
  return {
    headerBg: 'bg-[#F7F8FC]',
    accentBar: 'bg-[#14213D]',
    iconBg: 'bg-[#EEEDFF]',
    iconText: 'text-[#4338CA]',
    badgeBg: 'bg-[#F1F5F9]',
    badgeText: 'text-[#14213D]',
    label: scopeLevel || 'Examination',
  };
}

function ExamsHeroIllustration() {
  return (
    <svg
      viewBox="0 0 280 185"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto max-w-[250px] select-none"
      aria-hidden="true"
    >
      <circle cx="140" cy="94" r="74" fill="#EEEDFF" />
      <circle cx="220" cy="52" r="24" fill="#E8F7F2" />
      <circle cx="56" cy="130" r="20" fill="#FFF4DC" />

      {/* Exam Paper / Checklist */}
      <rect
        x="72"
        y="38"
        width="120"
        height="108"
        rx="10"
        fill="#FFFFFF"
        stroke="#CBD5E1"
        strokeWidth="2"
      />
      <rect x="88" y="54" width="60" height="8" rx="4" fill="#4338CA" />
      {/* Checklist rows */}
      <rect x="88" y="74" width="12" height="12" rx="3" fill="#E8F7F2" stroke="#0D9488" strokeWidth="1.5" />
      <path d="M91 80L93.5 82.5L97 78" stroke="#0D9488" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="108" y="77" width="68" height="6" rx="3" fill="#CBD5E1" />

      <rect x="88" y="96" width="12" height="12" rx="3" fill="#E8F7F2" stroke="#0D9488" strokeWidth="1.5" />
      <path d="M91 102L93.5 104.5L97 100" stroke="#0D9488" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="108" y="99" width="56" height="6" rx="3" fill="#E2E8F0" />

      <rect x="88" y="118" width="12" height="12" rx="3" fill="#FFF4DC" stroke="#F4B740" strokeWidth="1.5" />
      <rect x="108" y="121" width="62" height="6" rx="3" fill="#E2E8F0" />

      {/* Calendar Badge */}
      <g transform="translate(174, 86)">
        <rect x="0" y="0" width="62" height="58" rx="10" fill="#FFFFFF" stroke="#4338CA" strokeWidth="2" />
        <path d="M0 10C0 4.47715 4.47715 0 10 0H52C57.5228 0 62 4.47715 62 10V18H0V10Z" fill="#4338CA" />
        <circle cx="18" cy="36" r="4" fill="#0D9488" />
        <circle cx="31" cy="36" r="4" fill="#F4B740" />
        <circle cx="44" cy="36" r="4" fill="#EEEDFF" />
      </g>

      {/* Sparkles */}
      <path d="M52 46L55 53L62 56L55 59L52 66L49 59L42 56L49 53L52 46Z" fill="#F4B740" />
      <path d="M234 42L236 47L241 49L236 51L234 56L232 51L227 49L232 47L234 42Z" fill="#0D9488" />
    </svg>
  );
}

const SELECT_CLASS =
  'w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white text-[13px] text-[#14213D] ' +
  'focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20 focus:border-[#4338CA] ' +
  'hover:border-[#CBD5E1] disabled:bg-slate-50 disabled:text-slate-400 transition-colors';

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
        limit: 12,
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

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (debouncedSearch) count++;
    if (categoryId) count++;
    if (authorityId) count++;
    if (scopeLevel) count++;
    if (stateId) count++;
    return count;
  }, [debouncedSearch, categoryId, authorityId, scopeLevel, stateId]);

  const filters = filtersQuery.data;
  const examsData = examsQuery.data;
  const exams = examsData?.items ?? [];
  const totalCount = examsData?.total ?? exams.length;
  const currentPage = examsData?.page ?? page;
  const totalPages = examsData?.totalPages ?? 1;

  const filterPanelContent = (
    <div className="space-y-4">
      <div className="rounded-xl bg-[#F7F8FC] border border-[#E2E8F0]/80 p-3.5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4338CA]">
          <Award className="h-3.5 w-3.5" />
          <span>Classification</span>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="exam-filter-category"
            className="block text-xs font-medium text-[#14213D]"
          >
            Examination Category
          </label>
          <select
            id="exam-filter-category"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All Categories</option>
            {filters?.examinationCategories?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="exam-filter-authority"
            className="block text-xs font-medium text-[#14213D]"
          >
            Conducting Authority
          </label>
          <select
            id="exam-filter-authority"
            value={authorityId}
            onChange={(e) => {
              setAuthorityId(e.target.value);
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All Authorities</option>
            {filters?.examinationAuthorities?.map((a) => (
              <option key={a.id} value={a.id}>
                {a.shortName ? `${a.shortName} — ${a.name}` : a.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-xl bg-[#F7F8FC] border border-[#E2E8F0]/80 p-3.5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0D9488]">
          <Globe className="h-3.5 w-3.5" />
          <span>Scope &amp; Region</span>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="exam-filter-scope"
            className="block text-xs font-medium text-[#14213D]"
          >
            Scope Level
          </label>
          <select
            id="exam-filter-scope"
            value={scopeLevel}
            onChange={(e) => {
              setScopeLevel(e.target.value);
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All Scopes</option>
            <option value="NATIONAL">National</option>
            <option value="STATE">State</option>
            <option value="UNIVERSITY">University</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="exam-filter-state"
            className="block text-xs font-medium text-[#14213D]"
          >
            State / Union Territory
          </label>
          <select
            id="exam-filter-state"
            value={stateId}
            onChange={(e) => {
              setStateId(e.target.value);
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All States &amp; UTs</option>
            {filters?.states?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full min-w-0 bg-[#F7F8FC]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Premium Examination Discovery Hero */}
        <section
          className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-xs"
          style={{
            background:
              'linear-gradient(135deg, #EEEDFF 0%, #EAF2FF 55%, #FFFFFF 100%)',
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex-1 min-w-0 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 border border-[#4338CA]/20 shadow-xs">
                <Sparkles className="h-3.5 w-3.5 text-[#4338CA]" />
                <span className="text-[11px] font-semibold tracking-wide uppercase text-[#4338CA]">
                  {competitiveOnly
                    ? 'Competitive & Government Examinations'
                    : 'Entrance & Competitive Examinations'}
                </span>
              </div>

              <div className="space-y-2">
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#14213D]">
                  Your Next Exam.{' '}
                  <span className="text-[#4338CA]">Your Next Opportunity.</span>
                </h1>
                <p className="text-sm sm:text-base text-[#64748B] max-w-2xl leading-relaxed">
                  Discover national, state and university entrance examinations
                  across India and plan your academic journey with confidence.
                </p>
              </div>

              {/* Search, Sort & Exam Calendar Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1 max-w-3xl">
                <div className="relative flex-1 min-w-0">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search by exam name, short name, code, or authority..."
                    aria-label="Search examinations"
                    className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#14213D] placeholder:text-[#94A3B8] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#4338CA]/25 focus:border-[#4338CA] transition-all"
                  />
                  {examsQuery.isFetching && debouncedSearch ? (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4338CA] animate-spin" />
                  ) : (
                    searchInput && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchInput('');
                          setDebouncedSearch('');
                          setPage(1);
                        }}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )
                  )}
                </div>

                <Link
                  href="/exam-calendar"
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors shrink-0"
                >
                  <Calendar className="h-4 w-4" />
                  <span>Exam Calendar</span>
                </Link>
              </div>
            </div>

            <div className="hidden md:flex items-center justify-center shrink-0 lg:pr-2">
              <ExamsHeroIllustration />
            </div>
          </div>
        </section>

        {/* Main Workspace: Filter Sidebar + Results */}
        <div className="flex flex-col lg:flex-row items-start gap-6 w-full min-w-0">
          {/* Desktop Filter Panel */}
          <aside className="hidden lg:block w-[270px] shrink-0 rounded-2xl bg-white border border-[#E2E8F0] p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2 pb-3.5 mb-3.5 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <span className="h-7 w-7 rounded-lg bg-[#EEEDFF] text-[#4338CA] flex items-center justify-center">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                </span>
                <h2 className="text-sm font-bold text-[#14213D]">Filters</h2>
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#4338CA] text-white text-[10px] font-semibold tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </div>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#4338CA] hover:text-[#3730A3] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {filterPanelContent}
          </aside>

          {/* Results Area */}
          <div className="flex-1 min-w-0 w-full space-y-4">
            {/* Results Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white border border-[#E2E8F0] px-4 py-3 shadow-xs">
              <div className="flex flex-wrap items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-[#E2E8F0] bg-[#F7F8FC] text-xs font-semibold text-[#14213D] hover:bg-[#EEEDFF] hover:text-[#4338CA] transition-colors"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Filters</span>
                  {activeFilterCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#4338CA] text-white text-[10px] tabular-nums">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                <div className="text-sm text-[#64748B]">
                  {examsQuery.isLoading ? (
                    <span>Loading examinations...</span>
                  ) : (
                    <span>
                      Showing{' '}
                      <strong className="font-semibold text-[#14213D] tabular-nums">
                        {totalCount}
                      </strong>{' '}
                      {totalCount === 1 ? 'examination' : 'examinations'}
                    </span>
                  )}
                </div>

                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EEEDFF] text-[#4338CA] text-xs font-medium hover:bg-[#E0DEFF] transition-colors cursor-pointer"
                  >
                    <span>Clear {activeFilterCount} active</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <label
                  htmlFor="exam-sort-select"
                  className="text-xs font-medium text-[#64748B] whitespace-nowrap"
                >
                  Sort by:
                </label>
                <select
                  id="exam-sort-select"
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 px-3 rounded-lg border border-[#E2E8F0] bg-[#F7F8FC] text-xs font-medium text-[#14213D] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20 focus:border-[#4338CA]"
                >
                  <option value="name_asc">Name (A–Z)</option>
                  <option value="name_desc">Name (Z–A)</option>
                </select>
              </div>
            </div>

            {/* Loading State */}
            {examsQuery.isLoading && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-white border border-[#E2E8F0] p-5 space-y-4"
                  >
                    <div className="flex items-start gap-3">
                      <Skeleton className="h-11 w-11 rounded-xl shrink-0" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Skeleton className="h-6 w-20 rounded-full" />
                      <Skeleton className="h-6 w-24 rounded-full" />
                    </div>
                    <div className="pt-3 border-t border-[#E2E8F0] flex justify-between">
                      <Skeleton className="h-8 w-8 rounded-lg" />
                      <Skeleton className="h-8 w-28 rounded-lg" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Error State */}
            {examsQuery.isError && !examsQuery.isLoading && (
              <ErrorState
                title="Unable to load examinations"
                message="We encountered an issue fetching the examination directory. Please try again."
                onRetry={() => void examsQuery.refetch()}
              />
            )}

            {/* Empty State */}
            {!examsQuery.isLoading &&
              !examsQuery.isError &&
              exams.length === 0 && (
                <div className="rounded-2xl bg-white border border-[#E2E8F0] p-8 sm:p-12 text-center space-y-3">
                  <div className="mx-auto h-12 w-12 rounded-2xl bg-[#EEEDFF] text-[#4338CA] flex items-center justify-center">
                    <FileCheck2 className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-[#14213D]">
                    No matching examinations found
                  </h3>
                  <p className="text-sm text-[#64748B] max-w-md mx-auto">
                    {activeFilterCount > 0
                      ? 'Try adjusting or resetting your search and filter criteria to see more examinations.'
                      : 'No examinations are currently available.'}
                  </p>
                  {activeFilterCount > 0 && (
                    <div className="pt-2">
                      <Button
                        type="button"
                        onClick={clearAll}
                        className="bg-[#4338CA] hover:bg-[#3730A3] text-white"
                      >
                        <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                        Reset All Filters
                      </Button>
                    </div>
                  )}
                </div>
              )}

            {/* Examination Cards Grid */}
            {!examsQuery.isLoading &&
              !examsQuery.isError &&
              exams.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                  {exams.map((exam: PublicExaminationItem) => {
                    const theme = getExamScopeTheme(exam.scopeLevel);
                    const detailHref = `/exams/${exam.slug || exam.id}`;
                    const nextSession = exam.sessions?.[0];

                    return (
                      <article
                        key={exam.id}
                        className="group relative flex flex-col justify-between rounded-2xl bg-white border border-[#E2E8F0] overflow-hidden shadow-xs hover:shadow-md hover:border-[#4338CA]/35 hover:-translate-y-0.5 transition-all duration-200"
                      >
                        {/* Top Accent */}
                        <div className={`h-1 w-full ${theme.accentBar}`} />

                        {/* Coloured Card Header */}
                        <div
                          className={`px-4 sm:px-5 py-3.5 border-b border-[#E2E8F0]/70 flex items-start justify-between gap-3 ${theme.headerBg}`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div
                              className={`h-10 w-10 rounded-xl ${theme.iconBg} ${theme.iconText} border border-white/80 shadow-xs flex items-center justify-center shrink-0`}
                            >
                              <FileCheck2 className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${theme.badgeBg} ${theme.badgeText} border border-white/60`}
                                >
                                  {theme.label}
                                </span>
                                {exam.code && (
                                  <span className="px-1.5 py-0.5 rounded bg-white/80 border border-[#E2E8F0] text-[10px] font-mono text-[#64748B]">
                                    {exam.code}
                                  </span>
                                )}
                              </div>
                              {exam.shortName && (
                                <p className="mt-1 text-xs font-bold text-[#4338CA] truncate">
                                  {exam.shortName}
                                </p>
                              )}
                            </div>
                          </div>

                          <SaveBookmarkButton
                            entityType="EXAMINATION"
                            entityId={exam.id}
                            label={exam.shortName || exam.name}
                            variant="icon"
                          />
                        </div>

                        {/* Card Body */}
                        <div className="p-4 sm:p-5 space-y-3.5 flex-1">
                          <Link
                            href={detailHref}
                            className="block text-[15px] sm:text-base font-bold text-[#14213D] hover:text-[#4338CA] transition-colors line-clamp-2 leading-snug"
                          >
                            {exam.name}
                          </Link>

                          <div className="space-y-1.5 text-xs text-[#64748B]">
                            {exam.authority?.name && (
                              <p className="flex items-center gap-1.5 truncate">
                                <Landmark className="h-3.5 w-3.5 text-[#4338CA] shrink-0" />
                                <span className="truncate">
                                  {exam.authority.shortName
                                    ? `${exam.authority.shortName} — ${exam.authority.name}`
                                    : exam.authority.name}
                                </span>
                              </p>
                            )}
                            {exam.state?.name && (
                              <p className="flex items-center gap-1.5 truncate">
                                <MapPin className="h-3.5 w-3.5 text-[#0D9488] shrink-0" />
                                <span className="truncate">
                                  {exam.state.name}
                                </span>
                              </p>
                            )}
                          </div>

                          {exam.category?.name && (
                            <div className="flex flex-wrap gap-1.5">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F7F8FC] border border-[#E2E8F0] text-[#14213D] text-[11px] font-medium">
                                <Award className="h-3 w-3 text-[#4338CA]" />
                                {exam.category.name}
                              </span>
                            </div>
                          )}

                          {nextSession && (
                            <div className="rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] px-3 py-2 flex items-center gap-2 text-xs">
                              <Calendar className="h-3.5 w-3.5 text-[#0D9488] shrink-0" />
                              <div className="min-w-0 flex-1">
                                <span className="font-semibold text-[#14213D] truncate block">
                                  {nextSession.sessionLabel || 'Upcoming Session'}
                                </span>
                                {nextSession.schedules?.[0]?.startDate && (
                                  <span className="text-[11px] text-[#64748B]">
                                    {new Date(
                                      nextSession.schedules[0].startDate,
                                    ).toLocaleDateString('en-IN', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                    })}
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Card Footer Actions */}
                        <div className="px-4 sm:px-5 py-3 bg-[#F7F8FC]/80 border-t border-[#E2E8F0] flex items-center justify-end gap-2">

                          <Link
                            href={detailHref}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] text-white text-xs font-semibold shadow-xs transition-colors"
                          >
                            <span>View Exam Details</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-4 rounded-xl bg-white border border-[#E2E8F0] px-4 py-3 shadow-xs">
                <p className="text-xs text-[#64748B]">
                  Page{' '}
                  <strong className="font-semibold text-[#14213D]">
                    {currentPage}
                  </strong>{' '}
                  of{' '}
                  <strong className="font-semibold text-[#14213D]">
                    {totalPages}
                  </strong>
                </p>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="h-8 px-3 text-xs border-[#E2E8F0]"
                  >
                    <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() =>
                      setPage((p) => Math.min(totalPages, p + 1))
                    }
                    className="h-8 px-3 text-xs border-[#E2E8F0]"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Filter examinations"
        >
          <div
            className="fixed inset-0 bg-[#14213D]/40 backdrop-blur-xs"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 w-[300px] max-w-[85vw] h-full bg-white border-r border-[#E2E8F0] flex flex-col shadow-xl">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#4338CA]" />
                <span className="text-sm font-bold text-[#14213D]">
                  Filter Examinations
                </span>
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#4338CA] text-white text-[10px] font-semibold tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {filterPanelContent}
            </div>

            <div className="p-4 border-t border-[#E2E8F0] flex items-center gap-2 bg-[#F7F8FC]">
              {activeFilterCount > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={clearAll}
                  className="flex-1 h-9 text-xs border-[#E2E8F0]"
                >
                  Reset
                </Button>
              )}
              <Button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 h-9 text-xs bg-[#4338CA] hover:bg-[#3730A3] text-white"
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
