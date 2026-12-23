'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  BookOpen,
  Briefcase,
  Building2,
  ChevronRight,
  Code2,
  Cpu,
  FlaskConical,
  GitCompare,
  GraduationCap,
  Layers,
  Loader2,
  Palette,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PaginationBar } from '@/components/ui/pagination';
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

interface CategoryTheme {
  headerBg: string;
  accentBar: string;
  iconBg: string;
  iconText: string;
  badgeBg: string;
  badgeText: string;
  Icon: React.ComponentType<{ className?: string }>;
}

function getCourseCategoryTheme(
  streamName?: string | null,
  disciplineName?: string | null,
): CategoryTheme {
  const combined = `${streamName ?? ''} ${disciplineName ?? ''}`.toLowerCase();

  if (
    combined.includes('engineer') ||
    combined.includes('tech') ||
    combined.includes('polytechnic')
  ) {
    return {
      headerBg: 'bg-[#EEEDFF]/70',
      accentBar: 'bg-[#4338CA]',
      iconBg: 'bg-[#EEEDFF]',
      iconText: 'text-[#4338CA]',
      badgeBg: 'bg-[#EEEDFF]',
      badgeText: 'text-[#4338CA]',
      Icon: Cpu,
    };
  }
  if (
    combined.includes('medic') ||
    combined.includes('health') ||
    combined.includes('pharma') ||
    combined.includes('nurs') ||
    combined.includes('dental')
  ) {
    return {
      headerBg: 'bg-[#E8F7F2]/80',
      accentBar: 'bg-[#0D9488]',
      iconBg: 'bg-[#E8F7F2]',
      iconText: 'text-[#0D9488]',
      badgeBg: 'bg-[#E8F7F2]',
      badgeText: 'text-[#0D9488]',
      Icon: Stethoscope,
    };
  }
  if (
    combined.includes('business') ||
    combined.includes('manage') ||
    combined.includes('commerce') ||
    combined.includes('finance')
  ) {
    return {
      headerBg: 'bg-[#FFF4DC]/80',
      accentBar: 'bg-[#F4B740]',
      iconBg: 'bg-[#FFF4DC]',
      iconText: 'text-[#B45309]',
      badgeBg: 'bg-[#FFF4DC]',
      badgeText: 'text-[#B45309]',
      Icon: Briefcase,
    };
  }
  if (
    combined.includes('computer') ||
    combined.includes('software') ||
    combined.includes('it') ||
    combined.includes('data')
  ) {
    return {
      headerBg: 'bg-[#EAF2FF]/85',
      accentBar: 'bg-[#2563EB]',
      iconBg: 'bg-[#EAF2FF]',
      iconText: 'text-[#2563EB]',
      badgeBg: 'bg-[#EAF2FF]',
      badgeText: 'text-[#2563EB]',
      Icon: Code2,
    };
  }
  if (
    combined.includes('art') ||
    combined.includes('humanit') ||
    combined.includes('design') ||
    combined.includes('social')
  ) {
    return {
      headerBg: 'bg-[#F3E8FF]/70',
      accentBar: 'bg-[#7C3AED]',
      iconBg: 'bg-[#F3E8FF]',
      iconText: 'text-[#6D28D9]',
      badgeBg: 'bg-[#F3E8FF]',
      badgeText: 'text-[#6D28D9]',
      Icon: Palette,
    };
  }
  if (combined.includes('science') || combined.includes('research')) {
    return {
      headerBg: 'bg-[#E8F7F2]/70',
      accentBar: 'bg-[#059669]',
      iconBg: 'bg-[#E8F7F2]',
      iconText: 'text-[#059669]',
      badgeBg: 'bg-[#E8F7F2]',
      badgeText: 'text-[#059669]',
      Icon: FlaskConical,
    };
  }

  return {
    headerBg: 'bg-[#F7F8FC]',
    accentBar: 'bg-[#14213D]',
    iconBg: 'bg-[#EEEDFF]',
    iconText: 'text-[#4338CA]',
    badgeBg: 'bg-[#F1F5F9]',
    badgeText: 'text-[#14213D]',
    Icon: BookOpen,
  };
}

