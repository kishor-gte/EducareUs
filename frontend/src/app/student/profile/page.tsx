'use client';

import { Suspense } from 'react';
import { StudentProfileWizard } from '@/components/student/profile-wizard';
import { Skeleton } from '@/components/ui/states';

export default function StudentProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-[1440px] space-y-6">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Skeleton className="h-96 lg:col-span-3 rounded-2xl" />
            <Skeleton className="h-[520px] lg:col-span-9 rounded-2xl" />
          </div>
        </div>
      }
    >
      <StudentProfileWizard />
    </Suspense>
  );
}
