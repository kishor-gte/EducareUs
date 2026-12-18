'use client';

import React, { useCallback, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/modal';

export function useRowSelection(visibleIds: string[]) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const selectedSet = new Set(selectedIds);
  const validSelected = selectedIds.filter((id) => visibleIds.includes(id));
  const allSelected =
    visibleIds.length > 0 && validSelected.length === visibleIds.length;

  const toggleOne = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }, []);

  const toggleAll = useCallback(() => {
    setSelectedIds((prev) => {
      const prevValid = prev.filter((id) => visibleIds.includes(id));
      if (visibleIds.length > 0 && prevValid.length === visibleIds.length) {
        return [];
      }
      return [...visibleIds];
    });
  }, [visibleIds]);

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
  }, []);

  return {
    selectedIds: validSelected,
    selectedSet,
    allSelected,
    toggleOne,
    toggleAll,
    clearSelection,
  };
}

interface BulkDeleteToolbarProps {
  selectedCount: number;
  totalCount: number;
  entityLabel: string;
  onDeleteSelected: () => Promise<void> | void;
  onDeleteAll: () => Promise<void> | void;
  onClearSelection: () => void;
  loading?: boolean;
}

export function BulkDeleteToolbar({
  selectedCount,
  totalCount,
  entityLabel,
  onDeleteSelected,
  onDeleteAll,
  onClearSelection,
  loading = false,
}: BulkDeleteToolbarProps) {
  const [confirmMode, setConfirmMode] = useState<'selected' | 'all' | null>(
    null,
  );

  if (totalCount === 0) return null;

  const handleConfirm = async () => {
    if (confirmMode === 'selected') {
      await onDeleteSelected();
    } else if (confirmMode === 'all') {
      await onDeleteAll();
    }
    setConfirmMode(null);
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-xs">
        <div className="flex items-center gap-2 text-slate-600">
          <span className="font-medium text-slate-800">
            {selectedCount > 0
              ? `${selectedCount} ${entityLabel} selected`
              : `${totalCount} ${entityLabel} on this page`}
          </span>
          {selectedCount > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              className="text-indigo-600 hover:underline cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {selectedCount > 0 && (
            <Button
              type="button"
              size="sm"
              variant="danger"
              disabled={loading}
              onClick={() => setConfirmMode('selected')}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Selected ({selectedCount})
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
            onClick={() => setConfirmMode('all')}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete All ({totalCount})
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmMode !== null}
        onClose={() => setConfirmMode(null)}
        onConfirm={() => void handleConfirm()}
        title={
          confirmMode === 'all'
            ? `Delete all ${totalCount} ${entityLabel}?`
            : `Delete ${selectedCount} selected ${entityLabel}?`
        }
        description="This action permanently deletes the selected records and cannot be undone."
        confirmLabel={confirmMode === 'all' ? 'Delete All' : 'Delete Selected'}
        danger
        loading={loading}
      />
    </>
  );
}

export function RowDeleteButton({
  itemName,
  onConfirm,
  loading = false,
}: {
  itemName: string;
  onConfirm: () => Promise<void> | void;
  loading?: boolean;
}) {
  const [open, setOpen] = useState(false);

  const handleConfirm = async () => {
    await onConfirm();
    setOpen(false);
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={loading}
        aria-label={`Delete ${itemName}`}
        title={`Delete ${itemName}`}
        className="text-red-600 hover:bg-red-50 hover:text-red-700"
        onClick={() => setOpen(true)}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={() => void handleConfirm()}
        title={`Delete ${itemName}?`}
        description="This action permanently deletes this record and cannot be undone."
        confirmLabel="Delete"
        danger
        loading={loading}
      />
    </>
  );
}
