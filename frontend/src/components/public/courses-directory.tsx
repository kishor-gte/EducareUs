'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  Building2,
  GraduationCap,
  Layers,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { paginateItems, PaginationBar } from '@/components/ui/pagination';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';
import { CompareToggleButton } from '@/components/compare/compare-toggle-button';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';

const LEVEL_ALIAS_TO_CODE: Record<string, string> = {
  ug: 'UNDERGRADUATE',
  undergraduate: 'UNDERGRADUATE',
  pg: 'POSTGRADUATE',
  postgraduate: 'POSTGRADUATE',
  prof: 'PROFESSIONAL_QUALIFICATION',
  professional: 'PROFESSIONAL_QUALIFICATION',
  'professional-qualification': 'PROFESSIONAL_QUALIFICATION',
};

export function CoursesDirectory() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [searchInput, setSearchInput] = useState(
    () => searchParams.get('search') ?? '',
  );
  const [debouncedSearch, setDebouncedSearch] = useState(
    () => searchParams.get('search') ?? '',
  );
  const [educationLevelId, setEducationLevelId] = useState(
    () => searchParams.get('educationLevelId') ?? '',
  );
  const [levelAlias, setLevelAlias] = useState(
    () => searchParams.get('level')?.trim().toLowerCase() ?? '',
  );
  const [streamId, setStreamId] = useState(
    () => searchParams.get('streamId') ?? '',
  );
  const [disciplineId, setDisciplineId] = useState(
    () => searchParams.get('disciplineId') ?? '',
  );
  const [qualificationId, setQualificationId] = useState(
    () => searchParams.get('qualificationId') ?? '',
  );
  const [studyModeId, setStudyModeId] = useState(
    () => searchParams.get('studyModeId') ?? '',
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);

  const filtersQuery = useQuery({
    queryKey: ['public-filters'],
    queryFn: () => discoveryService.getFilterOptions(),
    staleTime: 5 * 60 * 1000,
  });

  const filters = filtersQuery.data;

  // Sync incoming URL changes (e.g. clicking Explore -> Undergraduate/PG while already on /courses)
  const rawSearchParams = searchParams.toString();
  const lastPushedQsRef = useRef<string>(rawSearchParams);
  const skipNextPushRef = useRef(false);

  useEffect(() => {
    if (rawSearchParams === lastPushedQsRef.current) return;
    lastPushedQsRef.current = rawSearchParams;
    skipNextPushRef.current = true;

    const urlLevel = searchParams.get('level')?.trim().toLowerCase() ?? '';
    const urlEduLevelId = searchParams.get('educationLevelId') ?? '';
    const urlStreamId = searchParams.get('streamId') ?? '';
    const urlDisciplineId = searchParams.get('disciplineId') ?? '';
    const urlQualificationId = searchParams.get('qualificationId') ?? '';
    const urlStudyModeId = searchParams.get('studyModeId') ?? '';
    const urlSearch = searchParams.get('search') ?? '';

    setSearchInput(urlSearch);
    setDebouncedSearch(urlSearch);
    setLevelAlias(urlLevel);
    setEducationLevelId(urlEduLevelId);
    setStreamId(urlStreamId);
    setDisciplineId(urlDisciplineId);
    setQualificationId(urlQualificationId);
    setStudyModeId(urlStudyModeId);
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawSearchParams]);

  // Resolve level=ug|pg|prof alias to the matching EducationLevel UUID once filter options arrive
  useEffect(() => {
    if (!levelAlias || educationLevelId || !filters?.educationLevels?.length) {
      return;
    }
    const targetCode =
      LEVEL_ALIAS_TO_CODE[levelAlias] ?? levelAlias.toUpperCase();
    const matched = filters.educationLevels.find(
      (l) => l.code?.toUpperCase() === targetCode,
    );
    if (matched) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEducationLevelId(matched.id);
    }
  }, [levelAlias, educationLevelId, filters?.educationLevels]);

  useEffect(() => {
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (educationLevelId) {
      params.set('educationLevelId', educationLevelId);
    } else if (levelAlias) {
      params.set('level', levelAlias);
    }
    if (streamId) params.set('streamId', streamId);
    if (disciplineId) params.set('disciplineId', disciplineId);
    if (qualificationId) params.set('qualificationId', qualificationId);
    if (studyModeId) params.set('studyModeId', studyModeId);
    const qs = params.toString();
    if (qs !== lastPushedQsRef.current) {
      lastPushedQsRef.current = qs;
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
  }, [
    debouncedSearch,
    educationLevelId,
    levelAlias,
    streamId,
    disciplineId,
    qualificationId,
    studyModeId,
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

  // BUG-016: Reset pagination whenever any filter changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
  }, [
    educationLevelId,
    levelAlias,
    streamId,
    disciplineId,
    qualificationId,
    studyModeId,
  ]);

  const programmesQuery = useQuery({
    queryKey: [
      'public-programmes',
      debouncedSearch,
      educationLevelId,
      levelAlias,
      streamId,
      disciplineId,
      qualificationId,
      studyModeId,
      page,
    ],
    queryFn: () =>
      discoveryService.listProgrammes({
        search: debouncedSearch || undefined,
        educationLevelId: educationLevelId || undefined,
        level: !educationLevelId && levelAlias ? levelAlias : undefined,
        streamId: streamId || undefined,
        disciplineId: disciplineId || undefined,
        qualificationId: qualificationId || undefined,
        studyModeId: studyModeId || undefined,
        page,
        limit: 8,
      }),
  });

  const clearAll = useCallback(() => {
    setSearchInput('');
    setDebouncedSearch('');
    setEducationLevelId('');
    setLevelAlias('');
    setStreamId('');
    setDisciplineId('');
    setQualificationId('');
    setStudyModeId('');
    setPage(1);
  }, []);

  const programmes = programmesQuery.data?.items ?? [];
  const totalProgrammes = programmesQuery.data?.total ?? programmes.length;
  const totalPages = programmesQuery.data?.totalPages ?? 1;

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
        },
      });
    }
    if (educationLevelId && filters?.educationLevels) {
      const l = filters.educationLevels.find((x) => x.id === educationLevelId);
      if (l) {
        chips.push({
          key: 'level',
          label: `Level: ${l.name}`,
          onRemove: () => {
            setEducationLevelId('');
            setLevelAlias('');
          },
        });
      }
    } else if (levelAlias) {
      chips.push({
        key: 'level-alias',
        label: `Level: ${levelAlias.toUpperCase()}`,
        onRemove: () => setLevelAlias(''),
      });
    }
    if (streamId && filters?.streams) {
      const s = filters.streams.find((x) => x.id === streamId);
      if (s) {
        chips.push({
          key: 'stream',
          label: `Stream: ${s.name}`,
          onRemove: () => setStreamId(''),
        });
      }
    }
    if (disciplineId && filters?.disciplines) {
      const d = filters.disciplines.find((x) => x.id === disciplineId);
      if (d) {
        chips.push({
          key: 'discipline',
          label: `Discipline: ${d.name}`,
          onRemove: () => setDisciplineId(''),
        });
      }
    }
    if (qualificationId && filters?.qualifications) {
      const q = filters.qualifications.find((x) => x.id === qualificationId);
      if (q) {
        chips.push({
          key: 'qualification',
          label: `Qualification: ${q.name}`,
          onRemove: () => setQualificationId(''),
        });
      }
    }
    if (studyModeId && filters?.studyModes) {
      const m = filters.studyModes.find((x) => x.id === studyModeId);
      if (m) {
        chips.push({
          key: 'mode',
          label: `Mode: ${m.name}`,
          onRemove: () => setStudyModeId(''),
        });
      }
    }
    return chips;
  }, [
    debouncedSearch,
    educationLevelId,
    streamId,
    disciplineId,
    qualificationId,
    studyModeId,
    filters,
  ]);

  const filterPanel = (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Filter Programmes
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
          Education Level
        </label>
        <select
          value={educationLevelId}
          onChange={(e) => setEducationLevelId(e.target.value)}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Education Levels</option>
          {filters?.educationLevels.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Academic Stream
        </label>
        <select
          value={streamId}
          onChange={(e) => setStreamId(e.target.value)}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Streams</option>
          {filters?.streams.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {filters?.disciplines && filters.disciplines.length > 0 && (
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Discipline
          </label>
          <select
            value={disciplineId}
            onChange={(e) => setDisciplineId(e.target.value)}
            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Disciplines</option>
            {filters.disciplines.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {filters?.qualifications && filters.qualifications.length > 0 && (
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Qualification
          </label>
          <select
            value={qualificationId}
            onChange={(e) => setQualificationId(e.target.value)}
            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">All Qualifications</option>
            {filters.qualifications.map((q) => (
              <option key={q.id} value={q.id}>
                {q.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Study Mode
        </label>
        <select
          value={studyModeId}
          onChange={(e) => setStudyModeId(e.target.value)}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Study Modes</option>
          {filters?.studyModes.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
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
                All-India Academic Pathways
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#14213D] sm:text-3xl">
                Courses &amp; <span className="text-[#4338CA]">Programmes</span>
              </h1>
              <p className="max-w-2xl text-sm text-[#64748B] leading-relaxed">
                Explore recognised programmes from post-Class 10, ITI, and
                Diploma to Undergraduate, Postgraduate, and Doctoral pathways.
              </p>
            </div>

            <Link href="/colleges">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 border-[#4338CA]/25 bg-white text-[#4338CA] hover:bg-[#EEEDFF]"
              >
                <Building2 className="h-4 w-4 text-[#4338CA]" />
                Explore Colleges
              </Button>
            </Link>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by programme name, code, qualification, stream, or discipline..."
                aria-label="Search courses"
                className="edu-input h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setDebouncedSearch('');
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMobileFiltersOpen(true)}
              className="h-11 gap-1.5 px-3.5 lg:hidden shrink-0 self-start sm:self-auto"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {activeChips.length > 0 && (
                <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-xs font-semibold text-white">
                  {activeChips.length}
                </span>
              )}
            </Button>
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
                {programmesQuery.isLoading ? (
                  <span>Searching programmes...</span>
                ) : (
                  <>
                    Showing{' '}
                    <span className="font-semibold text-slate-900">
                      {programmes.length}
                    </span>{' '}
                    active programme{programmes.length === 1 ? '' : 's'}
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

            {programmesQuery.isLoading && (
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

            {programmesQuery.isError && !programmesQuery.isLoading && (
              <ErrorState
                title="Unable to load programmes"
                message="We could not fetch the courses directory right now. Please try again."
                onRetry={() => void programmesQuery.refetch()}
              />
            )}

            {!programmesQuery.isLoading &&
              !programmesQuery.isError &&
              programmes.length === 0 && (
                <Card className="p-10 text-center">
                  <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
                  <h3 className="mt-3 text-base font-semibold text-slate-900">
                    No matching programmes found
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

            {!programmesQuery.isLoading &&
              !programmesQuery.isError &&
              programmes.length > 0 && (
                <>
                <div className="edu-stagger grid grid-cols-1 gap-4 md:grid-cols-2">
                  {programmes.map((p) => {
                    const slugOrCode = p.slug || p.code || p.id;
                    const offeringCount = p._count?.offerings ?? 0;
                    return (
                      <Card
                        key={p.id}
                        interactive
                        className="group flex flex-col justify-between p-5"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {p.educationLevel?.name && (
                              <Badge variant="info" className="text-[11px]">
                                {p.educationLevel.name}
                              </Badge>
                            )}
                            {p.qualification?.name && (
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                                {p.qualification.name}
                              </span>
                            )}
                          </div>

                          <Link
                            href={`/courses/${encodeURIComponent(slugOrCode)}`}
                            className="mt-2 block text-base font-semibold leading-snug text-slate-900 group-hover:text-indigo-700"
                          >
                            {p.name}
                            {p.shortName && p.shortName !== p.name && (
                              <span className="ml-1.5 text-sm font-normal text-slate-500">
                                ({p.shortName})
                              </span>
                            )}
                          </Link>

                          {p.description && (
                            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                              {p.description}
                            </p>
                          )}

                          <div className="mt-2.5 flex flex-wrap gap-2 text-xs text-slate-600">
                            {p.stream?.name && (
                              <span className="inline-flex items-center gap-1">
                                <Layers className="h-3.5 w-3.5 text-slate-400" />
                                {p.stream.name}
                              </span>
                            )}
                            {p.discipline?.name && (
                              <span className="inline-flex items-center gap-1">
                                <GraduationCap className="h-3.5 w-3.5 text-slate-400" />
                                {p.discipline.name}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                          <span className="text-xs font-medium text-slate-500">
                            {offeringCount > 0
                              ? `${offeringCount} verified institution${offeringCount === 1 ? '' : 's'}`
                              : 'Offerings awaiting publication'}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <SaveBookmarkButton
                              entityType="PROGRAMME"
                              entityId={p.id}
                              label={p.shortName || p.name}
                              variant="icon"
                            />
                            <CompareToggleButton
                              mode="PROGRAMME"
                              item={{
                                id: p.id,
                                label: p.shortName || p.name,
                                sublabel:
                                  [p.educationLevel?.name, p.stream?.name]
                                    .filter(Boolean)
                                    .join(' • ') || null,
                              }}
                              variant="icon"
                            />
                            <Link
                              href={`/courses/${encodeURIComponent(slugOrCode)}`}
                            >
                              <Button size="sm">View Course Details</Button>
                            </Link>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
                <PaginationBar
                  className="mt-6"
                  page={page}
                  totalPages={totalPages}
                  totalItems={totalProgrammes}
                  onPageChange={setPage}
                />
                </>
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
