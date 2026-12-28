'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderPlus,
  GitCompare,
  Pencil,
  Search,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { CompareToggleButton } from '@/components/compare/compare-toggle-button';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { useShortlistSummary } from '@/hooks/use-shortlist';
import { ApiClientError } from '@/lib/api-client';
import { useComparison } from '@/providers/comparison-provider';
import type { ComparisonMode } from '@/services/comparison.service';
import {
  type ShortlistEntityType,
  type ShortlistItem,
  type ShortlistPriority,
  shortlistService,
} from '@/services/shortlist.service';

function isComparableEntityType(
  entityType: ShortlistEntityType,
): entityType is ComparisonMode {
  return (
    entityType === 'INSTITUTION' ||
    entityType === 'UNIVERSITY' ||
    entityType === 'PROGRAMME' ||
    entityType === 'PROGRAMME_OFFERING'
  );
}

const ENTITY_TABS: Array<{
  value: '' | ShortlistEntityType;
  label: string;
  emptyHref: string;
  emptyLabel: string;
}> = [
  { value: '', label: 'All Items', emptyHref: '/colleges', emptyLabel: 'Explore Colleges' },
  { value: 'INSTITUTION', label: 'Colleges', emptyHref: '/colleges', emptyLabel: 'Browse Colleges' },
  { value: 'UNIVERSITY', label: 'Universities', emptyHref: '/universities', emptyLabel: 'Browse Universities' },
  { value: 'PROGRAMME', label: 'Courses', emptyHref: '/courses', emptyLabel: 'Browse Courses' },
  { value: 'PROGRAMME_OFFERING', label: 'Offerings', emptyHref: '/courses', emptyLabel: 'Explore Offerings' },
  { value: 'EXAMINATION', label: 'Examinations', emptyHref: '/exams', emptyLabel: 'Browse Exams' },
  { value: 'ADMISSION_CYCLE', label: 'Admissions', emptyHref: '/admissions', emptyLabel: 'Explore Admissions' },
  { value: 'HISTORICAL_CUTOFF', label: 'Cutoffs', emptyHref: '/cutoffs', emptyLabel: 'Explore Cutoffs' },
];

