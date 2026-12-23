'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  GitCompare,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { adminService } from '@/services/admin.service';

export default function AdminDashboardPage() {
  const statsQuery = useQuery({
    queryKey: ['admin-dashboard-stats'],
    queryFn: () => adminService.getDashboardStatistics(),
  });

  if (statsQuery.isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    );
  }

  if (statsQuery.isError || !statsQuery.data) {
    return (
      <ErrorState
        message="Unable to load administrator statistics."
        onRetry={() => void statsQuery.refetch()}
      />
    );
  }

  const s = statsQuery.data;

  const widgets = [
    { label: 'Total Students', value: s.totalStudents, icon: Users },
    { label: 'Active Students', value: s.activeStudents, icon: UserCheck },
    {
      label: 'Pending Verification',
      value: s.pendingVerificationStudents,
      icon: Clock,
    },
    {
      label: 'Mobile Verified',
      value: s.verifiedStudents,
      icon: CheckCircle2,
    },
    {
      label: 'Suspended Students',
      value: s.suspendedStudents,
      icon: ShieldAlert,
    },
    {
      label: 'Completed Profiles',
      value: s.completedStudentProfiles,
      icon: CheckCircle2,
    },
    {
      label: 'Incomplete Profiles',
      value: s.incompleteStudentProfiles,
      icon: Clock,
    },
    {
      label: 'Registered (Last 7 Days)',
      value: s.recentlyRegisteredStudentsLast7Days,
      icon: Users,
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl">
      <Card className="p-5 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/40 border-indigo-100 space-y-3">
        <div>
          <h2 className="text-[15px] font-bold text-[var(--color-text)]">
            Recommended Setup Order
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Follow these steps when adding new education data so every page links cleanly across Public, Compare, Student, and Counselor views.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {[
            {
              step: '1',
              title: 'Courses & Streams',
              desc: 'Add programmes & levels',
              href: '/admin/academics',
            },
            {
              step: '2',
              title: 'Examinations',
              desc: 'Add entrance exams',
              href: '/admin/examinations',
            },
            {
              step: '3',
              title: 'Colleges & Universities',
              desc: 'Add profiles & placements',
              href: '/admin/institutions',
            },
            {
              step: '4',
              title: 'Fees, Seats & Cutoffs',
              desc: 'Add session-wise cutoffs',
              href: '/admin/admissions',
            },
            {
              step: '5',
              title: 'Publish & Verify',
              desc: 'Mark PUBLISHED + VERIFIED',
              href: '/admin/institutions',
            },
          ].map((item) => (
            <Link
              key={item.step}
              href={item.href}
              className="group flex flex-col gap-1 rounded-xl border border-slate-200/90 bg-white p-3 hover:border-indigo-300 hover:shadow-xs transition-all"
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                {item.step}
              </span>
              <p className="text-xs font-semibold text-slate-900 group-hover:text-indigo-700">
                {item.title}
              </p>
              <p className="text-[11px] text-slate-500">{item.desc}</p>
            </Link>
          ))}
        </div>
      </Card>

      <div className="edu-stagger grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {widgets.map((w) => {
          const Icon = w.icon;
          return (
            <Card key={w.label} interactive className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  {w.label}
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-[var(--color-primary)] border border-indigo-100">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--color-text)] edu-tabular">
                {w.value}
              </p>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 space-y-4">
          <h2 className="text-[15px] font-bold text-[var(--color-text)]">
            Profile Completion Breakdown
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            {[
              {
                label: 'Incomplete',
                val: s.profileCompletionBreakdown.incomplete,
              },
              { label: 'Basic', val: s.profileCompletionBreakdown.basic },
              {
                label: 'Intermediate',
                val: s.profileCompletionBreakdown.intermediate,
              },
              { label: 'Complete', val: s.profileCompletionBreakdown.complete },
            ].map((b) => (
              <div
                key={b.label}
                className="p-3.5 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] hover:border-indigo-200 transition-colors"
              >
                <p className="text-xl font-extrabold text-[var(--color-text)] edu-tabular">
                  {b.val}
                </p>
                <p className="mt-0.5 text-xs font-medium text-[var(--color-text-secondary)]">
                  {b.label}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-4 bg-gradient-to-br from-white via-white to-indigo-50/40">
          <h2 className="text-[15px] font-bold text-[var(--color-text)]">
            Administrative Quick Actions
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Pending Account Deletion Requests:{' '}
            <span className="font-bold text-[var(--color-text)] edu-tabular">
              {s.pendingAccountDeletionRequests}
            </span>
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              href="/admin/students"
              className="edu-btn px-3.5 py-2 text-xs font-semibold rounded-xl bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] shadow-xs"
            >
              Manage Students
            </Link>
            <Link
              href="/admin/roles"
              className="edu-btn px-3.5 py-2 text-xs font-semibold rounded-xl border border-[var(--color-border-strong)] bg-white text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)]"
            >
              View Roles &amp; Permissions
            </Link>
            <Link
              href="/admin/audit-logs"
              className="edu-btn px-3.5 py-2 text-xs font-semibold rounded-xl border border-[var(--color-border-strong)] bg-white text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)]"
            >
              Inspect Audit Logs
            </Link>
          </div>
        </Card>
      </div>

      {s.shortlistAnalytics && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-[var(--color-text)] flex items-center gap-2">
                <Bookmark className="h-4 w-4 text-[var(--color-primary)]" />
                Student Shortlist Engagement (Aggregate)
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Privacy-preserving platform counts only (entities below threshold{' '}
                {s.shortlistAnalytics.minThresholdApplied} saves and private student
                notes are excluded).
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span>
                Active Saved Items:{' '}
                <strong className="text-[var(--color-text)]">
                  {s.shortlistAnalytics.totalSavedItems}
                </strong>
              </span>
              <span>
                Students Using Shortlist:{' '}
                <strong className="text-[var(--color-text)]">
                  {s.shortlistAnalytics.totalStudentsUsingShortlist}
                </strong>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-center">
            {[
              { label: 'Colleges', key: 'INSTITUTION' },
              { label: 'Universities', key: 'UNIVERSITY' },
              { label: 'Courses', key: 'PROGRAMME' },
              { label: 'Offerings', key: 'PROGRAMME_OFFERING' },
              { label: 'Exams', key: 'EXAMINATION' },
              { label: 'Admissions', key: 'ADMISSION_CYCLE' },
              { label: 'Cutoffs', key: 'HISTORICAL_CUTOFF' },
            ].map((item) => (
              <div
                key={item.key}
                className="p-2.5 rounded-md bg-[var(--color-bg)] border border-[var(--color-border)]"
              >
                <p className="text-base font-bold text-[var(--color-text)]">
                  {s.shortlistAnalytics?.countsByEntityType[item.key] ?? 0}
                </p>
                <p className="text-[11px] text-[var(--color-text-secondary)]">
                  {item.label}
                </p>
              </div>
            ))}
          </div>

          {(s.shortlistAnalytics.topInstitutions.length > 0 ||
            s.shortlistAnalytics.topProgrammes.length > 0 ||
            s.shortlistAnalytics.topExaminations.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1 text-xs">
              <div>
                <p className="font-semibold text-[var(--color-text)] mb-1">
                  Top Saved Colleges
                </p>
                {s.shortlistAnalytics.topInstitutions.length === 0 ? (
                  <p className="text-[var(--color-text-secondary)]">
                    Below privacy threshold
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {s.shortlistAnalytics.topInstitutions.map((t) => (
                      <li key={t.name} className="flex justify-between gap-2">
                        <span className="truncate">{t.name}</span>
                        <span className="font-semibold">{t.saveCount}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="font-semibold text-[var(--color-text)] mb-1">
                  Top Saved Courses
                </p>
                {s.shortlistAnalytics.topProgrammes.length === 0 ? (
                  <p className="text-[var(--color-text-secondary)]">
                    Below privacy threshold
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {s.shortlistAnalytics.topProgrammes.map((t) => (
                      <li key={t.name} className="flex justify-between gap-2">
                        <span className="truncate">{t.name}</span>
                        <span className="font-semibold">{t.saveCount}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="font-semibold text-[var(--color-text)] mb-1">
                  Top Saved Examinations
                </p>
                {s.shortlistAnalytics.topExaminations.length === 0 ? (
                  <p className="text-[var(--color-text-secondary)]">
                    Below privacy threshold
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {s.shortlistAnalytics.topExaminations.map((t) => (
                      <li key={t.name} className="flex justify-between gap-2">
                        <span className="truncate">{t.name}</span>
                        <span className="font-semibold">{t.saveCount}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </Card>
      )}
      {s.comparisonAnalytics && (
        <Card className="p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-[var(--color-text)] flex items-center gap-2">
                <GitCompare className="h-4 w-4 text-[var(--color-primary)]" />
                Student Comparison Engagement (Aggregate)
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Aggregate platform comparison usage across saved sets and
                comparison modes (student identities and notes are never exposed).
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span>
                Saved Comparisons:{' '}
                <strong className="text-[var(--color-text)]">
                  {s.comparisonAnalytics.totalSavedComparisons}
                </strong>
              </span>
              <span>
                Students Using Comparisons:{' '}
                <strong className="text-[var(--color-text)]">
                  {s.comparisonAnalytics.totalStudentsUsingComparisons}
                </strong>
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {[
              { key: 'INSTITUTION', label: 'Colleges' },
              { key: 'UNIVERSITY', label: 'Universities' },
              { key: 'PROGRAMME', label: 'Courses' },
              { key: 'PROGRAMME_OFFERING', label: 'Offerings' },
            ].map((modeEntry) => (
              <div
                key={modeEntry.key}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 flex items-center justify-between"
              >
                <span className="text-[var(--color-text-secondary)]">
                  {modeEntry.label}
                </span>
                <span className="font-semibold text-[var(--color-text)]">
                  {s.comparisonAnalytics?.countsByMode?.[modeEntry.key] ?? 0}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
