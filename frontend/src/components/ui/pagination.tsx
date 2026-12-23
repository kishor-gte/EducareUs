'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './button';

export function paginateItems<T>(
  items: T[],
  page: number,
  pageSize: number,
): {
  items: T[];
  page: number;
  totalPages: number;
  totalItems: number;
} {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page: safePage,
    totalPages,
    totalItems,
  };
}

export function PaginationBar({
  page,
  totalPages,
  totalItems,
  onPageChange,
  className = '',
  scrollToTop = true,
}: {
  page: number;
  totalPages: number;
  totalItems?: number;
  onPageChange: (nextPage: number) => void;
  className?: string;
  scrollToTop?: boolean;
}) {
  if (totalPages <= 1) return null;

  const handleChange = (nextPage: number) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    if (clamped === page) return;
    onPageChange(clamped);
    if (scrollToTop && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-xs ${className}`}
    >
      <p className="text-xs text-[#64748B]">
        Page <strong className="font-semibold text-[#14213D]">{page}</strong> of{' '}
        <strong className="font-semibold text-[#14213D]">{totalPages}</strong>
        {typeof totalItems === 'number' ? ` (${totalItems} total)` : ''}
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => handleChange(page - 1)}
          className="h-8 gap-1 px-2.5 text-xs border-[#E2E8F0]"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </Button>
        {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => handleChange(p)}
            aria-label={`Go to page ${p}`}
            aria-current={p === page ? 'page' : undefined}
            className={`h-8 min-w-8 rounded-lg px-2 text-xs font-semibold transition-colors cursor-pointer ${
              p === page
                ? 'bg-[#4338CA] text-white shadow-xs'
                : 'border border-[#E2E8F0] bg-white text-[#14213D] hover:bg-[#EEEDFF] hover:text-[#4338CA]'
            }`}
          >
            {p}
          </button>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => handleChange(page + 1)}
          className="h-8 gap-1 px-2.5 text-xs border-[#E2E8F0]"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
