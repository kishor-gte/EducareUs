import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CutoffsExplorer } from '@/components/public/cutoffs-explorer';

export const metadata: Metadata = {
  title: 'Historical Cutoffs Explorer',
  description:
    'Explore historical entrance examination opening and closing ranks, scores, and trends across Indian institutions.',
};

export default function CutoffsPage() {
  return (
    <Suspense fallback={null}>
      <CutoffsExplorer />
    </Suspense>
  );
}
