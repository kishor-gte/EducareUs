'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { InstitutionWizard } from '@/components/admin/institution-wizard';

export default function AdminInstitutionDetailPage() {
  const params = useParams<{ institutionId: string }>();
  const searchParams = useSearchParams();
  const institutionId = params?.institutionId ?? '';
  const initialStep = Number(searchParams?.get('step') ?? 1);

  return (
    <InstitutionWizard
      institutionId={institutionId}
      initialStep={Number.isNaN(initialStep) ? 1 : initialStep}
    />
  );
}
