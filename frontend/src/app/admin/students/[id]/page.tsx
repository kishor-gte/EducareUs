'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Edit2, ShieldAlert, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { StudentEducationTab } from '@/components/admin/student-education-tab';
import { StudentExamsTab } from '@/components/admin/student-exams-tab';
import { StudentOverviewTab } from '@/components/admin/student-overview-tab';
import { StudentPreferencesTab } from '@/components/admin/student-preferences-tab';
import { StudentSecurityTab } from '@/components/admin/student-security-tab';
import type {
  AdminStudentDetail,
  StudentEducationRecord,
  StudentExaminationRecord,
  StudentLookups,
  StudentPreferencesData,
} from '@/components/admin/student-types';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import { adminService } from '@/services/admin.service';

export default function AdminStudentDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const id = params.id;

  const [tab, setTab] = useState<
    'overview' | 'education' | 'exams' | 'prefs' | 'security'
  >('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState('');
  const [reactivateOpen, setReactivateOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const detailQuery = useQuery({
    queryKey: ['admin-student-detail', id],
    queryFn: () =>
      adminService.getStudentDetail(id) as unknown as Promise<AdminStudentDetail>,
    enabled: Boolean(id),
  });

  const lookupsQuery = useQuery({
    queryKey: ['admin-student-lookups'],
    queryFn: () => adminService.getStudentLookups() as Promise<StudentLookups>,
    staleTime: 5 * 60 * 1000,
  });

  const eduQuery = useQuery({
    queryKey: ['admin-student-edu', id],
    queryFn: () =>
      adminService.getStudentEducation(id) as Promise<StudentEducationRecord[]>,
    enabled: Boolean(id) && tab === 'education',
  });

  const examsQuery = useQuery({
    queryKey: ['admin-student-exams', id],
    queryFn: () =>
      adminService.getStudentExaminations(id) as Promise<
        StudentExaminationRecord[]
      >,
    enabled: Boolean(id) && tab === 'exams',
  });

  const prefsQuery = useQuery({
    queryKey: ['admin-student-prefs', id],
    queryFn: () =>
      adminService.getStudentPreferences(id) as Promise<StudentPreferencesData>,
    enabled: Boolean(id) && tab === 'prefs',
  });

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-student-detail', id] }),
      queryClient.invalidateQueries({ queryKey: ['admin-student-edu', id] }),
      queryClient.invalidateQueries({ queryKey: ['admin-student-exams', id] }),
      queryClient.invalidateQueries({ queryKey: ['admin-student-prefs', id] }),
      queryClient.invalidateQueries({ queryKey: ['admin-students'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] }),
    ]);
  };

  const handleSuspend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (suspendReason.trim().length < 5) {
      toast.error('Provide a suspension reason of at least 5 characters.');
      return;
    }
    setActionLoading(true);
    try {
      await adminService.suspendStudent(id, suspendReason.trim());
      toast.success('Student account suspended and active sessions revoked.');
      setSuspendOpen(false);
      setSuspendReason('');
      await refreshAll();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to suspend student.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleReactivate = async () => {
    setActionLoading(true);
    try {
      await adminService.reactivateStudent(id, 'Reactivated by administrator');
      toast.success('Student account reactivated.');
      setReactivateOpen(false);
      await refreshAll();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to reactivate student.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteStudent = async () => {
    setActionLoading(true);
    try {
      await adminService.deleteStudent(id);
      toast.success('Student account permanently deleted.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-students'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] }),
      ]);
      router.push('/admin/students');
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to delete student.',
      );
      setActionLoading(false);
    }
  };

  if (detailQuery.isLoading) {
    return <Skeleton className="h-64 w-full max-w-6xl" />;
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <ErrorState
        message="Unable to load student details."
        onRetry={() => void detailQuery.refetch()}
      />
    );
  }

  const d = detailQuery.data;

  return (
    <div className="max-w-6xl space-y-4">
      <Link
        href="/admin/students"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-primary)] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Students
      </Link>

      {/* Header Card with Full Admin Actions */}
      <Card className="p-5 sm:p-6 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/40 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-[var(--color-text)]">
              {d.profile?.fullName ?? 'Student Account'}
            </h2>
            <Badge
              variant={
                d.accountStatus === 'ACTIVE'
                  ? 'success'
                  : d.accountStatus === 'SUSPENDED'
                    ? 'error'
                    : 'warning'
              }
            >
              {d.accountStatus}
            </Badge>
            <Badge variant="primary">
              {d.studentProfile?.completionPercentage ?? 0}% Complete
            </Badge>
          </div>
          <p className="text-xs text-[var(--color-text-secondary)]">
            {d.mobileNumber ?? 'No mobile'} ({d.mobileVerified ? 'Verified' : 'Unverified'}) ·{' '}
            {d.email ?? 'No email'} ({d.emailVerified ? 'Verified' : 'Unverified'})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setTab('overview');
              setEditOpen(true);
            }}
          >
            <Edit2 className="h-3.5 w-3.5 mr-1" />
            Edit Account & Profile
          </Button>

          {d.accountStatus === 'SUSPENDED' ||
          d.accountStatus === 'DEACTIVATED' ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setReactivateOpen(true)}
            >
              Reactivate
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSuspendOpen(true)}
            >
              <ShieldAlert className="h-3.5 w-3.5 mr-1" />
              Suspend
            </Button>
          )}

          <Button
            variant="danger"
            size="sm"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5 mr-1" />
            Delete Student
          </Button>
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-2">
        {[
          { key: 'overview', label: 'Overview & Profile' },
          {
            key: 'education',
            label: `Academic History (${d.summaryCounts.educationRecords})`,
          },
          {
            key: 'exams',
            label: `Examinations (${d.summaryCounts.examinationRecords})`,
          },
          { key: 'prefs', label: 'Preferences' },
          {
            key: 'security',
            label: `Sessions & Audit (${d.summaryCounts.activeSessions})`,
          },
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
        <StudentOverviewTab
          student={d}
          lookups={lookupsQuery.data}
          editOpen={editOpen}
          onEditOpenChange={setEditOpen}
          onUpdated={refreshAll}
        />
      )}

      {tab === 'education' && (
        <StudentEducationTab
          userId={id}
          records={eduQuery.data ?? []}
          isLoading={eduQuery.isLoading}
          lookups={lookupsQuery.data}
          onUpdated={refreshAll}
        />
      )}

      {tab === 'exams' && (
        <StudentExamsTab
          userId={id}
          records={examsQuery.data ?? []}
          isLoading={examsQuery.isLoading}
          lookups={lookupsQuery.data}
          onUpdated={refreshAll}
        />
      )}

      {tab === 'prefs' && (
        <StudentPreferencesTab
          userId={id}
          prefs={prefsQuery.data}
          isLoading={prefsQuery.isLoading}
          lookups={lookupsQuery.data}
          onUpdated={refreshAll}
        />
      )}

      {tab === 'security' && (
        <StudentSecurityTab student={d} onUpdated={refreshAll} />
      )}

      {/* Suspend Modal */}
      <Modal
        open={suspendOpen}
        onClose={() => setSuspendOpen(false)}
        title="Suspend Student Account"
        description="Suspending this student will immediately revoke all active sessions."
      >
        <form onSubmit={handleSuspend} className="space-y-4">
          <Input
            label="Suspension Reason"
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
            placeholder="Minimum 5 characters..."
            required
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setSuspendOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={actionLoading}>
              Confirm Suspension
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reactivate Confirm */}
      <ConfirmDialog
        open={reactivateOpen}
        onClose={() => setReactivateOpen(false)}
        onConfirm={() => void handleReactivate()}
        title="Reactivate Student Account"
        description={`Restore access for ${d.profile?.fullName ?? 'this student'}?`}
        confirmLabel="Reactivate"
        loading={actionLoading}
      />

      {/* Delete Student Confirm */}
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void handleDeleteStudent()}
        title="Permanently Delete Student"
        description={`Are you sure you want to permanently delete ${d.profile?.fullName ?? 'this student'} (${d.email ?? d.mobileNumber ?? d.userId})? This will permanently remove their account, profile, academic history, examination records, preferences, sessions, and consents. This action cannot be undone.`}
        confirmLabel="Delete Permanently"
        danger
        loading={actionLoading}
      />
    </div>
  );
}
