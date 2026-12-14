'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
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
    <div className="space-y-5 max-w-7xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {widgets.map((w) => {
          const Icon = w.icon;
          return (
            <Card key={w.label} className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                  {w.label}
                </p>
                <Icon className="h-4 w-4 text-[var(--color-primary)]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[var(--color-text)]">
                {w.value}
              </p>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <h2 className="text-[15px] font-semibold text-[var(--color-text)]">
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
                className="p-3 rounded-md bg-[var(--color-bg)] border border-[var(--color-border)]"
              >
                <p className="text-lg font-bold text-[var(--color-text)]">
                  {b.val}
                </p>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {b.label}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-[15px] font-semibold text-[var(--color-text)]">
            Administrative Quick Actions
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Pending Account Deletion Requests:{' '}
            <span className="font-semibold text-[var(--color-text)]">
              {s.pendingAccountDeletionRequests}
            </span>
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              href="/admin/students"
              className="px-3 py-2 text-xs font-medium rounded-md bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)]"
            >
              Manage Students
            </Link>
            <Link
              href="/admin/roles"
              className="px-3 py-2 text-xs font-medium rounded-md border border-[var(--color-border-strong)] bg-white text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)]"
            >
              View Roles &amp; Permissions
            </Link>
            <Link
              href="/admin/audit-logs"
              className="px-3 py-2 text-xs font-medium rounded-md border border-[var(--color-border-strong)] bg-white text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)]"
            >
              Inspect Audit Logs
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
