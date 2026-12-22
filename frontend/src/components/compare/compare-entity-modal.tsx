'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import {
  type CompareSelectionItem,
  MODE_LABEL,
} from '@/providers/comparison-provider';
import {
  comparisonService,
  type ComparisonMode,
} from '@/services/comparison.service';
import { discoveryService } from '@/services/discovery.service';

interface CompareEntityModalProps {
  open: boolean;
  onClose: () => void;
  mode: ComparisonMode;
  excludeIds: string[];
  replacingItem: CompareSelectionItem | null;
  onSelect: (item: CompareSelectionItem) => void;
}

const PAGE_SIZE = 8;

export function CompareEntityModal(props: CompareEntityModalProps) {
  if (!props.open) return null;
  return <CompareEntityModalInner key={props.mode} {...props} />;
}

function CompareEntityModalInner({
  open,
  onClose,
  mode,
  excludeIds,
  replacingItem,
  onSelect,
}: CompareEntityModalProps) {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [stateId, setStateId] = useState('');
  const [educationLevelId, setEducationLevelId] = useState('');
  const [streamId, setStreamId] = useState('');
  const [studyModeId, setStudyModeId] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const filtersQuery = useQuery({
    queryKey: ['public-filters'],
    queryFn: () => discoveryService.getFilterOptions(),
    enabled: open,
  });

  const choicesQuery = useQuery({
    queryKey: [
      'compare-entity-choices',
      mode,
      debouncedSearch,
      stateId,
      educationLevelId,
      streamId,
      studyModeId,
      page,
    ],
    enabled: open,
    queryFn: async (): Promise<{
      items: CompareSelectionItem[];
      total: number;
      totalPages: number;
    }> => {
      if (mode === 'INSTITUTION') {
        const res = await discoveryService.listInstitutions({
          search: debouncedSearch || undefined,
          stateId: stateId || undefined,
          page,
          limit: PAGE_SIZE,
        });
        return {
          items: res.items.map((inst) => ({
            id: inst.id,
            label: inst.shortName || inst.canonicalName,
            sublabel:
              [
                inst.institutionType?.name,
                inst.ownership?.name,
                inst.district?.name,
                inst.state?.name,
              ]
                .filter(Boolean)
                .join(' • ') || null,
          })),
          total: res.total,
          totalPages: Math.max(1, res.totalPages),
        };
      }

      if (mode === 'UNIVERSITY') {
        const all = await discoveryService.listUniversities(
          debouncedSearch || undefined,
          stateId || undefined,
        );
        const total = all.length;
        const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
        const slice = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
        return {
          items: slice.map((u) => ({
            id: u.id,
            label: u.shortName || u.name,
            sublabel:
              [u.universityCategory ?? u.universityType, u.state?.name]
                .filter(Boolean)
                .join(' • ') || null,
          })),
          total,
          totalPages,
        };
      }

      if (mode === 'PROGRAMME') {
        const all = await discoveryService.listProgrammes({
          search: debouncedSearch || undefined,
          educationLevelId: educationLevelId || undefined,
          streamId: streamId || undefined,
        });
        const total = all.length;
        const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
        const slice = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
        return {
          items: slice.map((p) => ({
            id: p.id,
            label: p.shortName ? `${p.shortName} — ${p.name}` : p.name,
            sublabel:
              [
                p.educationLevel?.name,
                p.stream?.name,
                p.qualification?.name,
              ]
                .filter(Boolean)
                .join(' • ') || null,
          })),
          total,
          totalPages,
        };
      }

      const res = await comparisonService.searchOfferings({
        search: debouncedSearch || undefined,
        educationLevelId: educationLevelId || undefined,
        streamId: streamId || undefined,
        studyModeId: studyModeId || undefined,
        page,
        limit: PAGE_SIZE,
      });
      return {
        items: res.data.map((o) => ({
          id: o.id,
          label: `${o.programme.shortName || o.programme.name} — ${o.institution.shortName || o.institution.canonicalName}`,
          sublabel:
            [
              o.studyMode.name,
              o.academicSession.name,
              o.institution.state?.name,
            ]
              .filter(Boolean)
              .join(' • ') || null,
        })),
        total: res.meta.total,
        totalPages: Math.max(1, res.meta.totalPages),
      };
    },
  });

  const excludedSet = useMemo(() => new Set(excludeIds), [excludeIds]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const filters = filtersQuery.data;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        replacingItem
          ? `Replace ${replacingItem.label}`
          : `Add ${MODE_LABEL[mode]} to comparison`
      }
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-150"
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in zoom-in-95 duration-150">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {replacingItem
                ? `Replace "${replacingItem.label}"`
                : `Add ${MODE_LABEL[mode]} to Compare`}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Only published, active {MODE_LABEL[mode].toLowerCase()} are shown.
              Duplicate entries cannot be added twice.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close selector modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3 space-y-2.5">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={`Search ${MODE_LABEL[mode].toLowerCase()} by name or code...`}
              aria-label={`Search ${MODE_LABEL[mode]}`}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-hidden"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear modal search"
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(mode === 'INSTITUTION' || mode === 'UNIVERSITY') && (
              <select
                value={stateId}
                onChange={(e) => {
                  setStateId(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by state"
                className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
              >
                <option value="">All States</option>
                {filters?.states.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}

            {(mode === 'PROGRAMME' || mode === 'PROGRAMME_OFFERING') && (
              <>
                <select
                  value={educationLevelId}
                  onChange={(e) => {
                    setEducationLevelId(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by education level"
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
                >
                  <option value="">All Education Levels</option>
                  {filters?.educationLevels.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
                <select
                  value={streamId}
                  onChange={(e) => {
                    setStreamId(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by stream"
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
                >
                  <option value="">All Streams</option>
                  {filters?.streams.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </>
            )}

            {mode === 'PROGRAMME_OFFERING' && (
              <select
                value={studyModeId}
                onChange={(e) => {
                  setStudyModeId(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by study mode"
                className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
              >
                <option value="">All Study Modes</option>
                {filters?.studyModes.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2">
          {choicesQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : choicesQuery.isError ? (
            <ErrorState
              message="Unable to load selectable items."
              onRetry={() => choicesQuery.refetch()}
            />
          ) : choicesQuery.data && choicesQuery.data.items.length > 0 ? (
            choicesQuery.data.items.map((item) => {
              const alreadySelected = excludedSet.has(item.id);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5 hover:border-indigo-200 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {item.label}
                    </p>
                    {item.sublabel && (
                      <p className="truncate text-xs text-slate-500">
                        {item.sublabel}
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={alreadySelected ? 'outline' : 'primary'}
                    disabled={alreadySelected}
                    onClick={() => {
                      onSelect(item);
                      onClose();
                    }}
                    className="shrink-0 gap-1"
                  >
                    {alreadySelected ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Selected
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" />
                        {replacingItem ? 'Select' : 'Add'}
                      </>
                    )}
                  </Button>
                </div>
              );
            })
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
              No matching published records found for these criteria.
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs text-slate-600">
          <span>
            {choicesQuery.data
              ? `${choicesQuery.data.total} available item${choicesQuery.data.total === 1 ? '' : 's'}`
              : 'Loading...'}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </Button>
            <span className="tabular-nums">
              Page {page} of {choicesQuery.data?.totalPages ?? 1}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={page >= (choicesQuery.data?.totalPages ?? 1)}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
