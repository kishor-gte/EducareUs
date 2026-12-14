'use client';

import { Suspense } from 'react';
import { StudentProfileWizard } from '@/components/student/profile-wizard';
import { Skeleton } from '@/components/ui/states';

export default function StudentProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 max-w-6xl">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <StudentProfileWizard />
    </Suspense>
  );
}
