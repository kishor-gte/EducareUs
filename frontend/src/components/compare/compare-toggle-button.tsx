'use client';

import React from 'react';
import { Check, GitCompare } from 'lucide-react';
import {
  type CompareSelectionItem,
  useComparison,
  useIsHydrated,
} from '@/providers/comparison-provider';
import type { ComparisonMode } from '@/services/comparison.service';

interface CompareToggleButtonProps {
  mode: ComparisonMode;
  item: CompareSelectionItem;
  variant?: 'icon' | 'button' | 'pill';
  stopPropagation?: boolean;
  className?: string;
}

export function CompareToggleButton({
  mode,
  item,
  variant = 'icon',
  stopPropagation = true,
  className = '',
}: CompareToggleButtonProps) {
  const isHydrated = useIsHydrated();
  const { isSelected, toggleItem } = useComparison();
  const selected = isHydrated && isSelected(mode, item.id);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (stopPropagation) {
      e.preventDefault();
      e.stopPropagation();
    }
    toggleItem(mode, item);
  };

  const title = selected
    ? `Remove ${item.label} from comparison`
    : `Add ${item.label} to comparison`;

  if (variant === 'button') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={selected}
        aria-label={title}
        title={title}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
          selected
            ? 'border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700'
            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700'
        } ${className}`}
      >
        {selected ? (
          <Check className="h-3.5 w-3.5" />
        ) : (
          <GitCompare className="h-3.5 w-3.5" />
        )}
        <span>{selected ? 'In Compare' : 'Compare'}</span>
      </button>
    );
  }

  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={selected}
        aria-label={title}
        title={title}
        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
          selected
            ? 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
            : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700'
        } ${className}`}
      >
        {selected ? (
          <Check className="h-3 w-3" />
        ) : (
          <GitCompare className="h-3 w-3" />
        )}
        <span>{selected ? 'Selected' : 'Compare'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={selected}
      aria-label={title}
      title={title}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
        selected
          ? 'border-indigo-300 bg-indigo-50 text-indigo-600 hover:bg-indigo-100'
          : 'border-slate-200 text-slate-500 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600'
      } ${className}`}
    >
      {selected ? (
        <Check className="h-3.5 w-3.5" />
      ) : (
        <GitCompare className="h-3.5 w-3.5" />
      )}
    </button>
  );
}
