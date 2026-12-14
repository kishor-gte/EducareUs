'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { adminService } from '@/services/admin.service';

export default function AdminStudentDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [tab, setTab] = useState<'overview' | 'education' | 'exams' | 'prefs'>(
    'overview',
  );

  const detailQuery = useQuery({
    queryKey: ['admin-student-detail', id],
    queryFn: () => adminService.getStudentDetail(id),
    enabled: Boolean(id),
  });

  const eduQuery = useQuery({
    queryKey: ['admin-student-edu', id],
    queryFn: () => adminService.getStudentEducation(id),
    enabled: Boolean(id) && tab === 'education',
  });

  const examsQuery = useQuery({
    queryKey: ['admin-student-exams', id],
    queryFn: () => adminService.getStudentExaminations(id),
    enabled: Boolean(id) && tab === 'exams',
  });

  const prefsQuery = useQuery({
    queryKey: ['admin-student-prefs', id],
    queryFn: () => adminService.getStudentPreferences(id),
    enabled: Boolean(id) && tab === 'prefs',
  });

  if (detailQuery.isLoading) {
    return <Skeleton className="h-56 w-full max-w-4xl" />;
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <ErrorState
        message="Unable to load student details."
        onRetry={() => void detailQuery.refetch()}
      />
    );
  }

  const d = detailQuery.data as {
    userId: string;
    email: string | null;
    mobileNumber: string | null;
    accountStatus: string;
    mobileVerified: boolean;
    emailVerified: boolean;
    registeredAt: string;
    profile?: { fullName?: string; preferredLanguage?: string } | null;
    studentProfile?: {
      completionStatus?: string;
      completionPercentage?: number;
      postalCode?: string | null;
    } | null;
    summaryCounts?: {
      educationRecords: number;
      examinationRecords: number;
      activeSessions: number;
    };
  };

  return (
    <div className="max-w-5xl space-y-4">
      <Link
        href="/admin/students"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-primary)] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Students
      </Link>

      <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--color-text)]">
            {d.profile?.fullName ?? 'Student Account'}
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            {d.mobileNumber ?? '—'} · {d.email ?? 'No email'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={d.accountStatus === 'ACTIVE' ? 'success' : 'warning'}>
            {d.accountStatus}
          </Badge>
          <Badge variant="primary">
            {d.studentProfile?.completionPercentage ?? 0}% Complete
          </Badge>
        </div>
      </Card>

      <div className="flex gap-2 border-b border-[var(--color-border)] pb-2">
        {[
          { key: 'overview', label: 'Overview' },
          { key: 'education', label: 'Academic History' },
          { key: 'exams', label: 'Examinations' },
          { key: 'prefs', label: 'Preferences' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === t.key
                ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <Card className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <p className="text-[var(--color-text-secondary)]">
              Education Records
            </p>
            <p className="text-lg font-semibold text-[var(--color-text)] mt-1">
              {d.summaryCounts?.educationRecords ?? 0}
            </p>
          </div>
          <div>
            <p className="text-[var(--color-text-secondary)]">
              Examination Records
            </p>
            <p className="text-lg font-semibold text-[var(--color-text)] mt-1">
              {d.summaryCounts?.examinationRecords ?? 0}
            </p>
          </div>
          <div>
            <p className="text-[var(--color-text-secondary)]">
              Active Sessions
            </p>
            <p className="text-lg font-semibold text-[var(--color-text)] mt-1">
              {d.summaryCounts?.activeSessions ?? 0}
            </p>
          </div>
        </Card>
      )}

      {tab === 'education' &&
        (eduQuery.isLoading ? (
          <Skeleton className="h-32" />
        ) : (eduQuery.data?.length ?? 0) === 0 ? (
          <EmptyState
            title="No academic records"
            description="Student has not added academic history yet."
          />
        ) : (
          <Card className="p-4">
            <pre className="text-xs text-[var(--color-text-secondary)] overflow-x-auto">
              {JSON.stringify(eduQuery.data, null, 2)}
            </pre>
          </Card>
        ))}

      {tab === 'exams' &&
        (examsQuery.isLoading ? (
          <Skeleton className="h-32" />
        ) : (examsQuery.data?.length ?? 0) === 0 ? (
          <EmptyState
            title="No examination records"
            description="Student has not added examination records yet."
          />
        ) : (
          <Card className="p-4">
            <pre className="text-xs text-[var(--color-text-secondary)] overflow-x-auto">
              {JSON.stringify(examsQuery.data, null, 2)}
            </pre>
          </Card>
        ))}

      {tab === 'prefs' &&
        (prefsQuery.isLoading ? (
          <Skeleton className="h-32" />
        ) : (
          <Card className="p-4">
            <pre className="text-xs text-[var(--color-text-secondary)] overflow-x-auto">
              {JSON.stringify(prefsQuery.data, null, 2)}
            </pre>
          </Card>
        ))}
    </div>
  );
}
