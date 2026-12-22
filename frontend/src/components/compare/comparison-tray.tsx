'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AlertTriangle, GitCompare, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  MAX_COMPARE_ITEMS,
  MODE_LABEL,
  useComparison,
  useIsHydrated,
} from '@/providers/comparison-provider';

export function ComparisonTray() {
  const pathname = usePathname();
  const isHydrated = useIsHydrated();
  const {
    mode,
    items,
    pendingSwitch,
    removeItem,
    confirmModeSwitch,
    cancelModeSwitch,
    clearAll,
  } = useComparison();

  if (!isHydrated) return null;
  if (pathname === '/compare' || pathname === '/login' || pathname === '/register') return null;
  if (items.length === 0 && !pendingSwitch) return null;

  const compareHref =
    mode && items.length >= 2
      ? `/compare?mode=${encodeURIComponent(mode)}&ids=${encodeURIComponent(items.map((i) => i.id).join(','))}`
      : '/compare';

  return (
    <div
      aria-label="Comparison selection tray"
      className="fixed bottom-3 inset-x-3 z-30 mx-auto max-w-4xl rounded-2xl border border-indigo-200 bg-white/95 backdrop-blur-md shadow-xl p-3 sm:p-3.5 space-y-2"
    >
      {pendingSwitch && mode && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
        >
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Cannot mix <strong>{MODE_LABEL[pendingSwitch.targetMode]}</strong>{' '}
              with <strong>{MODE_LABEL[mode]}</strong>. Switch mode to compare{' '}
              <strong>{pendingSwitch.item.label}</strong>?
            </span>
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={cancelModeSwitch}
            >
              Keep Current
            </Button>
            <Button type="button" size="sm" onClick={confirmModeSwitch}>
              Switch Mode
            </Button>
          </div>
        </div>
      )}

      {items.length > 0 && mode && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 shrink-0">
              <GitCompare className="h-3 w-3" />
              {MODE_LABEL[mode]} ({items.length}/{MAX_COMPARE_ITEMS})
            </span>

            <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
              {items.map((item) => (
                <span
                  key={item.id}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-800 shrink-0 max-w-44"
                >
                  <span className="truncate">{item.label}</span>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Remove ${item.label} from tray`}
                    className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={clearAll}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 px-2 py-1 cursor-pointer"
            >
              Clear All
            </button>
            {items.length >= 2 ? (
              <Link href={compareHref}>
                <Button size="sm" className="gap-1.5">
                  <GitCompare className="h-3.5 w-3.5" />
                  Compare Now ({items.length})
                </Button>
              </Link>
            ) : (
              <Button size="sm" disabled title="Select at least 2 items to compare">
                Add 1 more to compare
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
