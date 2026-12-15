import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AdmissionsDirectory } from '@/components/public/admissions-directory';

export const metadata: Metadata = {
  title: 'Admissions & Counselling',
  description:
    'Explore active Indian admission cycles, counselling rounds, seat matrices, and official portals.',
};

export default function AdmissionsPage() {
  return (
    <Suspense fallback={null}>
      <AdmissionsDirectory />
    </Suspense>
  );
}
