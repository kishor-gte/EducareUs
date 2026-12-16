'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { toast } from 'sonner';
import type { ComparisonMode } from '@/services/comparison.service';

export interface CompareSelectionItem {
  id: string;
  label: string;
  sublabel?: string | null;
}

const STORAGE_KEY = 'educareus_compare_selection_v1';
export const MAX_COMPARE_ITEMS = 4;

export const MODE_LABEL: Record<ComparisonMode, string> = {
  INSTITUTION: 'Colleges & Institutions',
  UNIVERSITY: 'Universities',
  PROGRAMME: 'Courses & Programmes',
  PROGRAMME_OFFERING: 'Programme Offerings',
};

interface ComparisonStoreState {
  mode: ComparisonMode | null;
  items: CompareSelectionItem[];
}

const EMPTY_SNAPSHOT: ComparisonStoreState = {
  mode: null,
  items: [],
};

let cachedRaw: string | null = null;
let cachedSnapshot: ComparisonStoreState = EMPTY_SNAPSHOT;
const storeListeners = new Set<() => void>();

function getServerSnapshot(): ComparisonStoreState {
  return EMPTY_SNAPSHOT;
}

function getClientSnapshot(): ComparisonStoreState {
  if (typeof window === 'undefined') return EMPTY_SNAPSHOT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedSnapshot;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = EMPTY_SNAPSHOT;
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw) as {
      mode?: ComparisonMode | null;
      items?: CompareSelectionItem[];
    };
    if (
      parsed.mode &&
      Array.isArray(parsed.items) &&
      parsed.items.length > 0
    ) {
      cachedSnapshot = {
        mode: parsed.mode,
        items: parsed.items.slice(0, MAX_COMPARE_ITEMS),
      };
      return cachedSnapshot;
    }
    cachedSnapshot = EMPTY_SNAPSHOT;
    return cachedSnapshot;
  } catch {
    cachedSnapshot = EMPTY_SNAPSHOT;
    return cachedSnapshot;
  }
}

function writeStoreState(
  nextMode: ComparisonMode | null,
  nextItems: CompareSelectionItem[],
) {
  if (typeof window === 'undefined') return;
  try {
    if (!nextMode || nextItems.length === 0) {
      window.localStorage.removeItem(STORAGE_KEY);
      cachedRaw = null;
      cachedSnapshot = EMPTY_SNAPSHOT;
    } else {
      const normalized = nextItems.slice(0, MAX_COMPARE_ITEMS);
      const raw = JSON.stringify({ mode: nextMode, items: normalized });
      window.localStorage.setItem(STORAGE_KEY, raw);
      cachedRaw = raw;
      cachedSnapshot = { mode: nextMode, items: normalized };
    }
  } catch {
    // Ignore storage write errors
  }
  storeListeners.forEach((listener) => listener());
}

function subscribeStore(listener: () => void): () => void {
  storeListeners.add(listener);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === STORAGE_KEY) {
      listener();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', handleStorage);
  }
  return () => {
    storeListeners.delete(listener);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', handleStorage);
    }
  };
}

function subscribeHydration(): () => void {
  return () => {};
}

interface PendingModeSwitch {
  targetMode: ComparisonMode;
  item: CompareSelectionItem;
}

interface ComparisonContextValue {
  hydrated: boolean;
  mode: ComparisonMode | null;
  items: CompareSelectionItem[];
  pendingSwitch: PendingModeSwitch | null;
  isSelected: (mode: ComparisonMode, id: string) => boolean;
  toggleItem: (mode: ComparisonMode, item: CompareSelectionItem) => void;
  addItem: (mode: ComparisonMode, item: CompareSelectionItem) => boolean;
  removeItem: (id: string) => void;
  replaceSelection: (mode: ComparisonMode, items: CompareSelectionItem[]) => void;
  confirmModeSwitch: () => void;
  cancelModeSwitch: () => void;
  clearAll: () => void;
}

const ComparisonContext = createContext<ComparisonContextValue | undefined>(
  undefined,
);

export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  );
}

