'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  Landmark,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { CompareToggleButton } from '@/components/compare/compare-toggle-button';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { paginateItems, PaginationBar } from '@/components/ui/pagination';
import {
  PageTransitionShell,
  PremiumHeroBanner,
} from '@/components/ui/motion-primitives';
import { ErrorState, Skeleton } from '@/components/ui/states';
import {
  discoveryService,
  type PublicUniversityItem,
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

const TYPE_ALIAS_TO_CATEGORY: Record<string, string> = {
  central: 'CENTRAL_UNIVERSITY',
  central_university: 'CENTRAL_UNIVERSITY',
  state: 'STATE_UNIVERSITY',
  state_university: 'STATE_UNIVERSITY',
  state_public: 'STATE_PUBLIC',
  deemed: 'DEEMED_UNIVERSITY',
  deemed_university: 'DEEMED_UNIVERSITY',
  private: 'PRIVATE_UNIVERSITY',
  private_university: 'PRIVATE_UNIVERSITY',
  ini: 'INSTITUTE_OF_NATIONAL_IMPORTANCE',
  institute_of_national_importance: 'INSTITUTE_OF_NATIONAL_IMPORTANCE',
};

function resolveUniversityCategory(raw: string | null): string {
  if (!raw) return '';
  const normalized = raw.trim().toLowerCase();
  return TYPE_ALIAS_TO_CATEGORY[normalized] ?? raw.trim().toUpperCase();
}

export function UniversitiesDirectory() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(() => searchParams.get('search') ?? '');
  const [stateId, setStateId] = useState(() => searchParams.get('stateId') ?? '');
  const [universityCategory, setUniversityCategory] = useState(() =>
    resolveUniversityCategory(
      searchParams.get('universityCategory') ?? searchParams.get('type'),
    ),
  );
  const [page, setPage] = useState(() =>
    Math.max(1, Number(searchParams.get('page')) || 1),
  );

  // Sync URL query params when filters change
  useEffect(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (stateId) params.set('stateId', stateId);
    if (universityCategory) {
      params.set('universityCategory', universityCategory);
    }
    if (page > 1) params.set('page', String(page));

    const qs = params.toString();
    const target = qs ? `${pathname}?${qs}` : pathname;
    router.replace(target, { scroll: false });
  }, [search, stateId, universityCategory, page, pathname, router]);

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

  const hasFilters = Boolean(search || stateId || universityCategory);

  const filterPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">Filters</h2>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStateId('');
              setUniversityCategory('');
              setPage(1);
            }}
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
          >
            Reset all
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="uni-state-filter"
          className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
        >
          State &amp; UT
        </label>
        <select
          id="uni-state-filter"
          value={stateId}
          onChange={(e) => {
            setStateId(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by state"
          className="edu-select h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All States &amp; UTs</option>
          {filtersQuery.data?.states.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="uni-category-filter"
          className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
        >
          University Category
        </label>
        <select
          id="uni-category-filter"
          value={universityCategory}
          onChange={(e) => {
            setUniversityCategory(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by university category"
          className="edu-select h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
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
      </div>
    </div>
  );

  return (
    <PageTransitionShell className="min-h-screen bg-slate-50/60 pb-14">
      <PremiumHeroBanner
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Universities' },
        ]}
        eyebrow="All-India Statutory University Registry"
        eyebrowIcon={Sparkles}
        title="Universities Across"
        highlight="India"
        description="Explore verified and published Central, State, Private, Deemed, Open Universities, and Institutes of National Importance."
        actions={
          <Link href="/colleges">
            <Button variant="outline" size="sm">
              <Building2 className="h-4 w-4 text-indigo-600" />
              Browse Colleges
            </Button>
          </Link>
        }
      >
        <div className="pt-2 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="relative md:col-span-12 lg:col-span-12">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search university name, short name, or keyword..."
              aria-label="Search university name"
              className="edu-input h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="md:col-span-6 lg:hidden">
            <select
              value={stateId}
              onChange={(e) => {
                setStateId(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by state (mobile)"
              className="edu-select h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">All States &amp; UTs</option>
              {filtersQuery.data?.states.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-6 lg:hidden flex items-center gap-2">
            <select
              value={universityCategory}
              onChange={(e) => {
                setUniversityCategory(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by university category (mobile)"
              className="edu-select h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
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
            {hasFilters && (
              <Button
                variant="outline"
                size="sm"
                className="h-11 shrink-0"
                onClick={() => {
                  setSearch('');
                  setStateId('');
                  setUniversityCategory('');
                  setPage(1);
                }}
              >
                Reset
              </Button>
            )}
          </div>
        </div>
      </PremiumHeroBanner>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:h-[calc(100vh-5.5rem)] lg:overflow-hidden">
          <aside className="hidden w-72 shrink-0 lg:block lg:h-full lg:overflow-y-auto edu-scroll-panel pr-1">
            <Card className="p-4 transition-all duration-300 ease-out">
              {filterPanel}
            </Card>
          </aside>

          <div className="min-w-0 flex-1 space-y-5 lg:h-full lg:overflow-y-auto edu-scroll-panel lg:pr-2">
        {!universitiesQuery.isLoading && !universitiesQuery.isError && (
          <p className="text-sm text-slate-600">
            Showing{' '}
            <span className="font-semibold text-slate-900 edu-tabular">
              {universitiesQuery.data?.length ?? 0}
            </span>{' '}
            verified universit
            {(universitiesQuery.data?.length ?? 0) === 1 ? 'y' : 'ies'}
          </p>
        )}

        {universitiesQuery.isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="p-5 space-y-3">
                <div className="flex gap-3">
                  <Skeleton className="h-11 w-11 rounded-xl shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-5 w-4/5" />
                  </div>
                </div>
                <Skeleton className="h-9 w-full" />
              </Card>
            ))}
          </div>
        ) : universitiesQuery.isError ? (
          <ErrorState
            message="Unable to load universities. Please try again."
            onRetry={() => void universitiesQuery.refetch()}
          />
        ) : (universitiesQuery.data?.length ?? 0) === 0 ? (
          <Card className="p-10 text-center space-y-2.5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <Landmark className="h-6 w-6" />
            </div>
            <p className="text-base font-semibold text-slate-900">
              No published universities match your criteria
            </p>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Try clearing your search or selecting another state or university
              category.
            </p>
            {hasFilters && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setStateId('');
                  setUniversityCategory('');
                }}
              >
                Clear All Filters
              </Button>
            )}
          </Card>
        ) : (
          <>
          <div className="edu-stagger grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginateItems(universitiesQuery.data ?? [], page, 12).items.map((u: PublicUniversityItem) => (
              <Card
                key={u.id}
                interactive
                className="group p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-teal-600 text-xs font-bold text-white shadow-sm">
                    {getInitials(u.shortName || u.name)}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="success">
                        <CheckCircle2 className="h-3 w-3" />
                        Verified
                      </Badge>
                      {(u.universityCategory || u.universityType) && (
                        <Badge variant="neutral">
                          {(u.universityCategory ?? u.universityType ?? '')
                            .replace(/_/g, ' ')}
                        </Badge>
                      )}
                    </div>
                    <Link
                      href={`/universities/${encodeURIComponent(u.slug)}`}
                      className="block text-base font-bold leading-snug text-slate-900 group-hover:text-indigo-700 transition-colors"
                    >
                      {u.name}
                    </Link>
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span>{u.state?.name ?? 'India'}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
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
                        sublabel:
                          u.universityCategory ?? u.universityType ?? null,
                      }}
                      variant="icon"
                    />
                  </div>
                  {u.websiteUrl && (
                    <a
                      href={u.websiteUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                    >
                      Official Site
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </Card>
            ))}
          </div>
          <PaginationBar
            className="mt-6"
            {...paginateItems(universitiesQuery.data ?? [], page, 12)}
            onPageChange={setPage}
          />
          </>
        )}
          </div>
        </div>
      </div>
    </PageTransitionShell>
  );
}
