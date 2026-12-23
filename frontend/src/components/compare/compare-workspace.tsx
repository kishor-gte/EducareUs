'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookmarkCheck,
  Building2,
  Check,
  Edit3,
  ExternalLink,
  Filter,
  GitCompare,
  GraduationCap,
  Landmark,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { CompareEntityModal } from '@/components/compare/compare-entity-modal';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import {
  type CompareSelectionItem,
  MAX_COMPARE_ITEMS,
  MODE_LABEL,
  useComparison,
} from '@/providers/comparison-provider';
import {
  type CellHighlight,
  type CellStatus,
  type ComparisonContextParams,
  type ComparisonMode,
  comparisonService,
  type SavedComparisonSummary,
} from '@/services/comparison.service';

const ALL_MODES: ComparisonMode[] = [
  'INSTITUTION',
  'UNIVERSITY',
  'PROGRAMME',
  'PROGRAMME_OFFERING',
];

const MODE_DESCRIPTIONS: Record<ComparisonMode, string> = {
  INSTITUTION:
    'Compare colleges side by side on ownership, affiliations, accreditations, NIRF rankings, fees, intake seats, historical cutoffs, and placement statistics.',
  UNIVERSITY:
    'Compare Central, State, Private, and Deemed universities on governance, UGC/NAAC recognition, rankings, and verified affiliated institutions.',
  PROGRAMME:
    'Compare courses and degree pathways across education levels, streams, study modes, eligibility norms, and participating institutions.',
  PROGRAMME_OFFERING:
    'Compare exact Institution + Programme offerings side by side on fees, intake capacity, reservation seats, eligibility, and round-wise cutoffs.',
};

const MODE_ICON: Record<ComparisonMode, React.ComponentType<{ className?: string }>> = {
  INSTITUTION: Building2,
  UNIVERSITY: Landmark,
  PROGRAMME: GraduationCap,
  PROGRAMME_OFFERING: Layers,
};

const HIGHLIGHT_LABELS: Record<CellHighlight, string> = {
  LOWER_FEE: 'Lower Fee',
  SHORTER_DURATION: 'Shorter Duration',
  HIGHER_PLACEMENT: 'Higher Metric',
  MORE_COMPETITIVE_RANK: 'Lower Closing Rank',
};

const EMPTY_DISPLAY_VALUES = new Set([
  '',
  '-',
  '—',
  'n/a',
  'na',
  'none',
  'not available',
  'not applicable',
  'not specified',
  'not published',
  'varies by institution',
  'awaiting verification',
  'unavailable',
]);

function cellHasAddedData(cell: { status: CellStatus; display?: string | null }) {
  if (cell.status !== 'AVAILABLE' && cell.status !== 'NOT_COMPARABLE') {
    return false;
  }
  const normalized = (cell.display ?? '').trim().toLowerCase();
  return !EMPTY_DISPLAY_VALUES.has(normalized);
}

function isComparisonMode(val: string | null): val is ComparisonMode {
  return (
    val === 'INSTITUTION' ||
    val === 'UNIVERSITY' ||
    val === 'PROGRAMME' ||
    val === 'PROGRAMME_OFFERING'
  );
}

function getStatusBadge(status: CellStatus) {
  switch (status) {
    case 'NOT_COMPARABLE':
      return (
        <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
          Not Comparable
        </span>
      );
    case 'AWAITING_VERIFICATION':
      return (
        <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-800">
          Awaiting Verification
        </span>
      );
    case 'UNAVAILABLE':
      return (
        <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
          Unavailable
        </span>
      );
    default:
      return null;
  }
}

