'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { UniversityWizard } from '@/components/admin/university-wizard';

export default function AdminUniversityDetailPage() {
  const params = useParams<{ universityId: string }>();
  const searchParams = useSearchParams();
  const universityId = params?.universityId ?? '';
  const initialStep = Number(searchParams?.get('step') ?? 1);

  return (
    <UniversityWizard
      universityId={universityId}
      initialStep={Number.isNaN(initialStep) ? 1 : initialStep}
    />
  );
}