export function ComparisonProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  );
  const store = useSyncExternalStore(
    subscribeStore,
    getClientSnapshot,
    getServerSnapshot,
  );
  const [pendingSwitch, setPendingSwitch] = useState<PendingModeSwitch | null>(
    null,
  );

  const { mode, items } = store;

  const isSelected = useCallback(
    (targetMode: ComparisonMode, id: string) =>
      mode === targetMode && items.some((i) => i.id === id),
    [mode, items],
  );

  const removeItem = useCallback((id: string) => {
    const current = getClientSnapshot();
    const next = current.items.filter((i) => i.id !== id);
    writeStoreState(next.length > 0 ? current.mode : null, next);
  }, []);

  const addItem = useCallback(
    (targetMode: ComparisonMode, item: CompareSelectionItem): boolean => {
      const current = getClientSnapshot();
      if (current.mode && current.mode !== targetMode && current.items.length > 0) {
        setPendingSwitch({ targetMode, item });
        toast.warning(
          `Cannot mix ${MODE_LABEL[targetMode]} with ${MODE_LABEL[current.mode]}. Confirm switching modes in the tray.`,
        );
        return false;
      }
      if (current.items.some((i) => i.id === item.id)) {
        toast.info(`${item.label} is already selected for comparison.`);
        return false;
      }
      if (current.items.length >= MAX_COMPARE_ITEMS) {
        toast.error(
          `Maximum ${MAX_COMPARE_ITEMS} items can be compared at once. Remove an item first.`,
        );
        return false;
      }
      const nextItems = [...current.items, item];
      writeStoreState(targetMode, nextItems);
      toast.success(
        `Added ${item.label} to comparison (${nextItems.length}/${MAX_COMPARE_ITEMS}).`,
      );
      return true;
    },
    [],
  );

  const toggleItem = useCallback(
    (targetMode: ComparisonMode, item: CompareSelectionItem) => {
      const current = getClientSnapshot();
      if (
        current.mode === targetMode &&
        current.items.some((i) => i.id === item.id)
      ) {
        const next = current.items.filter((i) => i.id !== item.id);
        writeStoreState(next.length > 0 ? current.mode : null, next);
        toast.success(`Removed ${item.label} from comparison.`);
        return;
      }
      addItem(targetMode, item);
    },
    [addItem],
  );

  const replaceSelection = useCallback(
    (targetMode: ComparisonMode, nextItems: CompareSelectionItem[]) => {
      const deduped: CompareSelectionItem[] = [];
      const seen = new Set<string>();
      for (const it of nextItems) {
        if (!seen.has(it.id)) {
          seen.add(it.id);
          deduped.push(it);
        }
      }
      const sliced = deduped.slice(0, MAX_COMPARE_ITEMS);
      writeStoreState(sliced.length > 0 ? targetMode : null, sliced);
      setPendingSwitch(null);
    },
    [],
  );

  const confirmModeSwitch = useCallback(() => {
    if (!pendingSwitch) return;
    writeStoreState(pendingSwitch.targetMode, [pendingSwitch.item]);
    toast.success(
      `Switched to ${MODE_LABEL[pendingSwitch.targetMode]} comparison with ${pendingSwitch.item.label}.`,
    );
    setPendingSwitch(null);
  }, [pendingSwitch]);

  const cancelModeSwitch = useCallback(() => {
    setPendingSwitch(null);
  }, []);

  const clearAll = useCallback(() => {
    writeStoreState(null, []);
    setPendingSwitch(null);
  }, []);

  const value = useMemo<ComparisonContextValue>(
    () => ({
      hydrated,
      mode,
      items,
      pendingSwitch,
      isSelected,
      toggleItem,
      addItem,
      removeItem,
      replaceSelection,
      confirmModeSwitch,
      cancelModeSwitch,
      clearAll,
    }),
    [
      hydrated,
      mode,
      items,
      pendingSwitch,
      isSelected,
      toggleItem,
      addItem,
      removeItem,
      replaceSelection,
      confirmModeSwitch,
      cancelModeSwitch,
      clearAll,
    ],
  );

  return (
    <ComparisonContext.Provider value={value}>
      {children}
    </ComparisonContext.Provider>
  );
}

export function useComparison(): ComparisonContextValue {
  const ctx = useContext(ComparisonContext);
  if (!ctx) {
    throw new Error('useComparison must be used within ComparisonProvider');
  }
  return ctx;
}
