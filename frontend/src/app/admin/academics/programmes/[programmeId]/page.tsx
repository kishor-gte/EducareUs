'use client';

import { useParams } from 'next/navigation';
import { ProgrammeWizard } from '@/components/admin/programme-wizard';

export default function AdminProgrammeDetailsPage() {
  const params = useParams<{ programmeId: string }>();
  return <ProgrammeWizard programmeId={params.programmeId} />;
}
