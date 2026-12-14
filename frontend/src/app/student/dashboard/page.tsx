'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  FileCheck2,
  GraduationCap,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { useAuth } from '@/providers/auth-provider';
import { studentService } from '@/services/student.service';

export default function StudentDashboardPage() {
  const { user } = useAuth();

  const completionQuery = useQuery({
    queryKey: ['student-completion'],
    queryFn: () => studentService.getProfileCompletion(),
  });

  const educationQuery = useQuery({
    queryKey: ['student-education'],
    queryFn: () => studentService.listEducation(),
  });

  const examsQuery = useQuery({
    queryKey: ['student-examinations'],
    queryFn: () => studentService.listExaminations(),
  });

  const prefsQuery = useQuery({
    queryKey: ['student-preferences'],
    queryFn: () => studentService.getPreferences(),
  });

  if (completionQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      </div>
    );
  }

  if (completionQuery.isError) {
    return (
      <ErrorState
        message="Unable to load your student dashboard."
        onRetry={() => void completionQuery.refetch()}
      />
    );
  }

  const completion = completionQuery.data;
  const educationCount = educationQuery.data?.length ?? 0;
  const examCount = examsQuery.data?.length ?? 0;
  const prefs = prefsQuery.data;

  return (
    <div className="space-y-5 max-w-6xl">
      {/* Welcome Banner */}
      <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-[var(--color-text)]">
              Welcome back, {user?.profile?.fullName ?? 'Student'}
            </h2>
            <Badge variant={user?.mobileVerified ? 'success' : 'warning'}>
              {user?.mobileVerified
                ? 'Verified Account'
                : 'Verification Pending'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            {completion?.recommendedNextAction ??
              'Keep your academic history and preferences updated for accurate guidance.'}
          </p>
        </div>
        <Link
          href="/student/profile"
          className="inline-flex items-center gap-1.5 h-9 px-4 text-sm font-medium rounded-md bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] shrink-0"
        >
          {completion?.completionPercentage === 100
            ? 'View / Edit Profile'
            : 'Complete Profile'}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Card>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[var(--color-text-secondary)]">
              Profile Completion
            </p>
            <User className="h-4 w-4 text-[var(--color-primary)]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--color-text)]">
            {completion?.completionPercentage ?? 0}%
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
            <div
              className="h-full bg-[var(--color-primary)] rounded-full transition-all"
              style={{ width: `${completion?.completionPercentage ?? 0}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-[var(--color-text-secondary)]">
            Status: {completion?.completionStatus ?? 'INCOMPLETE'}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[var(--color-text-secondary)]">
              Academic Records
            </p>
            <GraduationCap className="h-4 w-4 text-[var(--color-secondary)]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--color-text)]">
            {educationCount}
          </p>
          <Link
            href="/student/education"
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:underline"
          >
            Manage academic history →
          </Link>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[var(--color-text-secondary)]">
              Examination Records
            </p>
            <FileCheck2 className="h-4 w-4 text-[var(--color-primary)]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--color-text)]">
            {examCount}
          </p>
          <Link
            href="/student/examinations"
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:underline"
          >
            Manage exam records →
          </Link>
        </Card>
      </div>

      {/* Profile Sections & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <h3 className="text-[15px] font-semibold text-[var(--color-text)]">
            Profile Checklist
          </h3>
          <div className="space-y-2">
            {(completion?.completedSections ?? []).map((sec) => (
              <Link
                key={sec}
                href={`/student/profile?section=${sec}`}
                className="flex items-center gap-2 text-xs text-[var(--color-success)] hover:underline"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="capitalize">{sec.replace(/_/g, ' ')}</span>
              </Link>
            ))}
            {(completion?.pendingSections ?? []).map((sec) => (
              <Link
                key={sec}
                href={`/student/profile?section=${sec}`}
                className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:underline"
              >
                <Circle className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" />
                <span className="capitalize">{sec.replace(/_/g, ' ')}</span>
              </Link>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <h3 className="text-[15px] font-semibold text-[var(--color-text)]">
            Quick Actions &amp; Preferences
          </h3>
          <div className="text-xs text-[var(--color-text-secondary)] space-y-1">
            <p>
              Scholarship Interest:{' '}
              <span className="font-medium text-[var(--color-text)]">
                {prefs?.scholarshipInterest ? 'Yes' : 'Not set'}
              </span>
            </p>
            <p>
              Hostel Required:{' '}
              <span className="font-medium text-[var(--color-text)]">
                {prefs?.hostelRequired ? 'Yes' : 'No'}
              </span>
            </p>
            {prefs?.minAnnualBudget != null &&
              prefs?.maxAnnualBudget != null && (
                <p>
                  Annual Budget Range:{' '}
                  <span className="font-medium text-[var(--color-text)]">
                    ₹{Number(prefs.minAnnualBudget).toLocaleString('en-IN')} – ₹
                    {Number(prefs.maxAnnualBudget).toLocaleString('en-IN')}
                  </span>
                </p>
              )}
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <Link
              href="/student/profile?step=4"
              className="px-3 py-2 text-xs font-medium rounded-md border border-[var(--color-border)] hover:border-[var(--color-primary)] text-[var(--color-text)]"
            >
              + Add Academic Record
            </Link>
            <Link
              href="/student/profile?step=5"
              className="px-3 py-2 text-xs font-medium rounded-md border border-[var(--color-border)] hover:border-[var(--color-primary)] text-[var(--color-text)]"
            >
              + Add Exam Record
            </Link>
            <Link
              href="/student/profile?step=6"
              className="px-3 py-2 text-xs font-medium rounded-md border border-[var(--color-border)] hover:border-[var(--color-primary)] text-[var(--color-text)] inline-flex items-center gap-1"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Update Preferences
            </Link>
            <Link
              href="/pathways"
              className="px-3 py-2 text-xs font-medium rounded-md border border-[var(--color-border)] hover:border-[var(--color-primary)] text-[var(--color-text)]"
            >
              Explore Education
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
