'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  GitCompare,
  GraduationCap,
  Landmark,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { CompareToggleButton } from '@/components/compare/compare-toggle-button';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';
import { Badge, Card } from '@/components/ui/card';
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

export function CollegesDirectory({
  detailBasePath = '/colleges',
  isStudentPortal = false,
}: {
  detailBasePath?: string;
  isStudentPortal?: boolean;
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
        limit: 12,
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
  const districts = useMemo(
    () => districtsQuery.data ?? [],
    [districtsQuery.data],
  );

  // Active filter chips for quick removal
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
    if (stateId && filters?.states) {
      const s = filters.states.find((x) => x.id === stateId);
      if (s) {
        chips.push({
          key: 'state',
          label: `State: ${s.name}`,
          onRemove: () => {
            setStateId('');
            setDistrictId('');
            setPage(1);
          },
        });
      }
    }
    if (districtId && districts.length > 0) {
      const d = districts.find((x) => x.id === districtId);
      if (d) {
        chips.push({
          key: 'district',
          label: `District: ${d.name}`,
          onRemove: () => {
            setDistrictId('');
            setPage(1);
          },
        });
      }
    }
    if (institutionTypeId && filters?.institutionTypes) {
      const t = filters.institutionTypes.find(
        (x) => x.id === institutionTypeId,
      );
      if (t) {
        chips.push({
          key: 'type',
          label: `Type: ${t.name}`,
          onRemove: () => {
            setInstitutionTypeId('');
            setPage(1);
          },
        });
      }
    }
    if (educationLevelId && filters?.educationLevels) {
      const l = filters.educationLevels.find((x) => x.id === educationLevelId);
      if (l) {
        chips.push({
          key: 'level',
          label: `Level: ${l.name}`,
          onRemove: () => {
            setEducationLevelId('');
            setPage(1);
          },
        });
      }
    }
    if (streamId && filters?.streams) {
      const st = filters.streams.find((x) => x.id === streamId);
      if (st) {
        chips.push({
          key: 'stream',
          label: `Stream: ${st.name}`,
          onRemove: () => {
            setStreamId('');
            setPage(1);
          },
        });
      }
    }
    if (studyModeId && filters?.studyModes) {
      const sm = filters.studyModes.find((x) => x.id === studyModeId);
      if (sm) {
        chips.push({
          key: 'mode',
          label: `Mode: ${sm.name}`,
          onRemove: () => {
            setStudyModeId('');
            setPage(1);
          },
        });
      }
    }
    if (authorityId && filters?.regulatoryAuthorities) {
      const au = filters.regulatoryAuthorities.find(
        (x) => x.id === authorityId,
      );
      if (au) {
        chips.push({
          key: 'authority',
          label: `Approval: ${au.code || au.name}`,
          onRemove: () => {
            setAuthorityId('');
            setPage(1);
          },
        });
      }
    }
    if (universityId && filters?.universities) {
      const u = filters.universities.find((x) => x.id === universityId);
      if (u) {
        chips.push({
          key: 'university',
          label: `University: ${u.shortName || u.name}`,
          onRemove: () => {
            setUniversityId('');
            setPage(1);
          },
        });
      }
    }
    ownershipIds.forEach((oid) => {
      const o = filters?.ownerships?.find((x) => x.id === oid);
      if (o) {
        chips.push({
          key: `own-${oid}`,
          label: `Ownership: ${o.name}`,
          onRemove: () => toggleOwnership(oid),
        });
      }
    });
    return chips;
  }, [
    debouncedSearch,
    stateId,
    districtId,
    institutionTypeId,
    educationLevelId,
    streamId,
    studyModeId,
    authorityId,
    universityId,
    ownershipIds,
    filters,
    districts,
  ]);

  const filterPanelContent = (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Filter Institutions
        </h2>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            Reset all
          </button>
        )}
      </div>

      {/* State */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          State / Union Territory
        </label>
        <select
          value={stateId}
          onChange={(e) => {
            setStateId(e.target.value);
            setDistrictId('');
            setPage(1);
          }}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="">All States & UTs</option>
          {filters?.states.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* District */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          District
        </label>
        <select
          value={districtId}
          onChange={(e) => {
            setDistrictId(e.target.value);
            setPage(1);
          }}
          disabled={!stateId || districtsQuery.isLoading}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50 disabled:text-slate-400"
        >
          <option value="">
            {!stateId
              ? 'Select a state first'
              : districtsQuery.isLoading
                ? 'Loading districts...'
                : districts.length === 0
                  ? 'No districts available'
                  : 'All Districts'}
          </option>
          {districts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {/* Institution Type */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Institution Type
        </label>
        <select
          value={institutionTypeId}
          onChange={(e) => {
            setInstitutionTypeId(e.target.value);
            setPage(1);
          }}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="">All Institution Types</option>
          {filters?.institutionTypes.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      {/* Education Level */}
      {filters?.educationLevels && filters.educationLevels.length > 0 && (
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Education Level
          </label>
          <select
            value={educationLevelId}
            onChange={(e) => {
              setEducationLevelId(e.target.value);
              setPage(1);
            }}
            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">All Levels</option>
            {filters.educationLevels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Stream */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Stream
        </label>
        <select
          value={streamId}
          onChange={(e) => {
            setStreamId(e.target.value);
            setPage(1);
          }}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="">All Streams</option>
          {filters?.streams.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {/* Study Mode */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
          Study Mode
        </label>
        <select
          value={studyModeId}
          onChange={(e) => {
            setStudyModeId(e.target.value);
            setPage(1);
          }}
          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="">All Study Modes</option>
          {filters?.studyModes.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      {/* Regulatory Authority / Approval */}
      {filters?.regulatoryAuthorities &&
        filters.regulatoryAuthorities.length > 0 && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Approval / Authority
            </label>
            <select
              value={authorityId}
              onChange={(e) => {
                setAuthorityId(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">All Authorities</option>
              {filters.regulatoryAuthorities.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code ? `${a.code} — ${a.name}` : a.name}
                </option>
              ))}
            </select>
          </div>
        )}

      {/* University Affiliation */}
      {filters?.universities && filters.universities.length > 0 && (
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Affiliated University
          </label>
          <select
            value={universityId}
            onChange={(e) => {
              setUniversityId(e.target.value);
              setPage(1);
            }}
            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">All Universities</option>
            {filters.universities.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Ownership */}
      {filters?.ownerships && filters.ownerships.length > 0 && (
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Ownership
          </label>
          <div className="space-y-1.5">
            {filters.ownerships.map((o) => (
              <label
                key={o.id}
                className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-sm text-slate-700 hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  checked={ownershipIds.includes(o.id)}
                  onChange={() => toggleOwnership(o.id)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="leading-tight">{o.name}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="edu-enhanced edu-page-enter min-h-screen bg-slate-50/60">
      {/* Premium Header Band */}
      <div
        className={
          isStudentPortal
            ? 'rounded-2xl border border-[#E2E8F0] bg-gradient-to-br from-[#EEF0FF] via-white to-[#EAF3FF]/60 p-6 shadow-2xs'
            : 'edu-hero-band'
        }
      >
        <div
          className={
            isStudentPortal
              ? 'w-full'
              : 'mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8'
          }
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#4338CA]/20 bg-white px-3 py-1 text-[11px] font-semibold text-[#4338CA]">
                <Sparkles className="h-3.5 w-3.5 text-[#0D9488]" />
                All-India Education Discovery
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#17213C] sm:text-3xl">
                {isStudentPortal ? (
                  <>
                    Find Your Ideal <span className="text-[#4338CA]">College.</span>
                  </>
                ) : (
                  <>
                    Colleges &amp; <span className="text-[var(--color-primary)]">Institutions</span>
                  </>
                )}
              </h1>
              <p className="max-w-2xl text-sm text-[#64748B] leading-relaxed">
                {isStudentPortal
                  ? 'Explore colleges, universities and institutions across India to discover the right academic pathway for your future.'
                  : 'Explore verified universities, colleges, polytechnics, ITIs, schools, and professional institutes across India.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link href="/compare">
                <Button variant="outline" size="sm" className="gap-1.5 bg-white">
                  <GitCompare className="h-4 w-4 text-[#4338CA]" />
                  Compare
                </Button>
              </Link>
              {!isStudentPortal && (
                <Link href="/student/dashboard">
                  <Button variant="outline" size="sm" className="gap-1.5">
                    <GraduationCap className="h-4 w-4 text-indigo-600" />
                    Student Dashboard
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {/* Search & Sort Bar */}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by institution name, city, state, programme, or university..."
                aria-label="Search institutions"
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

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setMobileFiltersOpen(true)}
                className="h-11 gap-1.5 px-3.5 lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-xs font-semibold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </Button>

              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                aria-label="Sort institutions"
                className="edu-select h-11 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium leading-normal text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="name_asc">Name (A–Z)</option>
                <option value="name_desc">Name (Z–A)</option>
                <option value="established_asc">Oldest First</option>
                <option value="established_desc">Newest First</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:h-[calc(100vh-5.5rem)] lg:overflow-hidden">
          {/* Desktop Filter Sidebar */}
          <aside className="hidden w-72 shrink-0 lg:block lg:h-full lg:overflow-y-auto edu-scroll-panel pr-1">
            <Card className="p-4 transition-all duration-300 ease-out">
              {filterPanelContent}
            </Card>
          </aside>

          {/* Results Column */}
          <div className="min-w-0 flex-1 space-y-4 lg:h-full lg:overflow-y-auto edu-scroll-panel lg:pr-2">
            {/* Result Count & Active Chips */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-slate-600">
                {institutionsQuery.isLoading ? (
                  <span>Searching verified institutions...</span>
                ) : (
                  <>
                    Showing{' '}
                    <span className="font-semibold text-slate-900">
                      {institutionsQuery.data?.total ?? 0}
                    </span>{' '}
                    verified institution
                    {(institutionsQuery.data?.total ?? 0) === 1 ? '' : 's'}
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

            {/* Loading State */}
            {institutionsQuery.isLoading && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <Card key={idx} className="p-5">
                    <div className="flex gap-3.5">
                      <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-4 w-2/3" />
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}

            {/* Error State */}
            {institutionsQuery.isError && !institutionsQuery.isLoading && (
              <ErrorState
                title="Unable to load institutions"
                message="We could not fetch the institution directory right now. Please try again."
                onRetry={() => institutionsQuery.refetch()}
              />
            )}

            {/* Empty State */}
            {!institutionsQuery.isLoading &&
              !institutionsQuery.isError &&
              institutionsQuery.data?.items.length === 0 && (
                <Card className="p-10 text-center">
                  <Building2 className="mx-auto h-10 w-10 text-slate-300" />
                  <h3 className="mt-3 text-base font-semibold text-slate-900">
                    No matching institutions found
                  </h3>
                  <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                    Try adjusting your search keywords or removing some filters
                    to see more verified institutions.
                  </p>
                  {activeFilterCount > 0 && (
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

            {/* Institution Cards Grid */}
            {!institutionsQuery.isLoading &&
              !institutionsQuery.isError &&
              institutionsQuery.data &&
              institutionsQuery.data.items.length > 0 && (
                <div className="edu-stagger grid grid-cols-1 gap-4 md:grid-cols-2">
                  {institutionsQuery.data.items.map(
                    (inst: PublicInstitutionItem) => {
                      const primaryWebsite =
                        inst.websites?.find((w) => w.isPrimary)?.url ??
                        inst.websites?.[0]?.url;
                      const totalProgrammes =
                        inst._count?.programmeOfferings ??
                        inst.programmeOfferings?.length ??
                        0;
                      const locationParts = [
                        inst.district?.name,
                        inst.state?.name,
                      ].filter(Boolean);

                      return (
                        <Card
                          key={inst.id}
                          interactive
                          className="group flex flex-col justify-between p-5"
                        >
                          <div>
                            <div className="flex items-start gap-3.5">
                              {/* Logo or Initials Fallback */}
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-sm font-bold text-white shadow-sm">
                                {getInitials(
                                  inst.shortName || inst.canonicalName,
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <Badge
                                    variant="success"
                                    className="gap-1 text-[11px]"
                                  >
                                    <CheckCircle2 className="h-3 w-3" />
                                    Verified
                                  </Badge>
                                  {inst.isInstituteOfNationalImportance && (
                                    <Badge
                                      variant="info"
                                      className="gap-1 text-[11px]"
                                    >
                                      <Award className="h-3 w-3" />
                                      INI
                                    </Badge>
                                  )}
                                  {inst.establishedYear && (
                                    <span className="text-xs text-slate-400">
                                      Est. {inst.establishedYear}
                                    </span>
                                  )}
                                </div>

                                <Link
                                  href={`${detailBasePath}/${inst.slug}`}
                                  className="mt-1 block text-base font-semibold leading-snug text-slate-900 group-hover:text-indigo-700"
                                >
                                  {inst.canonicalName}
                                </Link>

                                {locationParts.length > 0 && (
                                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                                    <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                    <span>{locationParts.join(', ')}</span>
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Metadata Row */}
                            <div className="mt-3.5 flex flex-wrap gap-1.5 text-xs">
                              {inst.institutionType?.name && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700">
                                  <Building2 className="h-3 w-3 text-slate-500" />
                                  {inst.institutionType.name}
                                </span>
                              )}
                              {inst.ownership?.name && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700">
                                  <Landmark className="h-3 w-3 text-slate-500" />
                                  {inst.ownership.name}
                                </span>
                              )}
                              {inst.approvals &&
                                inst.approvals.slice(0, 2).map((app) => (
                                  <span
                                    key={app.id}
                                    className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 font-medium text-emerald-700"
                                  >
                                    {app.authority?.code ||
                                      app.authority?.name ||
                                      'Approved'}
                                  </span>
                                ))}
                            </div>

                            {/* Programmes Preview */}
                            {inst.programmeOfferings &&
                              inst.programmeOfferings.length > 0 && (
                                <div className="mt-3 border-t border-slate-100 pt-3">
                                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                                    Programmes ({totalProgrammes})
                                  </p>
                                  <div className="flex flex-wrap gap-1">
                                    {inst.programmeOfferings
                                      .slice(0, 3)
                                      .map((po) => (
                                        <span
                                          key={po.id}
                                          className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-700"
                                        >
                                          {po.programme?.name}
                                        </span>
                                      ))}
                                    {totalProgrammes > 3 && (
                                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                                        +{totalProgrammes - 3} more
                                      </span>
                                    )}
                                  </div>
                                </div>
                              )}
                          </div>

                          {/* Card Actions */}
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                            <div className="flex items-center gap-1.5">
                              <Link href={`${detailBasePath}/${inst.slug}`}>
                                <Button size="sm">View Details</Button>
                              </Link>
                              {primaryWebsite && (
                                <a
                                  href={primaryWebsite}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  Website
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              <SaveBookmarkButton
                                entityType="INSTITUTION"
                                entityId={inst.id}
                                label={inst.shortName || inst.canonicalName}
                                variant="icon"
                              />
                              <CompareToggleButton
                                mode="INSTITUTION"
                                item={{
                                  id: inst.id,
                                  label: inst.shortName || inst.canonicalName,
                                  sublabel: [
                                    inst.district?.name,
                                    inst.state?.name,
                                  ]
                                    .filter(Boolean)
                                    .join(', ') || null,
                                }}
                                variant="icon"
                              />
                            </div>
                          </div>
                        </Card>
                      );
                    },
                  )}
                </div>
              )}

            {/* Pagination */}
            {institutionsQuery.data &&
              institutionsQuery.data.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                  <p className="text-xs text-slate-500">
                    Page {institutionsQuery.data.page} of{' '}
                    {institutionsQuery.data.totalPages}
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
                      disabled={page >= institutionsQuery.data.totalPages}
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
            <div className="flex-1 overflow-y-auto p-4">
              {filterPanelContent}
            </div>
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
