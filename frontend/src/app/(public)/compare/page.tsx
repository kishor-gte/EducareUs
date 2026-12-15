import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { CompareWorkspace } from '@/components/compare/compare-workspace';
import { Skeleton } from '@/components/ui/states';

export const metadata: Metadata = {
  title: 'Compare Colleges, Universities & Programmes | EducareUs',
  description:
    'Compare Indian colleges, universities, academic programmes, and institution programme offerings side by side on verified fees, cutoffs, rankings, seats, and placements.',
};

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-4">
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      }
    >
      <CompareWorkspace />
    </Suspense>
  );
}