function CoursesHeroIllustration() {
  return (
    <svg
      viewBox="0 0 280 185"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto max-w-[250px] select-none"
      aria-hidden="true"
    >
      <circle cx="140" cy="94" r="74" fill="#EEEDFF" />
      <circle cx="220" cy="50" r="24" fill="#E8F7F2" />
      <circle cx="58" cy="130" r="20" fill="#FFF4DC" />

      {/* Certificate / Diploma */}
      <rect
        x="74"
        y="46"
        width="132"
        height="92"
        rx="10"
        fill="#FFFFFF"
        stroke="#CBD5E1"
        strokeWidth="2"
      />
      <rect x="90" y="64" width="66" height="8" rx="4" fill="#4338CA" />
      <rect x="90" y="80" width="96" height="6" rx="3" fill="#CBD5E1" />
      <rect x="90" y="92" width="80" height="6" rx="3" fill="#E2E8F0" />
      <rect x="90" y="108" width="52" height="12" rx="6" fill="#E8F7F2" />
      <circle cx="176" cy="112" r="14" fill="#FFF4DC" stroke="#F4B740" strokeWidth="2" />
      <path d="M170 112L174 116L182 108" stroke="#B45309" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Graduation Cap */}
      <g transform="translate(186, 18) rotate(10)">
        <path d="M24 0L48 11L24 22L0 11L24 0Z" fill="#14213D" />
        <path d="M11 16V26C11 29.5 16.8 32 24 32C31.2 32 37 29.5 37 26V16L24 22L11 16Z" fill="#4338CA" />
        <line x1="43" y1="13" x2="43" y2="28" stroke="#F4B740" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="43" cy="30" r="3" fill="#F4B740" />
      </g>

      {/* Stacked Books */}
      <g transform="translate(30, 114)">
        <rect x="0" y="26" width="56" height="11" rx="3.5" fill="#0D9488" />
        <rect x="6" y="14" width="48" height="11" rx="3.5" fill="#4338CA" />
        <rect x="12" y="2" width="40" height="11" rx="3.5" fill="#F4B740" />
      </g>

      {/* Sparkles */}
      <path d="M52 48L55 55L62 58L55 61L52 68L49 61L42 58L49 55L52 48Z" fill="#F4B740" />
      <path d="M236 112L238 117L243 119L238 121L236 126L234 121L229 119L234 117L236 112Z" fill="#0D9488" />
    </svg>
  );
}

