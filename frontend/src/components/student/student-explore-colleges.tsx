'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  GitCompare,
  GraduationCap,
  Landmark,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { CompareToggleButton } from '@/components/compare/compare-toggle-button';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import {
  discoveryService,
  type PublicInstitutionItem,
} from '@/services/discovery.service';

function getInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 2 || w === w.toUpperCase());
  if (words.length === 0) return name.slice(0, 2).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function AcademicHeroIllustration() {
  return (
    <svg
      viewBox="0 0 280 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto max-w-[240px] select-none"
      aria-hidden="true"
    >
      {/* Soft background circles */}
      <circle cx="145" cy="92" r="74" fill="#173A83" fillOpacity="0.65" />
      <circle cx="215" cy="52" r="28" fill="#E5B85C" fillOpacity="0.2" />
      <circle cx="65" cy="128" r="22" fill="#2851BD" fillOpacity="0.35" />

      {/* College Building */}
      <rect x="78" y="68" width="124" height="82" rx="8" fill="#FFFFFF" stroke="#E7D5B3" strokeWidth="2" />
      {/* Roof / Pediment */}
      <path d="M68 68L140 30L212 68H68Z" fill="#2851BD" />
      <path d="M84 68L140 39L196 68H84Z" fill="#E8EEFC" />
      <circle cx="140" cy="56" r="6" fill="#E5B85C" />

      {/* Pillars */}
      <rect x="92" y="76" width="10" height="58" rx="3" fill="#E8EEFC" stroke="#2851BD" strokeWidth="1.5" />
      <rect x="116" y="76" width="10" height="58" rx="3" fill="#E8EEFC" stroke="#2851BD" strokeWidth="1.5" />
      <rect x="154" y="76" width="10" height="58" rx="3" fill="#E8EEFC" stroke="#2851BD" strokeWidth="1.5" />
      <rect x="178" y="76" width="10" height="58" rx="3" fill="#E8EEFC" stroke="#2851BD" strokeWidth="1.5" />

      {/* Central Door */}
      <path d="M130 150V116C130 110.477 134.477 106 140 106C145.523 106 150 110.477 150 116V150H130Z" fill="#102445" />
      <rect x="70" y="146" width="140" height="8" rx="4" fill="#E5B85C" />

      {/* Floating Graduation Cap */}
      <g transform="translate(202, 22) rotate(12)">
        <path d="M22 0L44 10L22 20L0 10L22 0Z" fill="#102445" stroke="#E5B85C" strokeWidth="1.2" />
        <path d="M10 15V24C10 27.5 15.5 30 22 30C28.5 30 34 27.5 34 24V15L22 20L10 15Z" fill="#2851BD" />
        <line x1="40" y1="12" x2="40" y2="26" stroke="#E5B85C" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="40" cy="28" r="3" fill="#E5B85C" />
      </g>

      {/* Stacked Books */}
      <g transform="translate(32, 114)">
        <rect x="0" y="24" width="44" height="10" rx="3" fill="#B98B42" />
        <rect x="4" y="13" width="38" height="10" rx="3" fill="#2851BD" />
        <rect x="8" y="2" width="32" height="10" rx="3" fill="#E5B85C" />
      </g>

      {/* Sparkle accents */}
      <path d="M54 52L57 59L64 62L57 65L54 72L51 65L44 62L51 59L54 52Z" fill="#E5B85C" />
      <path d="M236 106L238 111L243 113L238 115L236 120L234 115L229 113L234 111L236 106Z" fill="#E5B85C" />
    </svg>
  );
}

const SELECT_CLASS =
  'w-full h-9 px-3 rounded-lg border border-[#E7D5B3] bg-white text-[13px] text-[#102438] ' +
  'focus:outline-none focus:ring-2 focus:ring-[#2851BD]/20 focus:border-[#2851BD] ' +
  'hover:border-[#B98B42] disabled:bg-[#FAF6ED] disabled:text-[#526174]/60 disabled:cursor-not-allowed ' +
  'transition-colors';