const PRIORITY_STYLES: Record<ShortlistPriority, { label: string; cls: string }> = {
  HIGH: { label: 'High Priority', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  INTERESTED: { label: 'Interested', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  EXPLORING: { label: 'Exploring', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
};

const ENTITY_LABEL: Record<ShortlistEntityType, string> = {
  INSTITUTION: 'College',
  UNIVERSITY: 'University',
  PROGRAMME: 'Course',
  PROGRAMME_OFFERING: 'Offering',
  EXAMINATION: 'Exam',
  ADMISSION_CYCLE: 'Admission',
  HISTORICAL_CUTOFF: 'Cutoff',
};

function StudentShortlistInner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { mode: compareMode, items: compareItems } = useComparison();

  const [searchInput, setSearchInput] = useState(() => searchParams.get('search') ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get('search') ?? '');
  const [entityType, setEntityType] = useState<'' | ShortlistEntityType>(
    () => (searchParams.get('entityType') as ShortlistEntityType) || '',
  );
  const [priority, setPriority] = useState<'' | ShortlistPriority | 'UNSET'>(
    () => (searchParams.get('priority') as ShortlistPriority | 'UNSET') || '',
  );
  const [collectionId, setCollectionId] = useState(
    () => searchParams.get('collectionId') ?? '',
  );
  const [availability, setAvailability] = useState<'' | 'AVAILABLE' | 'UNAVAILABLE'>(
    () => (searchParams.get('availability') as 'AVAILABLE' | 'UNAVAILABLE') || '',
  );
  const [sort, setSort] = useState<
    'recent' | 'oldest' | 'name_asc' | 'name_desc' | 'priority'
  >(() => {
    const s = searchParams.get('sort');
    if (s === 'oldest' || s === 'name_asc' || s === 'name_desc' || s === 'priority') {
      return s;
    }
    return 'recent';
  });
  const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get('page')) || 1));

  // Notes editor modal state
  const [noteTarget, setNoteTarget] = useState<ShortlistItem | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  // Collections manager modal state
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCollectionDesc, setNewCollectionDesc] = useState('');
  const [editingCollection, setEditingCollection] = useState<{
    id: string;
    name: string;
    description: string;
  } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      const trimmed = searchInput.trim();
      if (trimmed !== debouncedSearch) {
        setDebouncedSearch(trimmed);
        setPage(1);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput, debouncedSearch]);

  useEffect(() => {
    const sp = new URLSearchParams();
    if (debouncedSearch) sp.set('search', debouncedSearch);
    if (entityType) sp.set('entityType', entityType);
    if (priority) sp.set('priority', priority);
    if (collectionId) sp.set('collectionId', collectionId);
    if (availability) sp.set('availability', availability);
    if (sort !== 'recent') sp.set('sort', sort);
    if (page > 1) sp.set('page', String(page));
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [
    availability,
    collectionId,
    debouncedSearch,
    entityType,
    page,
    pathname,
    priority,
    router,
    sort,
  ]);

  const summaryQuery = useShortlistSummary();
  const listQuery = useQuery({
    queryKey: [
      'shortlist',
      'list',
      debouncedSearch,
      entityType,
      priority,
      collectionId,
      availability,
      sort,
      page,
    ],
    queryFn: () =>
      shortlistService.listItems({
        search: debouncedSearch || undefined,
        entityType: entityType || undefined,
        priority: priority || undefined,
        collectionId: collectionId || undefined,
        availability: availability || undefined,
        sort,
        page,
        limit: 8,
      }),
  });

  const invalidateAll = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['shortlist'] });
  }, [queryClient]);

  const updateItemMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        priority?: ShortlistPriority | null;
        notes?: string | null;
        collectionId?: string | null;
      };
    }) => shortlistService.updateItem(id, payload),
    onSuccess: async () => {
      await invalidateAll();
      toast.success('Shortlist item updated.');
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to update item.',
      );
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: (id: string) => shortlistService.removeItem(id),
    onSuccess: async () => {
      await invalidateAll();
      toast.success('Removed from My Shortlist.');
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to remove item.',
      );
    },
  });

  const createCollectionMutation = useMutation({
    mutationFn: () =>
      shortlistService.createCollection({
        name: newCollectionName.trim(),
        description: newCollectionDesc.trim() || undefined,
      }),
    onSuccess: async () => {
      setNewCollectionName('');
      setNewCollectionDesc('');
      await invalidateAll();
      toast.success('Collection created.');
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to create collection.',
      );
    },
  });

  const updateCollectionMutation = useMutation({
    mutationFn: () => {
      if (!editingCollection) throw new Error('No collection selected');
      return shortlistService.updateCollection(editingCollection.id, {
        name: editingCollection.name.trim(),
        description: editingCollection.description.trim() || null,
      });
    },
    onSuccess: async () => {
      setEditingCollection(null);
      await invalidateAll();
      toast.success('Collection updated.');
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to update collection.',
      );
    },
  });

  const deleteCollectionMutation = useMutation({
    mutationFn: (id: string) => shortlistService.deleteCollection(id),
    onSuccess: async (_, deletedId) => {
      if (collectionId === deletedId) {
        setCollectionId('');
      }
      await invalidateAll();
      toast.success('Collection deleted. Saved items were preserved.');
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to delete collection.',
      );
    },
  });

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setEntityType('');
    setPriority('');
    setCollectionId('');
    setAvailability('');
    setSort('recent');
    setPage(1);
  };

  const summary = summaryQuery.data;
  const collections = summary?.collections ?? [];
  const items = listQuery.data?.data ?? [];
  const meta = listQuery.data?.meta;
  const hasActiveFilters = Boolean(
    debouncedSearch || entityType || priority || collectionId || availability || sort !== 'recent',
  );
  const currentTabMeta =
    ENTITY_TABS.find((t) => t.value === entityType) ?? ENTITY_TABS[0];

  return (
    <div className="w-full space-y-5">
      {/* Header */}
      <div className="relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-[#17213C] border border-[#17213C] p-5 sm:p-6 text-white shadow-sm">
        <div className="flex items-start gap-3.5 relative z-10">
          <div className="h-11 w-11 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-[#EDE9FE] shrink-0">
            <Bookmark className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold text-white">My Shortlist</h1>
              <span className="inline-flex items-center rounded-full bg-[#0D9488]/20 border border-[#0D9488]/40 px-2.5 py-0.5 text-xs font-semibold text-[#5EEAD4]">
                {summary?.total ?? 0} saved
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#EDE9FE]/85 mt-1">
              Organise saved colleges, universities, courses, offerings, exams,
              admissions, and historical cutoffs with private notes &amp; priorities.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 relative z-10">
          {compareItems.length >= 2 && compareMode && (
            <Link
              href={`/compare?mode=${encodeURIComponent(compareMode)}&ids=${encodeURIComponent(compareItems.map((c) => c.id).join(','))}`}
            >
              <Button size="sm" className="gap-1.5 bg-[#4338CA] hover:bg-[#3730A3] text-white">
                <GitCompare className="h-4 w-4" />
                Compare Selected ({compareItems.length})
              </Button>
            </Link>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setCollectionsOpen(true)}
            className="gap-1.5 bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white"
          >
            <FolderPlus className="h-4 w-4 text-[#EDE9FE]" />
            Manage Collections ({collections.length})
          </Button>
          <Link
            href="/colleges"
            className="inline-flex items-center justify-center h-8 px-3.5 rounded-lg bg-[#4338CA] text-white text-xs font-semibold shadow-xs hover:bg-[#3730A3] transition-colors"
          >
            Explore Colleges
          </Link>
        </div>
      </div>

      {/* Category Tabs */}
      <div
        className="flex flex-nowrap overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible gap-1.5"
        role="tablist"
        aria-label="Shortlist categories"
      >
        {ENTITY_TABS.map((tab) => {
          const count =
            tab.value === ''
              ? (summary?.total ?? 0)
              : (summary?.byType[tab.value] ?? 0);
          const active = entityType === tab.value;
          return (
            <button
              key={tab.value || 'ALL'}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setEntityType(tab.value);
                setPage(1);
              }}
              className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                  active ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search, Filters & Sort Toolbar */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="h-4 w-4 absolute left-3 top-2.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search saved name, notes, or details..."
              aria-label="Search shortlist"
              className="w-full h-9 pl-9 pr-8 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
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
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <Select
            aria-label="Filter by priority"
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value as '' | ShortlistPriority | 'UNSET');
              setPage(1);
            }}
          >
            <option value="">All Priorities</option>
            <option value="HIGH">High Priority</option>
            <option value="INTERESTED">Interested</option>
            <option value="EXPLORING">Exploring</option>
            <option value="UNSET">No Priority Set</option>
          </Select>

          <Select
            aria-label="Filter by collection"
            value={collectionId}
            onChange={(e) => {
              setCollectionId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Collections</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.itemCount})
              </option>
            ))}
          </Select>

          <div className="flex gap-2">
            <Select
              aria-label="Filter by availability"
              value={availability}
              onChange={(e) => {
                setAvailability(e.target.value as '' | 'AVAILABLE' | 'UNAVAILABLE');
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="UNAVAILABLE">Unavailable</option>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Showing <strong className="text-slate-900">{items.length}</strong> of{' '}
            <strong className="text-slate-900">{meta?.total ?? 0}</strong> saved{' '}
            {(meta?.total ?? 0) === 1 ? 'item' : 'items'}
          </p>

          <div className="flex items-center gap-2">
            <label htmlFor="shortlist-sort" className="text-xs text-slate-500">
              Sort:
            </label>
            <select
              id="shortlist-sort"
              value={sort}
              onChange={(e) => {
                setSort(
                  e.target.value as
                    | 'recent'
                    | 'oldest'
                    | 'name_asc'
                    | 'name_desc'
                    | 'priority',
                );
                setPage(1);
              }}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-800"
            >
              <option value="recent">Recently Saved</option>
              <option value="oldest">Oldest Saved</option>
              <option value="name_asc">Name A–Z</option>
              <option value="name_desc">Name Z–A</option>
              <option value="priority">Priority (High First)</option>
            </select>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearFilters}
              >
                Clear All
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Items List */}
      {listQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
      ) : listQuery.isError ? (
        <ErrorState
          message="Unable to load your saved opportunities."
          onRetry={() => void listQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <Bookmark className="h-9 w-9 mx-auto text-slate-300" />
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">
              {hasActiveFilters
                ? 'No saved items match your current filters'
                : `No saved ${currentTabMeta.label.toLowerCase()} yet`}
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {hasActiveFilters
                ? 'Try clearing your search or filter selections to see your saved opportunities.'
                : 'Bookmark institutions, courses, exams, admissions, or cutoffs while browsing to track them here.'}
            </p>
          </div>
          <div className="flex justify-center gap-2 pt-1">
            {hasActiveFilters && (
              <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                Clear All
              </Button>
            )}
            <Link href={currentTabMeta.emptyHref}>
              <Button size="sm">{currentTabMeta.emptyLabel}</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const pStyle = item.priority ? PRIORITY_STYLES[item.priority] : null;
            const isUnavailable = item.availability === 'UNAVAILABLE';
            return (
              <Card key={item.id} className="p-4 space-y-3">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="neutral">{ENTITY_LABEL[item.entityType]}</Badge>
                      {isUnavailable && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                          <AlertTriangle className="h-3 w-3" />
                          Unavailable
                        </span>
                      )}
                      {pStyle && (
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${pStyle.cls}`}
                        >
                          {pStyle.label}
                        </span>
                      )}
                      {item.collectionName && (
                        <Badge variant="info">{item.collectionName}</Badge>
                      )}
                    </div>

                    {item.detailUrl && !isUnavailable ? (
                      <Link
                        href={item.detailUrl}
                        className="block text-sm font-semibold text-slate-900 hover:text-indigo-700 hover:underline"
                      >
                        {item.title}
                      </Link>
                    ) : (
                      <p className="text-sm font-semibold text-slate-700">
                        {item.title}
                      </p>
                    )}

                    {item.subtitle && (
                      <p className="text-xs text-slate-500">{item.subtitle}</p>
                    )}

                    {!isUnavailable && item.badges.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {item.badges.map((b) => (
                          <span
                            key={b}
                            className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600"
                          >
                            {b}
                          </span>
                        ))}
                        {typeof item.meta.annualFee === 'number' && (
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">
                            ₹{item.meta.annualFee.toLocaleString('en-IN')}/yr
                          </span>
                        )}
                        {typeof item.meta.rankRange === 'string' && (
                          <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700">
                            Rank: {item.meta.rankRange}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Action Controls */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      aria-label={`Priority for ${item.title}`}
                      value={item.priority ?? ''}
                      onChange={(e) =>
                        updateItemMutation.mutate({
                          id: item.id,
                          payload: {
                            priority: (e.target.value || null) as ShortlistPriority | null,
                          },
                        })
                      }
                      className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700"
                    >
                      <option value="">Set Priority</option>
                      <option value="HIGH">High Priority</option>
                      <option value="INTERESTED">Interested</option>
                      <option value="EXPLORING">Exploring</option>
                    </select>

                    {collections.length > 0 && (
                      <select
                        aria-label={`Collection for ${item.title}`}
                        value={item.collectionId ?? ''}
                        onChange={(e) =>
                          updateItemMutation.mutate({
                            id: item.id,
                            payload: {
                              collectionId: e.target.value || null,
                            },
                          })
                        }
                        className="h-8 max-w-full sm:max-w-40 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700"
                      >
                        <option value="">No Collection</option>
                        {collections.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setNoteTarget(item);
                        setNoteDraft(item.notes ?? '');
                      }}
                      className="gap-1"
                    >
                      <StickyNote className="h-3.5 w-3.5 text-indigo-600" />
                      {item.notes ? 'Edit Note' : 'Add Note'}
                    </Button>

                    {!isUnavailable && isComparableEntityType(item.entityType) && (
                      <CompareToggleButton
                        mode={item.entityType}
                        item={{
                          id: item.entityId,
                          label: item.title,
                          sublabel: item.subtitle ?? null,
                        }}
                        variant="pill"
                        stopPropagation={false}
                      />
                    )}

                    {item.detailUrl && !isUnavailable && (
                      <Link href={item.detailUrl}>
                        <Button variant="outline" size="sm" className="gap-1">
                          View Details
                          <ExternalLink className="h-3 w-3" />
                        </Button>
                      </Link>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={removeItemMutation.isPending}
                      onClick={() => removeItemMutation.mutate(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="text-rose-600 hover:bg-rose-50 hover:border-rose-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {item.notes && (
                  <div className="rounded-lg border border-indigo-100 bg-indigo-50/40 px-3 py-2 text-xs text-slate-700 flex items-start justify-between gap-2">
                    <p className="whitespace-pre-wrap break-words">
                      <span className="font-semibold text-indigo-800 mr-1.5">
                        Private Note:
                      </span>
                      {item.notes}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        updateItemMutation.mutate({
                          id: item.id,
                          payload: { notes: null },
                        })
                      }
                      aria-label="Delete private note"
                      className="text-slate-400 hover:text-rose-600 shrink-0"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {meta && meta.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
          <p className="text-xs text-slate-500">
            Page {meta.page} of {meta.totalPages} ({meta.total} total)
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={meta.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={meta.page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Private Notes Modal */}
      <Modal
        open={Boolean(noteTarget)}
        onClose={() => setNoteTarget(null)}
        title={`Private Note — ${noteTarget?.title ?? ''}`}
      >
        <div className="space-y-3">
          <p className="text-xs text-slate-500">
            Private notes are visible only to your student account and never shared
            with institutions or public pages.
          </p>
          <textarea
            rows={4}
            maxLength={1000}
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="e.g., Check hostel fee structure and previous year Round 2 cutoff..."
            className="w-full rounded-lg border border-slate-200 p-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
          />
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>{noteDraft.length} / 1000 characters</span>
            {noteTarget?.notes && (
              <button
                type="button"
                onClick={() => {
                  updateItemMutation.mutate(
                    { id: noteTarget.id, payload: { notes: null } },
                    { onSuccess: () => setNoteTarget(null) },
                  );
                }}
                className="text-rose-600 hover:underline font-medium"
              >
                Delete Note
              </button>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" onClick={() => setNoteTarget(null)}>
              Cancel
            </Button>
            <Button
              disabled={updateItemMutation.isPending}
              onClick={() => {
                if (!noteTarget) return;
                updateItemMutation.mutate(
                  {
                    id: noteTarget.id,
                    payload: { notes: noteDraft.trim() || null },
                  },
                  { onSuccess: () => setNoteTarget(null) },
                );
              }}
            >
              Save Note
            </Button>
          </div>
        </div>
      </Modal>

      {/* Collections Manager Modal */}
      <Modal
        open={collectionsOpen}
        onClose={() => {
          setCollectionsOpen(false);
          setEditingCollection(null);
        }}
        title="Manage Shortlist Collections"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-500">
            Group saved items into personal lists (e.g., Preferred Engineering
            Colleges). Deleting a collection never deletes your saved items.
          </p>

          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-semibold text-slate-700">
              Create New Collection
            </p>
            <Input
              placeholder="Collection name * (e.g., Target NITs & IITs)"
              value={newCollectionName}
              maxLength={80}
              onChange={(e) => setNewCollectionName(e.target.value)}
            />
            <Input
              placeholder="Description (optional)"
              value={newCollectionDesc}
              maxLength={255}
              onChange={(e) => setNewCollectionDesc(e.target.value)}
            />
            <div className="flex justify-end">
              <Button
                size="sm"
                disabled={!newCollectionName.trim() || createCollectionMutation.isPending}
                onClick={() => createCollectionMutation.mutate()}
              >
                Create Collection
              </Button>
            </div>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {collections.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">
                No collections created yet.
              </p>
            ) : (
              collections.map((c) =>
                editingCollection?.id === c.id ? (
                  <div
                    key={c.id}
                    className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-2.5 space-y-2"
                  >
                    <Input
                      value={editingCollection.name}
                      maxLength={80}
                      onChange={(e) =>
                        setEditingCollection({
                          ...editingCollection,
                          name: e.target.value,
                        })
                      }
                    />
                    <Input
                      placeholder="Description"
                      value={editingCollection.description}
                      maxLength={255}
                      onChange={(e) =>
                        setEditingCollection({
                          ...editingCollection,
                          description: e.target.value,
                        })
                      }
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingCollection(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        disabled={!editingCollection.name.trim()}
                        onClick={() => updateCollectionMutation.mutate()}
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {c.name}{' '}
                        <span className="font-normal text-slate-500">
                          ({c.itemCount} items)
                        </span>
                      </p>
                      {c.description && (
                        <p className="text-[11px] text-slate-500 truncate">
                          {c.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingCollection({
                            id: c.id,
                            name: c.name,
                            description: c.description ?? '',
                          })
                        }
                        aria-label={`Rename ${c.name}`}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCollectionMutation.mutate(c.id)}
                        aria-label={`Delete ${c.name}`}
                        className="rounded p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ),
              )
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function StudentShortlistPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl space-y-4">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
      }
    >
      <StudentShortlistInner />
    </Suspense>
  );
}