const SELECT_CLASS =
  'w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white text-[13px] text-[#14213D] ' +
  'focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20 focus:border-[#4338CA] ' +
  'hover:border-[#CBD5E1] disabled:bg-slate-50 disabled:text-slate-400 transition-colors';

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

  // Sync incoming URL changes (e.g. clicking Explore -> Undergraduate/PG/Professional while already on /courses)
  const urlLevelParam = searchParams.get('level')?.trim().toLowerCase() ?? '';
  const urlEducationLevelIdParam = searchParams.get('educationLevelId') ?? '';
  useEffect(() => {
    if (urlLevelParam && urlLevelParam !== levelAlias) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLevelAlias(urlLevelParam);
      setEducationLevelId('');
      setPage(1);
    } else if (
      urlEducationLevelIdParam &&
      urlEducationLevelIdParam !== educationLevelId
    ) {
      setEducationLevelId(urlEducationLevelIdParam);
      setLevelAlias('');
      setPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlLevelParam, urlEducationLevelIdParam]);

  // Resolve level=ug|pg|prof alias to the matching EducationLevel UUID once filter options arrive
  useEffect(() => {
    if (!levelAlias || educationLevelId || !filters?.educationLevels?.length) {
      return;
    }
    const targetCode =
      LEVEL_ALIAS_TO_CODE[levelAlias] ?? levelAlias.toUpperCase();
    const match = filters.educationLevels.find(
      (l) =>
        l.code.toUpperCase() === targetCode ||
        l.name.toUpperCase() === targetCode,
    );
    if (match) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEducationLevelId(match.id);
    }
  }, [levelAlias, educationLevelId, filters]);

  // Sync URL query params
  useEffect(() => {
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
    const target = qs ? `${pathname}?${qs}` : pathname;
    router.replace(target, { scroll: false });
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

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (debouncedSearch) count++;
    if (educationLevelId || levelAlias) count++;
    if (streamId) count++;
    if (disciplineId) count++;
    if (qualificationId) count++;
    if (studyModeId) count++;
    return count;
  }, [
    debouncedSearch,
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
        limit: 12,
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
          setPage(1);
        },
      });
    }
    if (educationLevelId && filters?.educationLevels) {
      const l = filters.educationLevels.find((x) => x.id === educationLevelId);
      if (l) {
        chips.push({
          key: 'level',
          label: l.name,
          onRemove: () => {
            setEducationLevelId('');
            setLevelAlias('');
            setPage(1);
          },
        });
      }
    }
    if (streamId && filters?.streams) {
      const s = filters.streams.find((x) => x.id === streamId);
      if (s) {
        chips.push({
          key: 'stream',
          label: s.name,
          onRemove: () => {
            setStreamId('');
            setPage(1);
          },
        });
      }
    }
    if (disciplineId && filters?.disciplines) {
      const d = filters.disciplines.find((x) => x.id === disciplineId);
      if (d) {
        chips.push({
          key: 'discipline',
          label: d.name,
          onRemove: () => {
            setDisciplineId('');
            setPage(1);
          },
        });
      }
    }
    if (qualificationId && filters?.qualifications) {
      const q = filters.qualifications.find((x) => x.id === qualificationId);
      if (q) {
        chips.push({
          key: 'qualification',
          label: q.name,
          onRemove: () => {
            setQualificationId('');
            setPage(1);
          },
        });
      }
    }
    if (studyModeId && filters?.studyModes) {
      const m = filters.studyModes.find((x) => x.id === studyModeId);
      if (m) {
        chips.push({
          key: 'mode',
          label: m.name,
          onRemove: () => {
            setStudyModeId('');
            setPage(1);
          },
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

  const filterPanelContent = (
    <div className="space-y-4">
      <div className="rounded-xl bg-[#F7F8FC] border border-[#E2E8F0]/80 p-3.5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4338CA]">
          <GraduationCap className="h-3.5 w-3.5" />
          <span>Level &amp; Qualification</span>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="course-filter-level"
            className="block text-xs font-medium text-[#14213D]"
          >
            Education Level
          </label>
          <select
            id="course-filter-level"
            value={educationLevelId}
            onChange={(e) => {
              setEducationLevelId(e.target.value);
              setLevelAlias('');
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All Levels</option>
            {filters?.educationLevels?.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="course-filter-qualification"
            className="block text-xs font-medium text-[#14213D]"
          >
            Qualification
          </label>
          <select
            id="course-filter-qualification"
            value={qualificationId}
            onChange={(e) => {
              setQualificationId(e.target.value);
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All Qualifications</option>
            {filters?.qualifications?.map((q) => (
              <option key={q.id} value={q.id}>
                {q.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-xl bg-[#F7F8FC] border border-[#E2E8F0]/80 p-3.5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0D9488]">
          <Layers className="h-3.5 w-3.5" />
          <span>Stream &amp; Discipline</span>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="course-filter-stream"
            className="block text-xs font-medium text-[#14213D]"
          >
            Academic Stream
          </label>
          <select
            id="course-filter-stream"
            value={streamId}
            onChange={(e) => {
              setStreamId(e.target.value);
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All Streams</option>
            {filters?.streams?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="course-filter-discipline"
            className="block text-xs font-medium text-[#14213D]"
          >
            Discipline
          </label>
          <select
            id="course-filter-discipline"
            value={disciplineId}
            onChange={(e) => {
              setDisciplineId(e.target.value);
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All Disciplines</option>
            {filters?.disciplines?.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-xl bg-[#F7F8FC] border border-[#E2E8F0]/80 p-3.5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4338CA]">
          <BookOpen className="h-3.5 w-3.5" />
          <span>Delivery</span>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="course-filter-mode"
            className="block text-xs font-medium text-[#14213D]"
          >
            Study Mode
          </label>
          <select
            id="course-filter-mode"
            value={studyModeId}
            onChange={(e) => {
              setStudyModeId(e.target.value);
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All Study Modes</option>
            {filters?.studyModes?.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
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
        {/* Premium Academic Discovery Hero */}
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
                  Academic Discovery
                </span>
              </div>

              <div className="space-y-2">
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#14213D]">
                  Discover Courses.{' '}
                  <span className="text-[#4338CA]">Shape Your Future.</span>
                </h1>
                <p className="text-sm sm:text-base text-[#64748B] max-w-2xl leading-relaxed">
                  Explore academic programmes, qualifications and career
                  pathways across India to find the right education for your
                  future.
                </p>
              </div>

              {/* Search & Explore Colleges Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1 max-w-3xl">
                <div className="relative flex-1 min-w-0">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search by programme name, code, qualification, stream or discipline..."
                    aria-label="Search courses and programmes"
                    className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#14213D] placeholder:text-[#94A3B8] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#4338CA]/25 focus:border-[#4338CA] transition-all"
                  />
                  {programmesQuery.isFetching && debouncedSearch ? (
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
                  href="/colleges"
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors shrink-0"
                >
                  <Building2 className="h-4 w-4" />
                  <span>Explore Colleges</span>
                </Link>
              </div>
            </div>

            <div className="hidden md:flex items-center justify-center shrink-0 lg:pr-2">
              <CoursesHeroIllustration />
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
                  {programmesQuery.isLoading ? (
                    <span>Loading programmes...</span>
                  ) : (
                    <span>
                      Showing{' '}
                      <strong className="font-semibold text-[#14213D] tabular-nums">
                        {totalProgrammes}
                      </strong>{' '}
                      {totalProgrammes === 1 ? 'programme' : 'programmes'}
                    </span>
                  )}
                </div>

                {activeChips.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeChips.map((chip) => (
                      <button
                        key={chip.key}
                        type="button"
                        onClick={chip.onRemove}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EEEDFF] text-[#4338CA] text-xs font-medium hover:bg-[#E0DEFF] transition-colors cursor-pointer"
                      >
                        <span>{chip.label}</span>
                        <X className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <Link
                href="/compare"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#4338CA]/25 bg-[#EEEDFF]/60 text-[#4338CA] hover:bg-[#EEEDFF] text-xs font-semibold transition-colors shrink-0"
              >
                <GitCompare className="h-3.5 w-3.5" />
                <span>Compare</span>
              </Link>
            </div>

            {/* Loading State */}
            {programmesQuery.isLoading && (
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
                        <Skeleton className="h-3 w-1/3" />
                      </div>
                    </div>
                    <Skeleton className="h-10 w-full rounded-lg" />
                    <div className="flex gap-2">
                      <Skeleton className="h-6 w-20 rounded-full" />
                      <Skeleton className="h-6 w-24 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Error State */}
            {programmesQuery.isError && !programmesQuery.isLoading && (
              <ErrorState
                title="Unable to load courses"
                message="We encountered an issue fetching academic programmes. Please try again."
                onRetry={() => void programmesQuery.refetch()}
              />
            )}

            {/* Empty State */}
            {!programmesQuery.isLoading &&
              !programmesQuery.isError &&
              programmes.length === 0 && (
                <div className="rounded-2xl bg-white border border-[#E2E8F0] p-8 sm:p-12 text-center space-y-3">
                  <div className="mx-auto h-12 w-12 rounded-2xl bg-[#EEEDFF] text-[#4338CA] flex items-center justify-center">
                    <BookOpen className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-bold text-[#14213D]">
                    No matching programmes found
                  </h3>
                  <p className="text-sm text-[#64748B] max-w-md mx-auto">
                    {activeFilterCount > 0
                      ? 'Try adjusting or resetting your search and filter criteria to discover more programmes.'
                      : 'No programmes are currently available.'}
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

            {/* Course Cards Grid */}
            {!programmesQuery.isLoading &&
              !programmesQuery.isError &&
              programmes.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                  {programmes.map((prog) => {
                    const theme = getCourseCategoryTheme(
                      prog.stream?.name,
                      prog.discipline?.name,
                    );
                    const CategoryIcon = theme.Icon;
                    const detailHref = `/courses/${prog.slug || prog.id}`;
                    const offeringsCount = prog._count?.offerings ?? 0;

                    return (
                      <article
                        key={prog.id}
                        className="group relative flex flex-col justify-between rounded-2xl bg-white border border-[#E2E8F0] overflow-hidden shadow-xs hover:shadow-md hover:border-[#4338CA]/35 hover:-translate-y-0.5 transition-all duration-200"
                      >
                        {/* Top Accent */}
                        <div className={`h-1 w-full ${theme.accentBar}`} />

                        {/* Coloured Academic Header */}
                        <div
                          className={`px-4 sm:px-5 py-3.5 border-b border-[#E2E8F0]/70 flex items-start gap-3 ${theme.headerBg}`}
                        >
                          <div
                            className={`h-10 w-10 rounded-xl ${theme.iconBg} ${theme.iconText} border border-white/80 shadow-xs flex items-center justify-center shrink-0`}
                          >
                            <CategoryIcon className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <Link
                              href={detailHref}
                              className="text-[15px] sm:text-base font-bold text-[#14213D] hover:text-[#4338CA] transition-colors line-clamp-2 leading-snug"
                            >
                              {prog.name}
                            </Link>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              {prog.shortName && (
                                <span className="text-xs font-semibold text-[#4338CA]">
                                  {prog.shortName}
                                </span>
                              )}
                              {prog.code && (
                                <span className="px-1.5 py-0.5 rounded bg-white/80 border border-[#E2E8F0] text-[10px] font-mono text-[#64748B]">
                                  {prog.code}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Card Body */}
                        <div className="p-4 sm:p-5 space-y-3.5 flex-1">
                          {prog.description && (
                            <p className="text-xs sm:text-[13px] text-[#64748B] line-clamp-2 leading-relaxed">
                              {prog.description}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-1.5">
                            {prog.educationLevel?.name && (
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium ${theme.badgeBg} ${theme.badgeText}`}
                              >
                                <GraduationCap className="h-3 w-3" />
                                {prog.educationLevel.name}
                              </span>
                            )}
                            {prog.qualification?.name && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EAF2FF] text-[#14213D] text-[11px] font-medium">
                                <Award className="h-3 w-3 text-[#4338CA]" />
                                {prog.qualification.name}
                              </span>
                            )}
                            {prog.stream?.name && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F7F8FC] border border-[#E2E8F0] text-[#64748B] text-[11px] font-medium">
                                <Layers className="h-3 w-3" />
                                {prog.stream.name}
                              </span>
                            )}
                            {prog.discipline?.name && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F7F8FC] border border-[#E2E8F0] text-[#64748B] text-[11px] font-medium">
                                {prog.discipline.name}
                              </span>
                            )}
                          </div>

                          {offeringsCount > 0 && (
                            <div className="pt-1 flex items-center gap-1.5 text-xs font-medium text-[#0D9488]">
                              <Building2 className="h-3.5 w-3.5" />
                              <span>
                                Offered by{' '}
                                <strong className="font-semibold">
                                  {offeringsCount}
                                </strong>{' '}
                                {offeringsCount === 1
                                  ? 'institution'
                                  : 'institutions'}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Card Footer Actions */}
                        <div className="px-4 sm:px-5 py-3 bg-[#F7F8FC]/80 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <SaveBookmarkButton
                              entityType="PROGRAMME"
                              entityId={prog.id}
                              label={prog.shortName || prog.name}
                              variant="icon"
                            />
                            <CompareToggleButton
                              mode="PROGRAMME"
                              item={{
                                id: prog.id,
                                label: prog.shortName || prog.name,
                                sublabel:
                                  [
                                    prog.educationLevel?.name,
                                    prog.stream?.name,
                                  ]
                                    .filter(Boolean)
                                    .join(' • ') || undefined,
                              }}
                            />
                          </div>

                          <Link
                            href={detailHref}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] text-white text-xs font-semibold shadow-xs transition-colors"
                          >
                            <span>View Course Details</span>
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
              <div className="pt-2">
                <PaginationBar
                  page={page}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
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
          aria-label="Filter courses"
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
                  Filter Programmes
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