export function StudentExploreColleges({
  detailBasePath = '/colleges',
}: {
  detailBasePath?: string;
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
  const [stateId, setStateId] = useState(
    () => searchParams.get('stateId') ?? '',
  );
  const [districtId, setDistrictId] = useState(
    () => searchParams.get('districtId') ?? '',
  );
  const [institutionTypeId, setInstitutionTypeId] = useState(
    () => searchParams.get('institutionTypeId') ?? '',
  );
  const [educationLevelId, setEducationLevelId] = useState(
    () => searchParams.get('educationLevelId') ?? '',
  );
  const [ownershipIds, setOwnershipIds] = useState<string[]>(() => {
    const raw = searchParams.get('ownershipIds');
    return raw ? raw.split(',').filter(Boolean) : [];
  });
  const [streamId, setStreamId] = useState(
    () => searchParams.get('streamId') ?? '',
  );
  const [studyModeId, setStudyModeId] = useState(
    () => searchParams.get('studyModeId') ?? '',
  );
  const [authorityId, setAuthorityId] = useState(
    () => searchParams.get('authorityId') ?? '',
  );
  const [universityId, setUniversityId] = useState(
    () => searchParams.get('universityId') ?? '',
  );
  const [sort, setSort] = useState(
    () => searchParams.get('sort') ?? 'name_asc',
  );
  const [page, setPage] = useState(() =>
    Math.max(1, Number(searchParams.get('page')) || 1),
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Sync URL query parameters
  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (stateId) params.set('stateId', stateId);
    if (districtId) params.set('districtId', districtId);
    if (institutionTypeId) params.set('institutionTypeId', institutionTypeId);
    if (educationLevelId) params.set('educationLevelId', educationLevelId);
    if (ownershipIds.length > 0)
      params.set('ownershipIds', ownershipIds.join(','));
    if (streamId) params.set('streamId', streamId);
    if (studyModeId) params.set('studyModeId', studyModeId);
    if (authorityId) params.set('authorityId', authorityId);
    if (universityId) params.set('universityId', universityId);
    if (sort && sort !== 'name_asc') params.set('sort', sort);
    if (page > 1) params.set('page', String(page));

    const qs = params.toString();
    const target = qs ? `${pathname}?${qs}` : pathname;
    router.replace(target, { scroll: false });
  }, [
    debouncedSearch,
    stateId,
    districtId,
    institutionTypeId,
    educationLevelId,
    ownershipIds,
    streamId,
    studyModeId,
    authorityId,
    universityId,
    sort,
    page,
    pathname,
    router,
  ]);

  // Debounce search input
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
      educationLevelId,
      ownershipIds.join(','),
      streamId,
      studyModeId,
      authorityId,
      universityId,
      sort,
      page,
    ],
    queryFn: () =>
      discoveryService.listInstitutions({
        search: debouncedSearch || undefined,
        stateId: stateId || undefined,
        districtId: districtId || undefined,
        institutionTypeId: institutionTypeId || undefined,
        educationLevelId: educationLevelId || undefined,
        ownershipIds:
          ownershipIds.length > 0 ? ownershipIds.join(',') : undefined,
        streamId: streamId || undefined,
        studyModeId: studyModeId || undefined,
        authorityId: authorityId || undefined,
        universityId: universityId || undefined,
        sort,
        page,
        limit: 8,
      }),
  });

  const clearAll = useCallback(() => {
    setSearchInput('');
    setDebouncedSearch('');
    setStateId('');
    setDistrictId('');
    setInstitutionTypeId('');
    setEducationLevelId('');
    setOwnershipIds([]);
    setStreamId('');
    setStudyModeId('');
    setAuthorityId('');
    setUniversityId('');
    setSort('name_asc');
    setPage(1);
  }, []);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (debouncedSearch) count++;
    if (stateId) count++;
    if (districtId) count++;
    if (institutionTypeId) count++;
    if (educationLevelId) count++;
    if (ownershipIds.length > 0) count += ownershipIds.length;
    if (streamId) count++;
    if (studyModeId) count++;
    if (authorityId) count++;
    if (universityId) count++;
    return count;
  }, [
    debouncedSearch,
    stateId,
    districtId,
    institutionTypeId,
    educationLevelId,
    ownershipIds,
    streamId,
    studyModeId,
    authorityId,
    universityId,
  ]);

  const toggleOwnership = (id: string) => {
    setOwnershipIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
    setPage(1);
  };

  const filters = filtersQuery.data;
  const institutionsData = institutionsQuery.data;
  const institutions = institutionsData?.items ?? [];
  const totalCount = institutionsData?.total ?? institutions.length;
  const currentPage = institutionsData?.page ?? page;
  const totalPages = institutionsData?.totalPages ?? 1;

  const filterPanelContent = (
    <div className="space-y-4">
      {/* Location Section */}
      <div className="rounded-xl bg-[#FAF6ED] border border-[#E7D5B3]/80 p-3.5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2851BD]">
          <MapPin className="h-3.5 w-3.5 text-[#B98B42]" />
          <span>Location</span>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="student-filter-state"
            className="block text-xs font-medium text-[#102445]"
          >
            State / Union Territory
          </label>
          <select
            id="student-filter-state"
            value={stateId}
            onChange={(e) => {
              setStateId(e.target.value);
              setDistrictId('');
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All States &amp; UTs</option>
            {filters?.states.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="student-filter-district"
            className="block text-xs font-medium text-[#102445]"
          >
            District
          </label>
          <select
            id="student-filter-district"
            value={districtId}
            disabled={!stateId || districtsQuery.isLoading}
            onChange={(e) => {
              setDistrictId(e.target.value);
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">
              {!stateId
                ? 'Select a state first'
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
      </div>

      {/* Institution Profile Section */}
      <div className="rounded-xl bg-[#FAF6ED] border border-[#E7D5B3]/80 p-3.5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#B98B42]">
          <Building2 className="h-3.5 w-3.5" />
          <span>Institution Profile</span>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="student-filter-type"
            className="block text-xs font-medium text-[#102445]"
          >
            Institution Type
          </label>
          <select
            id="student-filter-type"
            value={institutionTypeId}
            onChange={(e) => {
              setInstitutionTypeId(e.target.value);
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All Types</option>
            {filters?.institutionTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        {filters?.ownerships && filters.ownerships.length > 0 && (
          <div className="space-y-2 pt-1">
            <span className="block text-xs font-medium text-[#102445]">
              Ownership
            </span>
            <div className="space-y-1.5">
              {filters.ownerships.map((o) => {
                const checked = ownershipIds.includes(o.id);
                return (
                  <label
                    key={o.id}
                    className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#E8EEFC] border-[#2851BD]/40 text-[#2851BD] font-medium'
                        : 'bg-white border-[#E7D5B3] text-[#102445] hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleOwnership(o.id)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-[#2851BD] focus:ring-[#2851BD]"
                    />
                    <span className="truncate">{o.name}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Academics Section */}
      <div className="rounded-xl bg-[#FAF6ED] border border-[#E7D5B3]/80 p-3.5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2851BD]">
          <GraduationCap className="h-3.5 w-3.5 text-[#B98B42]" />
          <span>Academics</span>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="student-filter-level"
            className="block text-xs font-medium text-[#102445]"
          >
            Education Level
          </label>
          <select
            id="student-filter-level"
            value={educationLevelId}
            onChange={(e) => {
              setEducationLevelId(e.target.value);
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All Levels</option>
            {filters?.educationLevels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="student-filter-stream"
            className="block text-xs font-medium text-[#102445]"
          >
            Stream
          </label>
          <select
            id="student-filter-stream"
            value={streamId}
            onChange={(e) => {
              setStreamId(e.target.value);
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All Streams</option>
            {filters?.streams.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="student-filter-mode"
            className="block text-xs font-medium text-[#102445]"
          >
            Study Mode
          </label>
          <select
            id="student-filter-mode"
            value={studyModeId}
            onChange={(e) => {
              setStudyModeId(e.target.value);
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All Modes</option>
            {filters?.studyModes.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Recognition & Affiliation Section */}
      <div className="rounded-xl bg-[#FAF6ED] border border-[#E7D5B3]/80 p-3.5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#B98B42]">
          <Landmark className="h-3.5 w-3.5" />
          <span>Recognition</span>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="student-filter-authority"
            className="block text-xs font-medium text-[#102445]"
          >
            Approval / Authority
          </label>
          <select
            id="student-filter-authority"
            value={authorityId}
            onChange={(e) => {
              setAuthorityId(e.target.value);
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All Authorities</option>
            {filters?.regulatoryAuthorities?.map((a) => (
              <option key={a.id} value={a.id}>
                {a.code ? `${a.code} — ${a.name}` : a.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="student-filter-university"
            className="block text-xs font-medium text-[#102445]"
          >
            Affiliated University
          </label>
          <select
            id="student-filter-university"
            value={universityId}
            onChange={(e) => {
              setUniversityId(e.target.value);
              setPage(1);
            }}
            className={SELECT_CLASS}
          >
            <option value="">All Universities</option>
            {filters?.universities?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.shortName ? `${u.shortName} — ${u.name}` : u.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full min-w-0 space-y-5">
      {/* Premium Educational Discovery Hero */}
      <section
        className="relative overflow-hidden rounded-2xl border border-[#173A83] bg-[#102445] text-white p-5 sm:p-6 lg:p-7 shadow-[0_20px_48px_-18px_rgba(16,36,69,0.4)]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 12% 20%, rgba(40, 81, 189, 0.28), transparent 45%), radial-gradient(circle at 88% 80%, rgba(229, 184, 92, 0.14), transparent 42%), linear-gradient(135deg, #102445 0%, #142F59 60%, #102445 100%)',
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex-1 min-w-0 space-y-3.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#E5B85C]/40 bg-[#142F49]/90">
              <Sparkles className="h-3.5 w-3.5 text-[#E5B85C]" />
              <span className="text-[11px] font-semibold tracking-wide uppercase text-[#E5B85C]">
                All-India Education Discovery
              </span>
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Find Your Ideal{' '}
                <span className="text-[#E5B85C]">College.</span>
              </h1>
              <p className="text-sm text-[#D5E1EC] max-w-2xl leading-relaxed">
                Discover verified colleges, PUCs, ITIs, polytechnics, and
                professional institutes across India.
              </p>
            </div>

            {/* Search & Quick Compare Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1 max-w-2xl">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#526174]" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by college name, city, or short name..."
                  aria-label="Search colleges"
                  className="w-full h-10 pl-10 pr-9 rounded-xl border border-white/20 bg-white text-sm text-[#102438] placeholder:text-[#526174] shadow-sm focus:outline-none focus:ring-2 focus:ring-[#E5B85C]/50 focus:border-[#E5B85C] transition-all"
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
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#526174] hover:text-[#102445] hover:bg-[#FAF6ED]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <Link
                href="/compare"
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#E5B85C] text-[#102445] hover:bg-[#d6a748] text-xs font-semibold shadow-sm transition-colors shrink-0"
              >
                <GitCompare className="h-4 w-4" />
                <span>Compare Colleges</span>
              </Link>
            </div>
          </div>

          <div className="hidden md:flex items-center justify-center shrink-0 lg:pr-2">
            <AcademicHeroIllustration />
          </div>
        </div>
      </section>

      {/* Main Workspace: Filter Sidebar + Results */}
      <div className="flex flex-col lg:flex-row items-start gap-5 w-full min-w-0">
        {/* Desktop Filter Panel */}
        <aside className="hidden lg:block w-[264px] shrink-0 rounded-2xl bg-white border border-[#E7D5B3] p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2 pb-3.5 mb-3.5 border-b border-[#E7D5B3]">
            <div className="flex items-center gap-2">
              <span className="h-7 w-7 rounded-lg bg-[#E8EEFC] text-[#2851BD] flex items-center justify-center">
                <SlidersHorizontal className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-sm font-bold text-[#102445]">Filters</h2>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#2851BD] text-white text-[10px] font-semibold tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </div>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2851BD] hover:text-[#173A83] cursor-pointer"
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
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white border border-[#E7D5B3] px-4 py-3 shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-[#E7D5B3] bg-[#FAF6ED] text-xs font-semibold text-[#102445] hover:bg-[#E8EEFC] hover:text-[#2851BD] transition-colors"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#2851BD] text-white text-[10px] tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <div className="text-sm text-[#526174]">
                {institutionsQuery.isLoading ? (
                  <span>Loading institutions...</span>
                ) : (
                  <span>
                    Showing{' '}
                    <strong className="font-semibold text-[#102445] tabular-nums">
                      {totalCount}
                    </strong>{' '}
                    {totalCount === 1 ? 'institution' : 'institutions'}
                  </span>
                )}
              </div>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E8EEFC] text-[#2851BD] text-xs font-medium hover:bg-[#D5E0FA] transition-colors cursor-pointer"
                >
                  <span>Clear {activeFilterCount} active</span>
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <label
                htmlFor="student-sort-select"
                className="text-xs font-medium text-[#526174] whitespace-nowrap"
              >
                Sort by:
              </label>
              <select
                id="student-sort-select"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                className="h-9 px-3 rounded-lg border border-[#E7D5B3] bg-[#FAF6ED] text-xs font-medium text-[#102445] focus:outline-none focus:ring-2 focus:ring-[#2851BD]/20 focus:border-[#2851BD]"
              >
                <option value="name_asc">Name (A–Z)</option>
                <option value="name_desc">Name (Z–A)</option>
                <option value="established_desc">Newest Established</option>
                <option value="established_asc">Oldest Established</option>
              </select>
            </div>
          </div>

          {/* Loading State */}
          {institutionsQuery.isLoading && (
            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-white border border-[#E7D5B3] p-5 space-y-4"
                >
                  <div className="flex items-start gap-3.5">
                    <Skeleton className="h-12 w-12 rounded-xl shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Skeleton className="h-6 w-20 rounded-full" />
                    <Skeleton className="h-6 w-24 rounded-full" />
                  </div>
                  <div className="pt-3 border-t border-[#E7D5B3] flex justify-between">
                    <Skeleton className="h-8 w-24 rounded-lg" />
                    <Skeleton className="h-8 w-20 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Error State */}
          {institutionsQuery.isError && (
            <ErrorState
              title="Unable to load colleges"
              message="We encountered an issue fetching the institution directory. Please try again."
              onRetry={() => void institutionsQuery.refetch()}
            />
          )}

          {/* Empty State */}
          {!institutionsQuery.isLoading &&
            !institutionsQuery.isError &&
            institutions.length === 0 && (
              <div className="rounded-2xl bg-white border border-[#E7D5B3] p-8 sm:p-12 text-center space-y-3">
                <div className="mx-auto h-12 w-12 rounded-2xl bg-[#E8EEFC] text-[#2851BD] flex items-center justify-center">
                  <Building2 className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-[#102445]">
                  No matching institutions found
                </h3>
                <p className="text-sm text-[#526174] max-w-md mx-auto">
                  {activeFilterCount > 0
                    ? 'Try adjusting or resetting your search and filter criteria to see more colleges.'
                    : 'No institutions are currently available in the directory.'}
                </p>
                {activeFilterCount > 0 && (
                  <div className="pt-2">
                    <Button
                      type="button"
                      onClick={clearAll}
                      className="bg-[#2851BD] hover:bg-[#173A83] text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                      Reset All Filters
                    </Button>
                  </div>
                )}
              </div>
            )}

          {/* College Cards Grid */}
          {!institutionsQuery.isLoading &&
            !institutionsQuery.isError &&
            institutions.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
                {institutions.map((item: PublicInstitutionItem) => {
                  const detailHref = `${detailBasePath}/${item.slug}`;
                  const locationParts = [
                    item.district?.name,
                    item.state?.name,
                  ].filter(Boolean);
                  const locationText = locationParts.join(', ');
                  const programmes =
                    item.programmeOfferings?.slice(0, 3) ?? [];
                  const extraProgrammesCount =
                    (item.programmeOfferings?.length ?? 0) - programmes.length;
                  const primaryWebsite = item.websites?.[0]?.url;
                  const isVerified =
                    item.verificationStatus === 'VERIFIED' ||
                    item.verificationStatus === 'APPROVED';

                  return (
                    <article
                      key={item.id}
                      className="group relative flex flex-col justify-between rounded-2xl bg-white border border-[#E7D5B3] overflow-hidden shadow-xs hover:shadow-md hover:border-[#2851BD]/35 hover:-translate-y-0.5 transition-all duration-200"
                    >
                      {/* Subtle Coloured Top Accent */}
                      <div
                        className="h-1 w-full"
                        style={{
                          background:
                            'linear-gradient(90deg, #2851BD 0%, #B98B42 70%, #E5B85C 100%)',
                        }}
                      />

                      <div className="p-4 sm:p-5 space-y-3.5 flex-1">
                        {/* Header: Initials + Name + Verified */}
                        <div className="flex items-start gap-3.5">
                          <div className="h-12 w-12 rounded-xl bg-[#E8EEFC] border border-[#2851BD]/15 text-[#2851BD] font-bold text-sm flex items-center justify-center shrink-0">
                            {getInitials(item.shortName || item.canonicalName)}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                href={detailHref}
                                className="text-[15px] font-bold text-[#102445] hover:text-[#2851BD] transition-colors line-clamp-2 leading-snug"
                              >
                                {item.canonicalName}
                              </Link>
                              {isVerified && (
                                <span
                                  title="Verified Institution"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF5E5] text-[#B98B42] text-[10px] font-semibold shrink-0"
                                >
                                  <CheckCircle2 className="h-3 w-3" />
                                  <span className="hidden sm:inline">
                                    Verified
                                  </span>
                                </span>
                              )}
                            </div>

                            {locationText && (
                              <p className="mt-1 flex items-center gap-1.5 text-xs text-[#526174] truncate">
                                <MapPin className="h-3.5 w-3.5 text-[#B98B42] shrink-0" />
                                <span className="truncate">{locationText}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Metadata Pills */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.institutionType?.name && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E8EEFC] text-[#2851BD] text-[11px] font-medium">
                              <Building2 className="h-3 w-3" />
                              {item.institutionType.name}
                            </span>
                          )}
                          {item.ownership?.name && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF6ED] text-[#102445] text-[11px] font-medium">
                              <Award className="h-3 w-3 text-[#2851BD]" />
                              {item.ownership.name}
                            </span>
                          )}
                          {item.establishedYear && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF6ED] border border-[#E7D5B3] text-[#526174] text-[11px] font-medium">
                              <Calendar className="h-3 w-3" />
                              Est. {item.establishedYear}
                            </span>
                          )}
                        </div>

                        {/* Available Programmes (only when data exists) */}
                        {programmes.length > 0 && (
                          <div className="pt-1 space-y-1.5">
                            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#526174] uppercase tracking-wide">
                              <BookOpen className="h-3 w-3 text-[#B98B42]" />
                              <span>Programmes</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {programmes.map((po) => (
                                <span
                                  key={po.id}
                                  className="px-2 py-0.5 rounded-md bg-[#FFF5E5] text-[#B98B42] text-[11px] font-medium truncate max-w-[180px]"
                                >
                                  {po.programme?.name}
                                </span>
                              ))}
                              {extraProgrammesCount > 0 && (
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[#526174] text-[11px] font-medium">
                                  +{extraProgrammesCount} more
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Card Footer Actions */}
                      <div className="px-4 sm:px-5 py-3 bg-[#FAF6ED]/80 border-t border-[#E7D5B3] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <SaveBookmarkButton
                            entityType="INSTITUTION"
                            entityId={item.id}
                            label={item.shortName || item.canonicalName}
                            variant="icon"
                          />
                          <CompareToggleButton
                            mode="INSTITUTION"
                            item={{
                              id: item.id,
                              label: item.shortName || item.canonicalName,
                              sublabel: locationText || undefined,
                            }}
                          />
                          {primaryWebsite && (
                            <a
                              href={primaryWebsite}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Visit official website"
                              aria-label={`Visit ${item.canonicalName} website`}
                              className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-[#E7D5B3] bg-white text-[#526174] hover:text-[#2851BD] hover:border-[#2851BD]/40 transition-colors"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>

                        <Link
                          href={detailHref}
                          className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#2851BD] hover:bg-[#173A83] text-white text-xs font-semibold shadow-xs transition-colors"
                        >
                          <span>View Details</span>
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
            <div className="flex items-center justify-between gap-4 rounded-xl bg-white border border-[#E7D5B3] px-4 py-3 shadow-xs">
              <p className="text-xs text-[#526174]">
                Page{' '}
                <strong className="font-semibold text-[#102445]">
                  {currentPage}
                </strong>{' '}
                of{' '}
                <strong className="font-semibold text-[#102445]">
                  {totalPages}
                </strong>
              </p>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="h-8 px-3 text-xs border-[#E7D5B3]"
                >
                  <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                  Previous
                </Button>
                <div className="hidden sm:flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                    (p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          setPage(p);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        aria-label={`Go to page ${p}`}
                        aria-current={p === currentPage ? 'page' : undefined}
                        className={`h-8 min-w-8 rounded-lg px-2 text-xs font-semibold transition-colors cursor-pointer ${
                          p === currentPage
                            ? 'bg-[#2851BD] text-white shadow-xs'
                            : 'border border-[#E7D5B3] bg-white text-[#102445] hover:bg-[#E8EEFC] hover:text-[#2851BD]'
                        }`}
                      >
                        {p}
                      </button>
                    ),
                  )}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="h-8 px-3 text-xs border-[#E7D5B3]"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile / Tablet Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Filter colleges"
        >
          <div
            className="fixed inset-0 bg-[#102445]/40 backdrop-blur-xs"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 w-[300px] max-w-[85vw] h-full bg-white border-r border-[#E7D5B3] flex flex-col shadow-xl">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#E7D5B3]">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#2851BD]" />
                <span className="text-sm font-bold text-[#102445]">
                  Filter Colleges
                </span>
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

            <div className="p-4 border-t border-[#E7D5B3] flex items-center gap-2 bg-[#FAF6ED]">
              {activeFilterCount > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={clearAll}
                  className="flex-1 h-9 text-xs border-[#E7D5B3]"
                >
                  Reset
                </Button>
              )}
              <Button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 h-9 text-xs bg-[#2851BD] hover:bg-[#173A83] text-white"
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