export function CompareWorkspace() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuth();
  const isStudent = isAuthenticated && user?.role === 'STUDENT';

  const {
    hydrated,
    mode: trayMode,
    items,
    addItem,
    removeItem,
    replaceSelection,
    clearAll,
  } = useComparison();

  const [workspaceMode, setWorkspaceMode] = useState<ComparisonMode>(
    () => {
      const m = searchParams.get('mode');
      if (isComparisonMode(m)) return m;
      return trayMode ?? 'INSTITUTION';
    },
  );
  const [modeSwitchTarget, setModeSwitchTarget] =
    useState<ComparisonMode | null>(null);

  const [context, setContext] = useState<ComparisonContextParams>(() => ({
    academicSessionId: searchParams.get('academicSessionId') || undefined,
    programmeId: searchParams.get('programmeId') || undefined,
    examinationId: searchParams.get('examinationId') || undefined,
    quotaId: searchParams.get('quotaId') || undefined,
    reservationCategoryId:
      searchParams.get('reservationCategoryId') || undefined,
    counsellingRoundId: searchParams.get('counsellingRoundId') || undefined,
    feePeriod:
      (searchParams.get('feePeriod') as ComparisonContextParams['feePeriod']) ||
      'ALL',
  }));
  const [showDifferencesOnly, setShowDifferencesOnly] = useState(
    () => searchParams.get('diff') === '1',
  );

  // Selector modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [replacingItem, setReplacingItem] =
    useState<CompareSelectionItem | null>(null);

  // Saved comparison state
  const [activeSavedId, setActiveSavedId] = useState<string | null>(
    () => searchParams.get('savedId') || null,
  );
  const [activeSavedName, setActiveSavedName] = useState<string | null>(null);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [pendingSaveDismissed, setPendingSaveDismissed] = useState(false);
  const [saveNameDraft, setSaveNameDraft] = useState<string | null>(null);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameInput, setRenameInput] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const initializedUrlRef = useRef(false);
  const loadedSavedIdRef = useRef<string | null>(null);

  const savedIdParam = searchParams.get('savedId');
  const urlModeParam = searchParams.get('mode');
  const urlIdsParam = searchParams.get('ids');
  const pendingSaveParam = searchParams.get('pendingSave');

  // Hydrate from URL ?mode=...&ids=... once on mount (after localStorage hydration)
  useEffect(() => {
    if (!hydrated || initializedUrlRef.current) return;
    initializedUrlRef.current = true;

    if (savedIdParam) return; // handled by savedSet effect

    if (urlIdsParam) {
      const targetMode = isComparisonMode(urlModeParam)
        ? urlModeParam
        : trayMode ?? 'INSTITUTION';
      const parsedIds = Array.from(
        new Set(
          urlIdsParam
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        ),
      ).slice(0, MAX_COMPARE_ITEMS);

      if (parsedIds.length > 0) {
        const existingMap = new Map(items.map((i) => [i.id, i]));
        replaceSelection(
          targetMode,
          parsedIds.map((id, idx) =>
            existingMap.get(id) ?? {
              id,
              label: `Selected #${idx + 1}`,
            },
          ),
        );
      }
    }
  }, [hydrated, items, replaceSelection, savedIdParam, trayMode, urlIdsParam, urlModeParam]);

  // Load saved comparison set when ?savedId=... is specified
  useEffect(() => {
    if (!hydrated || !savedIdParam || !isStudent) return;
    if (loadedSavedIdRef.current === savedIdParam) return;

    let active = true;
    (async () => {
      try {
        const saved = await comparisonService.getSaved(savedIdParam);
        if (!active) return;
        loadedSavedIdRef.current = saved.id;
        setWorkspaceMode(saved.mode);
        setActiveSavedId(saved.id);
        setActiveSavedName(saved.name);

        const headerMap = new Map(
          (saved.comparison?.entities ?? []).map((e) => [
            e.id,
            e.shortTitle || e.title,
          ]),
        );
        replaceSelection(
          saved.mode,
          saved.entityIds.map((id, idx) => ({
            id,
            label: headerMap.get(id) ?? `Selected #${idx + 1}`,
          })),
        );
        if (saved.context) {
          setContext({
            academicSessionId: saved.context.academicSessionId || undefined,
            programmeId: saved.context.programmeId || undefined,
            examinationId: saved.context.examinationId || undefined,
            quotaId: saved.context.quotaId || undefined,
            reservationCategoryId:
              saved.context.reservationCategoryId || undefined,
            counsellingRoundId: saved.context.counsellingRoundId || undefined,
            feePeriod: saved.context.feePeriod || 'ALL',
          });
          if (typeof saved.context.showDifferencesOnly === 'boolean') {
            setShowDifferencesOnly(saved.context.showDifferencesOnly);
          }
        }
      } catch {
        if (active) {
          toast.error('Unable to open the requested saved comparison.');
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [hydrated, isStudent, replaceSelection, savedIdParam]);

  // List saved comparisons for authenticated students
  const savedListQuery = useQuery({
    queryKey: ['student-comparisons'],
    queryFn: () => comparisonService.listSaved(),
    enabled: isStudent,
  });

  const showSaveDialog =
    saveDialogOpen ||
    (!pendingSaveDismissed &&
      pendingSaveParam === '1' &&
      isStudent &&
      items.length >= 2);

  const effectiveMode = trayMode && items.length > 0 ? trayMode : workspaceMode;
  const entityIds = useMemo(() => items.map((i) => i.id), [items]);

  // Keep URL query params synchronized with comparison state for refresh/sharing
  const currentCompareShareUrl = useMemo(() => {
    const sp = new URLSearchParams();
    sp.set('mode', effectiveMode);
    if (entityIds.length > 0) sp.set('ids', entityIds.join(','));
    if (context.academicSessionId)
      sp.set('academicSessionId', context.academicSessionId);
    if (context.programmeId) sp.set('programmeId', context.programmeId);
    if (context.examinationId) sp.set('examinationId', context.examinationId);
    if (context.quotaId) sp.set('quotaId', context.quotaId);
    if (context.reservationCategoryId)
      sp.set('reservationCategoryId', context.reservationCategoryId);
    if (context.counsellingRoundId)
      sp.set('counsellingRoundId', context.counsellingRoundId);
    if (context.feePeriod && context.feePeriod !== 'ALL')
      sp.set('feePeriod', context.feePeriod);
    if (showDifferencesOnly) sp.set('diff', '1');
    const qs = sp.toString();
    return `${pathname}${qs ? `?${qs}` : ''}`;
  }, [context, effectiveMode, entityIds, pathname, showDifferencesOnly]);

  const comparisonQuery = useQuery({
    queryKey: ['public-compare', effectiveMode, entityIds, context],
    queryFn: () =>
      comparisonService.comparePublic({
        mode: effectiveMode,
        entityIds,
        ...context,
      }),
    enabled: entityIds.length >= 2,
    placeholderData: keepPreviousData,
  });

  // Refresh human-readable labels in tray once backend payload returns
  useEffect(() => {
    const entities = comparisonQuery.data?.entities;
    if (!entities || entities.length === 0) return;
    const needsLabelUpdate = items.some((it) => {
      const matched = entities.find((e) => e.id === it.id);
      return (
        matched &&
        (it.label.startsWith('Selected #') ||
          (matched.shortTitle && it.label !== (matched.shortTitle || matched.title)))
      );
    });
    if (needsLabelUpdate) {
      replaceSelection(
        effectiveMode,
        entities.map((e) => ({
          id: e.id,
          label: e.shortTitle || e.title,
          sublabel: e.subtitle,
        })),
      );
    }
  }, [comparisonQuery.data, effectiveMode, items, replaceSelection]);

  const createSavedMutation = useMutation({
    mutationFn: (name: string) =>
      comparisonService.createSaved({
        name,
        mode: effectiveMode,
        entityIds,
        context: {
          ...context,
          showDifferencesOnly,
        },
      }),
    onSuccess: (created) => {
      toast.success(`Saved comparison "${created.name}".`);
      setActiveSavedId(created.id);
      setActiveSavedName(created.name);
      setSaveDialogOpen(false);
      setPendingSaveDismissed(true);
      setSaveNameDraft(null);
      queryClient.invalidateQueries({ queryKey: ['student-comparisons'] });
      queryClient.invalidateQueries({ queryKey: ['student-comparisons-count'] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to save comparison.',
      );
    },
  });

  const updateSavedMutation = useMutation({
    mutationFn: (params: {
      id: string;
      name?: string;
      entityIds?: string[];
      context?: Record<string, unknown>;
    }) =>
      comparisonService.updateSaved(params.id, {
        name: params.name,
        entityIds: params.entityIds,
        context: params.context,
      }),
    onSuccess: (updated) => {
      toast.success(`Updated "${updated.name}".`);
      if (updated.id === activeSavedId) {
        setActiveSavedName(updated.name);
      }
      setRenameId(null);
      setRenameInput('');
      queryClient.invalidateQueries({ queryKey: ['student-comparisons'] });
      queryClient.invalidateQueries({
        queryKey: ['student-comparison-detail', updated.id],
      });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to update comparison.',
      );
    },
  });

  const deleteSavedMutation = useMutation({
    mutationFn: (id: string) => comparisonService.deleteSaved(id),
    onSuccess: (res) => {
      toast.success('Saved comparison deleted.');
      if (res.id === activeSavedId) {
        setActiveSavedId(null);
        setActiveSavedName(null);
      }
      setConfirmDeleteId(null);
      queryClient.invalidateQueries({ queryKey: ['student-comparisons'] });
      queryClient.invalidateQueries({ queryKey: ['student-comparisons-count'] });
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to delete comparison.',
      );
    },
  });

  const handleModeTabClick = (nextMode: ComparisonMode) => {
    if (nextMode === effectiveMode) return;
    if (items.length > 0) {
      setModeSwitchTarget(nextMode);
      return;
    }
    setWorkspaceMode(nextMode);
    setActiveSavedId(null);
    setActiveSavedName(null);
    setContext({ feePeriod: 'ALL' });
  };

  const confirmClearAndSwitchMode = () => {
    if (!modeSwitchTarget) return;
    clearAll();
    setWorkspaceMode(modeSwitchTarget);
    setModeSwitchTarget(null);
    setActiveSavedId(null);
    setActiveSavedName(null);
    setContext({ feePeriod: 'ALL' });
    router.replace(`/compare?mode=${encodeURIComponent(modeSwitchTarget)}`);
  };

  const handleOpenAddModal = () => {
    if (items.length >= MAX_COMPARE_ITEMS) {
      toast.error(
        `Maximum ${MAX_COMPARE_ITEMS} items can be compared at once.`,
      );
      return;
    }
    setReplacingItem(null);
    setModalOpen(true);
  };

  const handleOpenReplaceModal = (item: CompareSelectionItem) => {
    setReplacingItem(item);
    setModalOpen(true);
  };

  const handleModalSelect = (selected: CompareSelectionItem) => {
    if (replacingItem) {
      const next = items.map((it) =>
        it.id === replacingItem.id ? selected : it,
      );
      replaceSelection(effectiveMode, next);
      toast.success(`Replaced "${replacingItem.label}" with "${selected.label}".`);
    } else {
      addItem(effectiveMode, selected);
    }
  };

  const handleSaveButtonClick = () => {
    if (items.length < 2) {
      toast.error('Select at least 2 items before saving a comparison.');
      return;
    }
    if (!isStudent) {
      const separator = currentCompareShareUrl.includes('?') ? '&' : '?';
      const returnUrl = `${currentCompareShareUrl}${separator}pendingSave=1`;
      router.push(`/login?redirect=${encodeURIComponent(returnUrl)}`);
      return;
    }
    const defaultName =
      activeSavedName ||
      items
        .slice(0, 2)
        .map((i) => i.label)
        .join(' vs ');
    setSaveNameDraft(defaultName);
    setSaveDialogOpen(true);
  };

  const handleLoadSaved = (saved: SavedComparisonSummary) => {
    setActiveSavedId(saved.id);
    setActiveSavedName(saved.name);
    setWorkspaceMode(saved.mode);
    replaceSelection(
      saved.mode,
      saved.items.map((it) => ({
        id: it.entityId,
        label: it.label,
      })),
    );
    const savedCtx = saved.context as ComparisonContextParams & {
      showDifferencesOnly?: boolean;
    };
    setContext({
      academicSessionId: savedCtx?.academicSessionId || undefined,
      programmeId: savedCtx?.programmeId || undefined,
      examinationId: savedCtx?.examinationId || undefined,
      quotaId: savedCtx?.quotaId || undefined,
      reservationCategoryId: savedCtx?.reservationCategoryId || undefined,
      counsellingRoundId: savedCtx?.counsellingRoundId || undefined,
      feePeriod: savedCtx?.feePeriod || 'ALL',
    });
    setShowDifferencesOnly(Boolean(savedCtx?.showDifferencesOnly));
    router.replace(
      `/compare?savedId=${encodeURIComponent(saved.id)}`,
    );
  };

  const populatedSections = useMemo(() => {
    const sections = comparisonQuery.data?.sections ?? [];
    return sections
      .map((sec) => ({
        ...sec,
        rows: sec.rows.filter((r) => r.cells.some(cellHasAddedData)),
      }))
      .filter((sec) => sec.rows.length > 0);
  }, [comparisonQuery.data]);

  const visibleSections = useMemo(() => {
    if (!showDifferencesOnly) return populatedSections;
    return populatedSections
      .map((sec) => ({
        ...sec,
        rows: sec.rows.filter((r) => r.hasDifference),
      }))
      .filter((sec) => sec.rows.length > 0);
  }, [populatedSections, showDifferencesOnly]);

  const hasFeeData = useMemo(
    () =>
      populatedSections.some(
        (sec) =>
          sec.id.toLowerCase().includes('fee') ||
          sec.title.toLowerCase().includes('fee') ||
          sec.rows.some(
            (r) =>
              r.key.toLowerCase().includes('fee') ||
              r.label.toLowerCase().includes('fee'),
          ),
      ),
    [populatedSections],
  );

  const filters = comparisonQuery.data?.availableFilters;
  const hasActiveContextFilters = Boolean(
    context.academicSessionId ||
      context.programmeId ||
      context.examinationId ||
      context.quotaId ||
      context.reservationCategoryId ||
      context.counsellingRoundId ||
      (context.feePeriod && context.feePeriod !== 'ALL') ||
      showDifferencesOnly,
  );

  return (
    <div className="edu-enhanced edu-page-enter w-full bg-[#F7F8FC] min-h-[calc(100vh-4rem)]">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div
        className="rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5"
        style={{
          background:
            'linear-gradient(135deg, #EEEDFF 0%, #EAF2FF 55%, #FFFFFF 100%)',
        }}
      >
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#4338CA]/20 bg-white/90 px-3 py-1 text-xs font-semibold text-[#4338CA] shadow-xs mb-2.5">
            <GitCompare className="h-3.5 w-3.5" />
            Comparison Intelligence
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#14213D]">
            Side-by-Side <span className="text-[#4338CA]">Comparison</span> Workspace
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[#64748B] max-w-3xl leading-relaxed">
            {MODE_DESCRIPTIONS[effectiveMode]}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {items.length >= 2 && (
            <Button
              type="button"
              variant="primary"
              onClick={handleSaveButtonClick}
              className="gap-1.5"
            >
              <Save className="h-4 w-4" />
              {isStudent ? 'Save Comparison' : 'Sign in to Save'}
            </Button>
          )}
          {activeSavedId && isStudent && items.length >= 2 && (
            <Button
              type="button"
              variant="outline"
              disabled={updateSavedMutation.isPending}
              onClick={() =>
                updateSavedMutation.mutate({
                  id: activeSavedId,
                  entityIds,
                  context: { ...context, showDifferencesOnly },
                })
              }
              className="gap-1.5"
            >
              <BookmarkCheck className="h-4 w-4 text-emerald-600" />
              Update Saved
            </Button>
          )}
          {items.length > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                clearAll();
                setActiveSavedId(null);
                setActiveSavedName(null);
                router.replace('/compare');
              }}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear All
            </Button>
          )}
        </div>
      </div>

      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label="Comparison modes"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
      >
        {ALL_MODES.map((m) => {
          const Icon = MODE_ICON[m];
          const active = effectiveMode === m;
          const accentMap: Record<ComparisonMode, { activeBg: string; iconBg: string; iconText: string }> = {
            INSTITUTION: {
              activeBg: 'border-[#4338CA] bg-[#4338CA] text-white shadow-sm',
              iconBg: 'bg-[#EEEDFF]',
              iconText: 'text-[#4338CA]',
            },
            UNIVERSITY: {
              activeBg: 'border-[#0D9488] bg-[#0D9488] text-white shadow-sm',
              iconBg: 'bg-[#E8F7F2]',
              iconText: 'text-[#0D9488]',
            },
            PROGRAMME: {
              activeBg: 'border-[#2563EB] bg-[#2563EB] text-white shadow-sm',
              iconBg: 'bg-[#EAF2FF]',
              iconText: 'text-[#2563EB]',
            },
            PROGRAMME_OFFERING: {
              activeBg: 'border-[#14213D] bg-[#14213D] text-white shadow-sm',
              iconBg: 'bg-[#FFF4DC]',
              iconText: 'text-[#B45309]',
            },
          };
          const style = accentMap[m];
          return (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleModeTabClick(m)}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-all duration-200 cursor-pointer ${
                active
                  ? style.activeBg
                  : 'border-[#E2E8F0] bg-white text-[#14213D] hover:border-[#4338CA]/35 hover:shadow-xs'
              }`}
            >
              <span
                className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                  active ? 'bg-white/20 text-white' : `${style.iconBg} ${style.iconText}`
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs sm:text-sm font-bold">{MODE_LABEL[m]}</p>
                <p
                  className={`text-[11px] ${active ? 'text-white/80' : 'text-[#64748B]'}`}
                >
                  2 to 4 items
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Mode Switch Confirmation */}
      {modeSwitchTarget && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Switching from <strong>{MODE_LABEL[effectiveMode]}</strong> to{' '}
              <strong>{MODE_LABEL[modeSwitchTarget]}</strong> will clear your
              current {items.length} selected item{items.length === 1 ? '' : 's'}.
              Comparisons cannot mix entity types.
            </span>
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setModeSwitchTarget(null)}
            >
              Keep Current
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={confirmClearAndSwitchMode}
            >
              Switch Mode
            </Button>
          </div>
        </div>
      )}

      {/* Save Comparison Dialog */}
      {showSaveDialog && (
        <Card className="p-4 border-indigo-200 bg-indigo-50/40 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Save This {MODE_LABEL[effectiveMode]} Comparison
            </h2>
            <button
              type="button"
              onClick={() => {
                setSaveDialogOpen(false);
                setPendingSaveDismissed(true);
                setSaveNameDraft(null);
              }}
              aria-label="Close save form"
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const resolvedName = (
                saveNameDraft ??
                items
                  .slice(0, 2)
                  .map((i) => i.label)
                  .join(' vs ')
              ).trim();
              if (!resolvedName) {
                toast.error('Please enter a name for this comparison.');
                return;
              }
              createSavedMutation.mutate(resolvedName);
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={
                saveNameDraft ??
                items
                  .slice(0, 2)
                  .map((i) => i.label)
                  .join(' vs ')
              }
              onChange={(e) => setSaveNameDraft(e.target.value)}
              placeholder="e.g., Top Engineering Colleges Comparison"
              aria-label="Comparison name"
              className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-hidden"
            />
            <Button
              type="submit"
              size="sm"
              disabled={createSavedMutation.isPending}
              className="gap-1.5"
            >
              <Save className="h-3.5 w-3.5" />
              {createSavedMutation.isPending ? 'Saving...' : 'Save Set'}
            </Button>
          </form>
        </Card>
      )}

      {/* Selected Slots Bar */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-900">
              Selected {MODE_LABEL[effectiveMode]} ({items.length}/
              {MAX_COMPARE_ITEMS})
            </span>
            {activeSavedName && (
              <Badge variant="info">Saved: {activeSavedName}</Badge>
            )}
          </div>
          <span className="text-xs text-slate-500">
            Minimum 2 required • Maximum 4 allowed
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-indigo-600">
                    Slot {idx + 1}
                  </span>
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {item.label}
                  </p>
                  {item.sublabel && (
                    <p className="truncate text-xs text-slate-500">
                      {item.sublabel}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove ${item.label}`}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                <button
                  type="button"
                  onClick={() => handleOpenReplaceModal(item)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline cursor-pointer"
                >
                  <ArrowLeftRight className="h-3 w-3" />
                  Replace
                </button>
              </div>
            </div>
          ))}

          {items.length < MAX_COMPARE_ITEMS && (
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="flex min-h-[96px] flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-300 bg-white px-4 py-3 text-slate-600 transition-colors hover:border-indigo-400 hover:bg-indigo-50/40 hover:text-indigo-700 cursor-pointer"
            >
              <Plus className="h-5 w-5" />
              <span className="text-xs font-semibold">
                Add {MODE_LABEL[effectiveMode].replace(/s$/, '')}
              </span>
            </button>
          )}
        </div>
      </Card>

      {/* Under Minimum Callout */}
      {items.length < 2 && (
        <Card className="p-8 text-center space-y-4 border-slate-200">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <GitCompare className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-900">
              {items.length === 0
                ? `Start a ${MODE_LABEL[effectiveMode]} Comparison`
                : 'Select 1 More Item to Compare'}
            </h2>
            <p className="mx-auto max-w-xl text-sm text-slate-600">
              Add at least 2 verified records using the selector below or click
              the Compare icon anywhere in Colleges, Universities, Courses, or
              your Shortlist.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button type="button" onClick={handleOpenAddModal} className="gap-1.5">
              <Plus className="h-4 w-4" />
              Browse {MODE_LABEL[effectiveMode]}
            </Button>
            <Link href="/colleges">
              <Button type="button" variant="outline">
                Explore Colleges
              </Button>
            </Link>
            <Link href="/universities">
              <Button type="button" variant="outline">
                Explore Universities
              </Button>
            </Link>
            <Link href="/courses">
              <Button type="button" variant="outline">
                Explore Courses
              </Button>
            </Link>
          </div>
        </Card>
      )}

      {/* Context Filters + Show Differences Bar */}
      {items.length >= 2 && (
        <Card className="p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-indigo-600" />
              <span className="text-sm font-semibold text-slate-900">
                Comparison Context Filters
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={showDifferencesOnly}
                onClick={() => setShowDifferencesOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  showDifferencesOnly
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Show Differences Only
              </button>
              {hasActiveContextFilters && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setContext({ feePeriod: 'ALL' });
                    setShowDifferencesOnly(false);
                  }}
                >
                  Reset Context
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {filters?.academicSessions && filters.academicSessions.length > 0 && (
              <div>
                <label
                  htmlFor="ctx-session"
                  className="block text-[11px] font-medium text-slate-500 mb-1"
                >
                  Academic Session
                </label>
                <select
                  id="ctx-session"
                  value={context.academicSessionId ?? ''}
                  onChange={(e) =>
                    setContext((prev) => ({
                      ...prev,
                      academicSessionId: e.target.value || undefined,
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800"
                >
                  <option value="">All Academic Sessions</option>
                  {filters.academicSessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {effectiveMode === 'INSTITUTION' &&
              filters?.programmes &&
              filters.programmes.length > 0 && (
                <div>
                  <label
                    htmlFor="ctx-programme"
                    className="block text-[11px] font-medium text-slate-500 mb-1"
                  >
                    Programme Focus
                  </label>
                  <select
                    id="ctx-programme"
                    value={context.programmeId ?? ''}
                    onChange={(e) =>
                      setContext((prev) => ({
                        ...prev,
                        programmeId: e.target.value || undefined,
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800"
                  >
                    <option value="">All Offered Programmes</option>
                    {filters.programmes.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

            {filters?.examinations && filters.examinations.length > 0 && (
              <div>
                <label
                  htmlFor="ctx-exam"
                  className="block text-[11px] font-medium text-slate-500 mb-1"
                >
                  Examination
                </label>
                <select
                  id="ctx-exam"
                  value={context.examinationId ?? ''}
                  onChange={(e) =>
                    setContext((prev) => ({
                      ...prev,
                      examinationId: e.target.value || undefined,
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800"
                >
                  <option value="">All Examinations</option>
                  {filters.examinations.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {filters?.quotas && filters.quotas.length > 0 && (
              <div>
                <label
                  htmlFor="ctx-quota"
                  className="block text-[11px] font-medium text-slate-500 mb-1"
                >
                  Quota
                </label>
                <select
                  id="ctx-quota"
                  value={context.quotaId ?? ''}
                  onChange={(e) =>
                    setContext((prev) => ({
                      ...prev,
                      quotaId: e.target.value || undefined,
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800"
                >
                  <option value="">All Quotas</option>
                  {filters.quotas.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {filters?.reservationCategories &&
              filters.reservationCategories.length > 0 && (
                <div>
                  <label
                    htmlFor="ctx-category"
                    className="block text-[11px] font-medium text-slate-500 mb-1"
                  >
                    Category
                  </label>
                  <select
                    id="ctx-category"
                    value={context.reservationCategoryId ?? ''}
                    onChange={(e) =>
                      setContext((prev) => ({
                        ...prev,
                        reservationCategoryId: e.target.value || undefined,
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800"
                  >
                    <option value="">All Categories</option>
                    {filters.reservationCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

            {filters?.counsellingRounds &&
              filters.counsellingRounds.length > 0 && (
                <div>
                  <label
                    htmlFor="ctx-round"
                    className="block text-[11px] font-medium text-slate-500 mb-1"
                  >
                    Counselling Round
                  </label>
                  <select
                    id="ctx-round"
                    value={context.counsellingRoundId ?? ''}
                    onChange={(e) =>
                      setContext((prev) => ({
                        ...prev,
                        counsellingRoundId: e.target.value || undefined,
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800"
                  >
                    <option value="">All Counselling Rounds</option>
                    {filters.counsellingRounds.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

            {(effectiveMode === 'INSTITUTION' ||
              effectiveMode === 'PROGRAMME_OFFERING') &&
              (hasFeeData || (context.feePeriod && context.feePeriod !== 'ALL')) && (
              <div>
                <label
                  htmlFor="ctx-fee-period"
                  className="block text-[11px] font-medium text-slate-500 mb-1"
                >
                  Fee Period
                </label>
                <select
                  id="ctx-fee-period"
                  value={context.feePeriod ?? 'ALL'}
                  onChange={(e) =>
                    setContext((prev) => ({
                      ...prev,
                      feePeriod: e.target.value as ComparisonContextParams['feePeriod'],
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800"
                >
                  <option value="ALL">All Fee Periods</option>
                  <option value="ANNUAL">Annual Tuition Only</option>
                  <option value="TOTAL">Total Programme Fee Only</option>
                </select>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Side-by-Side Matrix */}
      {items.length >= 2 && (
        <>
          {comparisonQuery.isLoading ? (
            <Card className="p-6 space-y-3">
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-48 w-full rounded-lg" />
            </Card>
          ) : comparisonQuery.isError ? (
            <ErrorState
              message="Unable to load comparison matrix."
              onRetry={() => comparisonQuery.refetch()}
            />
          ) : comparisonQuery.data ? (
            <div className="space-y-4">
              {/* Section Jump Bar */}
              {visibleSections.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {visibleSections.map((sec) => (
                    <a
                      key={sec.id}
                      href={`#compare-sec-${sec.id}`}
                      className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                    >
                      {sec.title}
                    </a>
                  ))}
                </div>
              )}

              {visibleSections.length === 0 ? (
                <Card className="p-8 text-center space-y-2">
                  <p className="text-sm font-medium text-slate-900">
                    {showDifferencesOnly && populatedSections.length > 0
                      ? 'No differences found across the selected entities.'
                      : 'No details have been added yet for the selected items.'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {showDifferencesOnly && populatedSections.length > 0
                      ? 'Every populated parameter currently matches across your selected items.'
                      : 'Only fields with added data are shown here for comparison.'}
                  </p>
                  {showDifferencesOnly && populatedSections.length > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setShowDifferencesOnly(false)}
                    >
                      Show All Rows
                    </Button>
                  )}
                </Card>
              ) : (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] border-collapse text-left">
                      <thead className="sticky top-0 z-20 bg-slate-50 border-b border-slate-200">
                        <tr>
                          <th
                            scope="col"
                            className="sticky left-0 z-30 min-w-[175px] sm:min-w-[220px] border-r border-slate-200 bg-slate-100 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-600 align-top"
                          >
                            Comparison Parameter
                          </th>
                          {comparisonQuery.data.entities.map((entity) => (
                            <th
                              key={entity.id}
                              scope="col"
                              className="min-w-[190px] border-r last:border-r-0 border-slate-200 px-4 py-3 align-top"
                            >
                              <div className="space-y-1.5">
                                <div className="flex items-start justify-between gap-2">
                                  <span className="text-sm font-bold text-slate-900 leading-snug">
                                    {entity.shortTitle || entity.title}
                                  </span>
                                  {entity.availability === 'UNAVAILABLE' && (
                                    <Badge variant="warning">Unavailable</Badge>
                                  )}
                                </div>
                                {entity.subtitle && (
                                  <p className="text-xs font-normal text-slate-500">
                                    {entity.subtitle}
                                  </p>
                                )}
                                {entity.badges.length > 0 && (
                                  <div className="flex flex-wrap gap-1">
                                    {entity.badges.map((b) => (
                                      <span
                                        key={b}
                                        className="rounded-md bg-white border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
                                      >
                                        {b}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {entity.detailUrl && (
                                  <Link
                                    href={entity.detailUrl}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline pt-0.5"
                                  >
                                    View Profile
                                    <ExternalLink className="h-3 w-3" />
                                  </Link>
                                )}
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {visibleSections.map((sec) => (
                          <React.Fragment key={sec.id}>
                            <tr
                              id={`compare-sec-${sec.id}`}
                              className="bg-indigo-50/70 border-y border-indigo-100"
                            >
                              <th
                                colSpan={
                                  comparisonQuery.data!.entities.length + 1
                                }
                                scope="colgroup"
                                className="px-4 py-2.5 text-left"
                              >
                                <span className="text-xs font-bold uppercase tracking-wide text-indigo-900">
                                  {sec.title}
                                </span>
                                {sec.description && (
                                  <span className="ml-2 text-xs font-normal text-indigo-700/80">
                                    {sec.description}
                                  </span>
                                )}
                              </th>
                            </tr>
                            {sec.rows.map((row) => (
                              <tr
                                key={row.key}
                                className="border-b border-slate-100 hover:bg-slate-50/60"
                              >
                                <th
                                  scope="row"
                                  className="sticky left-0 z-10 border-r border-slate-200 bg-slate-50/95 px-4 py-3 text-xs font-semibold text-slate-800 align-top"
                                >
                                  <div>{row.label}</div>
                                  {row.hint && (
                                    <div className="mt-0.5 text-[11px] font-normal text-slate-500">
                                      {row.hint}
                                    </div>
                                  )}
                                </th>
                                {row.cells.map((cell, idx) => (
                                  <td
                                    key={`${row.key}-${idx}`}
                                    className="border-r last:border-r-0 border-slate-100 px-4 py-3 text-xs align-top"
                                  >
                                    <div className="space-y-1">
                                      <div
                                        className={
                                          cell.status === 'AVAILABLE'
                                            ? 'font-medium text-slate-900'
                                            : 'text-slate-500'
                                        }
                                      >
                                        {cell.display}
                                      </div>

                                      <div className="flex flex-wrap items-center gap-1">
                                        {getStatusBadge(cell.status)}
                                        {cell.highlight && (
                                          <span
                                            title={cell.highlightReason ?? undefined}
                                            className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700"
                                          >
                                            {HIGHLIGHT_LABELS[cell.highlight]}
                                          </span>
                                        )}
                                      </div>

                                      {cell.note && (
                                        <p className="text-[11px] text-slate-500 leading-snug">
                                          {cell.note}
                                        </p>
                                      )}

                                      {cell.sourceUrl && (
                                        <a
                                          href={cell.sourceUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:underline"
                                        >
                                          Source
                                          <ExternalLink className="h-2.5 w-2.5" />
                                        </a>
                                      )}
                                    </div>
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </React.Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </>
      )}

      {/* Authenticated Student Saved Comparisons Panel */}
      {isStudent && (
        <section id="saved-comparisons">
          <Card className="p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                My Saved Comparisons ({savedListQuery.data?.length ?? 0})
              </h2>
              <p className="text-xs text-slate-500">
                Reopen, rename, update, or remove your saved comparison sets.
                Only accessible inside your private student account.
              </p>
            </div>
          </div>

          {savedListQuery.isLoading ? (
            <Skeleton className="h-24 w-full rounded-xl" />
          ) : savedListQuery.isError ? (
            <ErrorState
              message="Unable to load saved comparisons."
              onRetry={() => savedListQuery.refetch()}
            />
          ) : savedListQuery.data && savedListQuery.data.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {savedListQuery.data.map((saved) => {
                const unavailableCount = saved.items.filter(
                  (i) => i.availability === 'UNAVAILABLE',
                ).length;
                const isRenaming = renameId === saved.id;
                const isConfirmDelete = confirmDeleteId === saved.id;
                const isCurrentlyLoaded = activeSavedId === saved.id;

                return (
                  <div
                    key={saved.id}
                    className={`rounded-xl border p-3.5 space-y-2.5 ${
                      isCurrentlyLoaded
                        ? 'border-indigo-300 bg-indigo-50/40'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {isRenaming ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const trimmed = renameInput.trim();
                              if (!trimmed) {
                                toast.error('Name cannot be empty.');
                                return;
                              }
                              updateSavedMutation.mutate({
                                id: saved.id,
                                name: trimmed,
                              });
                            }}
                            className="flex items-center gap-1.5"
                          >
                            <input
                              type="text"
                              value={renameInput}
                              onChange={(e) => setRenameInput(e.target.value)}
                              aria-label="New comparison name"
                              className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-900"
                            />
                            <Button
                              type="submit"
                              size="sm"
                              disabled={updateSavedMutation.isPending}
                            >
                              <Check className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setRenameId(null)}
                            >
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </form>
                        ) : (
                          <>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-sm font-semibold text-slate-900">
                                {saved.name}
                              </p>
                              <Badge variant="neutral">
                                {MODE_LABEL[saved.mode]}
                              </Badge>
                              {unavailableCount > 0 && (
                                <Badge variant="warning">
                                  {unavailableCount} Unavailable
                                </Badge>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {saved.items.map((it) => it.label).join(' • ')}
                            </p>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <span className="text-[11px] text-slate-400">
                        {saved.itemCount} items
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant={isCurrentlyLoaded ? 'primary' : 'outline'}
                          onClick={() => handleLoadSaved(saved)}
                        >
                          {isCurrentlyLoaded ? 'Loaded' : 'Open'}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setRenameId(saved.id);
                            setRenameInput(saved.name);
                          }}
                          aria-label={`Rename ${saved.name}`}
                          className="gap-1"
                        >
                          <Edit3 className="h-3 w-3" />
                          Rename
                        </Button>
                        {isConfirmDelete ? (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="danger"
                              disabled={deleteSavedMutation.isPending}
                              onClick={() =>
                                deleteSavedMutation.mutate(saved.id)
                              }
                            >
                              Confirm Delete
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </Button>
                          </>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setConfirmDeleteId(saved.id)}
                            aria-label={`Delete ${saved.name}`}
                            className="text-rose-600 hover:bg-rose-50 hover:border-rose-200 gap-1"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
              You have not saved any comparisons yet. Compare 2–4 items above
              and click <strong>Save Comparison</strong> to store them here.
            </div>
          )}
          </Card>
        </section>
      )}

      {/* Mode-Aware Entity Selector Modal */}
      <CompareEntityModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setReplacingItem(null);
        }}
        mode={effectiveMode}
        excludeIds={
          replacingItem
            ? entityIds.filter((id) => id !== replacingItem.id)
            : entityIds
        }
        replacingItem={replacingItem}
        onSelect={handleModalSelect}
      />
      </div>
    </div>
  );
}
