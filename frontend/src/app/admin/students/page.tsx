'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  adminService,
  type AdminStudentListItem,
} from '@/services/admin.service';

export default function AdminStudentsPage() {
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [accountStatus, setAccountStatus] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('');

  const [suspendTarget, setSuspendTarget] =
    useState<AdminStudentListItem | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [reactivateTarget, setReactivateTarget] =
    useState<AdminStudentListItem | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<AdminStudentListItem | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const studentsQuery = useQuery({
    queryKey: [
      'admin-students',
      page,
      search,
      accountStatus,
      verificationStatus,
    ],
    queryFn: () =>
      adminService.listStudents({
        page,
        limit: 20,
        search: search.trim() || undefined,
        accountStatus: accountStatus || undefined,
        verificationStatus: verificationStatus || undefined,
      }),
  });

  const handleSuspend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suspendTarget || suspendReason.trim().length < 5) {
      toast.error('Provide a suspension reason of at least 5 characters.');
      return;
    }
    setActionLoading(true);
    try {
      await adminService.suspendStudent(
        suspendTarget.userId,
        suspendReason.trim(),
      );
      toast.success('Student account suspended and sessions revoked.');
      setSuspendTarget(null);
      setSuspendReason('');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-students'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] }),
      ]);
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
    if (!reactivateTarget) return;
    setActionLoading(true);
    try {
      await adminService.reactivateStudent(
        reactivateTarget.userId,
        'Reactivated by administrator',
      );
      toast.success('Student account reactivated.');
      setReactivateTarget(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-students'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] }),
      ]);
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

  const handleRevokeSessions = async (userId: string) => {
    try {
      const res = await adminService.revokeStudentSessions(userId);
      toast.success(`Revoked ${res.revokedSessions} active session(s).`);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to revoke sessions.',
      );
    }
  };

  const handleDeleteStudent = async () => {
    if (!deleteTarget) return;
    setActionLoading(true);
    try {
      await adminService.deleteStudent(deleteTarget.userId);
      toast.success('Student account permanently deleted.');
      setDeleteTarget(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-students'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] }),
      ]);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to delete student.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const meta = studentsQuery.data?.meta;
  const students = studentsQuery.data?.data ?? [];

  return (
    <div className="space-y-4 max-w-7xl">
      {/* Compact Toolbar */}
      <Card className="p-3.5 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, email, or mobile..."
            aria-label="Search students"
            className="edu-input w-full h-10 pl-9 pr-3 text-sm bg-white border border-[var(--color-border-strong)] rounded-lg"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Filter by account status"
            value={accountStatus}
            onChange={(e) => {
              setAccountStatus(e.target.value);
              setPage(1);
            }}
            className="w-40"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING_VERIFICATION">Pending Verification</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="DEACTIVATED">Deactivated</option>
          </Select>

          <Select
            aria-label="Filter by verification"
            value={verificationStatus}
            onChange={(e) => {
              setVerificationStatus(e.target.value);
              setPage(1);
            }}
            className="w-40"
          >
            <option value="">All Verification</option>
            <option value="VERIFIED">Mobile Verified</option>
            <option value="EMAIL_VERIFIED">Email Verified</option>
            <option value="UNVERIFIED">Unverified</option>
          </Select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearch('');
              setAccountStatus('');
              setVerificationStatus('');
              setPage(1);
            }}
          >
            Reset
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void studentsQuery.refetch()}
            aria-label="Refresh students"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </Card>

      {studentsQuery.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : studentsQuery.isError ? (
        <ErrorState
          message="Unable to load student directory."
          onRetry={() => void studentsQuery.refetch()}
        />
      ) : students.length === 0 ? (
        <EmptyState
          title="No matching students found"
          description="Try adjusting your search or filter criteria."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[var(--color-surface-secondary)] border-b border-[var(--color-border)] text-[var(--color-text-secondary)]">
                  <th className="py-2.5 px-3 font-medium">Student</th>
                  <th className="py-2.5 px-3 font-medium">Contact</th>
                  <th className="py-2.5 px-3 font-medium">Status</th>
                  <th className="py-2.5 px-3 font-medium">Completion</th>
                  <th className="py-2.5 px-3 font-medium">Registered</th>
                  <th className="py-2.5 px-3 font-medium text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {students.map((st) => (
                  <tr key={st.userId} className="hover:bg-[var(--color-bg)]">
                    <td className="py-2.5 px-3 font-medium text-[var(--color-text)]">
                      {st.fullName ?? 'Unnamed Student'}
                    </td>
                    <td className="py-2.5 px-3 text-[var(--color-text-secondary)]">
                      <div>{st.mobileNumber ?? '—'}</div>
                      <div className="text-xs">{st.email ?? 'No email'}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <Badge
                        variant={
                          st.accountStatus === 'ACTIVE'
                            ? 'success'
                            : st.accountStatus === 'SUSPENDED'
                              ? 'error'
                              : 'warning'
                        }
                      >
                        {st.accountStatus}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-3 text-[var(--color-text-secondary)]">
                      {st.profileCompletionPercentage}% (
                      {st.profileCompletionStatus})
                    </td>
                    <td className="py-2.5 px-3 text-[var(--color-text-secondary)]">
                      {new Date(st.registeredAt).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                      <Link href={`/admin/students/${st.userId}`}>
                        <Button variant="outline" size="sm">
                          View
                        </Button>
                      </Link>
                      {st.accountStatus === 'SUSPENDED' ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setReactivateTarget(st)}
                        >
                          Reactivate
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSuspendTarget(st)}
                        >
                          Suspend
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleRevokeSessions(st.userId)}
                      >
                        Revoke Sessions
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setDeleteTarget(st)}
                      >
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="px-4 py-2.5 border-t border-[var(--color-border)] flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
              <span>
                Page {meta.page} of {meta.totalPages} ({meta.total} total)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      <Modal
        open={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        title="Suspend Student Account"
        description={`Suspending ${suspendTarget?.fullName ?? 'this student'} will immediately revoke all active sessions.`}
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
              onClick={() => setSuspendTarget(null)}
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

      <ConfirmDialog
        open={Boolean(reactivateTarget)}
        onClose={() => setReactivateTarget(null)}
        onConfirm={() => void handleReactivate()}
        title="Reactivate Student Account"
        description={`Restore access for ${reactivateTarget?.fullName ?? 'this student'}?`}
        confirmLabel="Reactivate"
        loading={actionLoading}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDeleteStudent()}
        title="Permanently Delete Student"
        description={`Are you sure you want to permanently delete ${deleteTarget?.fullName ?? 'this student'}? This will remove their account and all associated records.`}
        confirmLabel="Delete Permanently"
        danger
        loading={actionLoading}
      />
    </div>
  );
}
