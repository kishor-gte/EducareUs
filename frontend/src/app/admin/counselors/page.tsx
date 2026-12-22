'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Edit2,
  KeyRound,
  LogOut,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input, PasswordInput } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  adminService,
  type AdminCounselorItem,
} from '@/services/admin.service';

const PASSWORD_HINT =
  'At least 8 characters with uppercase, lowercase, number, and special character.';

export default function AdminCounselorsPage() {
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [accountStatus, setAccountStatus] = useState('');

  // Add Counselor Modal state
  const [addOpen, setAddOpen] = useState(false);
  const [addName, setAddName] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addPassword, setAddPassword] = useState('');

  // Edit Counselor Modal state
  const [editTarget, setEditTarget] = useState<AdminCounselorItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');

  // Reset Password Modal state
  const [passwordTarget, setPasswordTarget] =
    useState<AdminCounselorItem | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [revokeOnPasswordReset, setRevokeOnPasswordReset] = useState(true);

  // Suspend / Reactivate / Delete Modal state
  const [suspendTarget, setSuspendTarget] =
    useState<AdminCounselorItem | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [reactivateTarget, setReactivateTarget] =
    useState<AdminCounselorItem | null>(null);
  const [deactivateTarget, setDeactivateTarget] =
    useState<AdminCounselorItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCounselorItem | null>(
    null,
  );

  const [actionLoading, setActionLoading] = useState(false);

  const counselorsQuery = useQuery({
    queryKey: ['admin-counselors', page, search, accountStatus],
    queryFn: () =>
      adminService.listCounselors({
        page,
        limit: 20,
        search: search.trim() || undefined,
        accountStatus: accountStatus || undefined,
      }),
  });

  const refreshList = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-counselors'] });
  };

  const resetAddForm = () => {
    setAddName('');
    setAddPhone('');
    setAddEmail('');
    setAddPassword('');
  };

  const handleAddCounselor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (addName.trim().length < 2) {
      toast.error('Counselor name must be at least 2 characters.');
      return;
    }
    if (!addPhone.trim()) {
      toast.error('Counselor phone number is required.');
      return;
    }
    if (!addEmail.trim()) {
      toast.error('Counselor email is required.');
      return;
    }
    if (addPassword.length < 8) {
      toast.error('Counselor password must be at least 8 characters.');
      return;
    }

    setActionLoading(true);
    try {
      await adminService.createCounselor({
        fullName: addName.trim(),
        mobileNumber: addPhone.trim(),
        email: addEmail.trim(),
        password: addPassword,
      });
      toast.success('Counselor added successfully.');
      setAddOpen(false);
      resetAddForm();
      setPage(1);
      await refreshList();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to add counselor.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const openEditModal = (counselor: AdminCounselorItem) => {
    setEditTarget(counselor);
    setEditName(counselor.fullName ?? '');
    setEditPhone(counselor.mobileNumber ?? '');
    setEditEmail(counselor.email ?? '');
  };

  const handleUpdateCounselor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    if (editName.trim().length < 2) {
      toast.error('Counselor name must be at least 2 characters.');
      return;
    }

    setActionLoading(true);
    try {
      await adminService.updateCounselor(editTarget.userId, {
        fullName: editName.trim(),
        mobileNumber: editPhone.trim(),
        email: editEmail.trim(),
      });
      toast.success('Counselor details updated.');
      setEditTarget(null);
      await refreshList();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to update counselor.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordTarget) return;
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }

    setActionLoading(true);
    try {
      const res = await adminService.resetCounselorPassword(
        passwordTarget.userId,
        {
          password: newPassword,
          revokeSessions: revokeOnPasswordReset,
        },
      );
      toast.success(
        `Password updated${res.revokedSessions > 0 ? ` and ${res.revokedSessions} session(s) revoked` : ''}.`,
      );
      setPasswordTarget(null);
      setNewPassword('');
      await refreshList();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to reset counselor password.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleSuspend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suspendTarget || suspendReason.trim().length < 5) {
      toast.error('Provide a suspension reason of at least 5 characters.');
      return;
    }

    setActionLoading(true);
    try {
      await adminService.suspendCounselor(
        suspendTarget.userId,
        suspendReason.trim(),
      );
      toast.success('Counselor account suspended and sessions revoked.');
      setSuspendTarget(null);
      setSuspendReason('');
      await refreshList();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to suspend counselor.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleReactivate = async () => {
    if (!reactivateTarget) return;
    setActionLoading(true);
    try {
      await adminService.reactivateCounselor(
        reactivateTarget.userId,
        'Reactivated by administrator',
      );
      toast.success('Counselor account reactivated.');
      setReactivateTarget(null);
      await refreshList();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to reactivate counselor.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleRevokeSessions = async (counselor: AdminCounselorItem) => {
    try {
      const res = await adminService.revokeCounselorSessions(counselor.userId);
      toast.success(`Revoked ${res.revokedSessions} active session(s).`);
      await refreshList();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to revoke counselor sessions.',
      );
    }
  };

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;
    setActionLoading(true);
    try {
      await adminService.deactivateCounselor(
        deactivateTarget.userId,
        'Deactivated by administrator',
      );
      toast.success(
        'Counselor deactivated. Active sessions revoked and student entitlements/history preserved.',
      );
      setDeactivateTarget(null);
      await refreshList();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to deactivate counselor.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setActionLoading(true);
    try {
      await adminService.deleteCounselor(deleteTarget.userId);
      toast.success('Counselor account permanently deleted.');
      setDeleteTarget(null);
      await refreshList();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to delete counselor.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const rows = counselorsQuery.data?.data ?? [];
  const meta = counselorsQuery.data?.meta;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
            Counselor Management
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Add counselors, manage credentials, and control account access and
            active sessions.
          </p>
        </div>
        <Button
          onClick={() => {
            resetAddForm();
            setAddOpen(true);
          }}
        >
          <UserPlus className="h-4 w-4" />
          Add Counselor
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div className="md:col-span-2 relative">
            <label className="block text-[13px] font-medium text-[var(--color-text)] mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-2.5 text-[var(--color-text-muted)]" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Name, email, or phone number..."
                className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[var(--color-border-strong)] rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)]"
              />
            </div>
          </div>
          <Select
            label="Account Status"
            value={accountStatus}
            onChange={(e) => {
              setAccountStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="DEACTIVATED">Deactivated</option>
            <option value="PENDING_VERIFICATION">Pending Verification</option>
          </Select>
          <div className="flex justify-end">
            <Button
              variant="outline"
              onClick={() => void counselorsQuery.refetch()}
              loading={counselorsQuery.isFetching}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
          </div>
        </div>
      </Card>

      {/* Counselors Table */}
      <Card className="overflow-hidden">
        {counselorsQuery.isLoading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : counselorsQuery.isError ? (
          <div className="p-5">
            <ErrorState
              message="Failed to load counselors."
              onRetry={() => void counselorsQuery.refetch()}
            />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No counselors found"
              description={
                search || accountStatus
                  ? 'Try adjusting your search or status filter.'
                  : 'Click "Add Counselor" to create your first counselor account.'
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] text-xs uppercase border-b border-[var(--color-border)]">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">
                    Counselor
                  </th>
                  <th className="text-left px-4 py-3 font-semibold">Contact</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-left px-4 py-3 font-semibold">
                    Sessions & Activity
                  </th>
                  <th className="text-right px-4 py-3 font-semibold">
                    Controls
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {rows.map((counselor) => (
                  <tr
                    key={counselor.userId}
                    className="hover:bg-[var(--color-surface-secondary)]/50"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--color-text)]">
                        {counselor.fullName || 'Unnamed Counselor'}
                      </p>
                      <p className="text-xs text-[var(--color-text-muted)] font-mono">
                        {counselor.userId.slice(0, 8)}...
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs text-[var(--color-text)]">
                        {counselor.email || '—'}
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        {counselor.mobileNumber || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          counselor.accountStatus === 'ACTIVE'
                            ? 'success'
                            : counselor.accountStatus === 'SUSPENDED'
                              ? 'error'
                              : 'warning'
                        }
                      >
                        {counselor.accountStatus}
                      </Badge>
                      {counselor.accountStatus === 'SUSPENDED' &&
                        counselor.suspensionReason && (
                          <p className="text-[11px] text-[var(--color-error)] mt-1 max-w-[200px] truncate">
                            {counselor.suspensionReason}
                          </p>
                        )}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--color-text-secondary)]">
                      <p>
                        Active sessions:{' '}
                        <span className="font-medium text-[var(--color-text)]">
                          {counselor.activeSessionsCount}
                        </span>
                      </p>
                      <p>
                        Assigned students:{' '}
                        <span className="font-medium text-[var(--color-text)]">
                          {counselor.assignedStudentsCount ?? 0}
                        </span>
                      </p>
                      <p>
                        Added:{' '}
                        {new Date(counselor.createdAt).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEditModal(counselor)}
                          title="Edit counselor"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setPasswordTarget(counselor);
                            setNewPassword('');
                            setRevokeOnPasswordReset(true);
                          }}
                          title="Reset password"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          Password
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleRevokeSessions(counselor)}
                          title="Revoke active sessions"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          Revoke
                        </Button>
                        {counselor.accountStatus === 'SUSPENDED' ||
                        counselor.accountStatus === 'DEACTIVATED' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setReactivateTarget(counselor)}
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Reactivate
                          </Button>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setDeactivateTarget(counselor)}
                              title="Safely deactivate counselor while preserving student data"
                            >
                              Deactivate
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => {
                                setSuspendTarget(counselor);
                                setSuspendReason('');
                              }}
                            >
                              <ShieldAlert className="h-3.5 w-3.5" />
                              Suspend
                            </Button>
                          </>
                        )}
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => setDeleteTarget(counselor)}
                          title="Delete counselor"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta && meta.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--color-border)] text-xs text-[var(--color-text-secondary)]">
            <span>
              Page {meta.page} of {meta.totalPages} ({meta.total} total)
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Add Counselor Modal */}
      <Modal
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          resetAddForm();
        }}
        title="Add Counselor"
        description="Create a new counselor account with login credentials."
      >
        <form onSubmit={(e) => void handleAddCounselor(e)} className="space-y-4">
          <Input
            label="Counselor Name"
            placeholder="e.g. Aarav Sharma"
            value={addName}
            onChange={(e) => setAddName(e.target.value)}
            required
          />
          <Input
            label="Counselor Phone Number"
            type="tel"
            placeholder="10-digit mobile e.g. 9876543210"
            value={addPhone}
            onChange={(e) => setAddPhone(e.target.value)}
            required
          />
          <Input
            label="Counselor Email"
            type="email"
            placeholder="counselor@educareus.in"
            value={addEmail}
            onChange={(e) => setAddEmail(e.target.value)}
            required
          />
          <PasswordInput
            label="Counselor Password"
            placeholder="Enter a strong password"
            hint={PASSWORD_HINT}
            value={addPassword}
            onChange={(e) => setAddPassword(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setAddOpen(false);
                resetAddForm();
              }}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button type="submit" loading={actionLoading}>
              Add
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Counselor Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Counselor"
        description="Update counselor name, phone number, or email address."
      >
        <form
          onSubmit={(e) => void handleUpdateCounselor(e)}
          className="space-y-4"
        >
          <Input
            label="Counselor Name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            required
          />
          <Input
            label="Counselor Phone Number"
            type="tel"
            value={editPhone}
            onChange={(e) => setEditPhone(e.target.value)}
            required
          />
          <Input
            label="Counselor Email"
            type="email"
            value={editEmail}
            onChange={(e) => setEditEmail(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditTarget(null)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button type="submit" loading={actionLoading}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        open={Boolean(passwordTarget)}
        onClose={() => {
          setPasswordTarget(null);
          setNewPassword('');
        }}
        title="Reset Counselor Password"
        description={`Set a new password for ${passwordTarget?.fullName || passwordTarget?.email || 'this counselor'}.`}
      >
        <form
          onSubmit={(e) => void handleResetPassword(e)}
          className="space-y-4"
        >
          <PasswordInput
            label="New Password"
            placeholder="Enter new password"
            hint={PASSWORD_HINT}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <label className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={revokeOnPasswordReset}
              onChange={(e) => setRevokeOnPasswordReset(e.target.checked)}
              className="rounded border-[var(--color-border-strong)]"
            />
            Revoke all active sessions after password reset
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPasswordTarget(null);
                setNewPassword('');
              }}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button type="submit" loading={actionLoading}>
              Update Password
            </Button>
          </div>
        </form>
      </Modal>

      {/* Suspend Modal */}
      <Modal
        open={Boolean(suspendTarget)}
        onClose={() => {
          setSuspendTarget(null);
          setSuspendReason('');
        }}
        title="Suspend Counselor Account"
        description={`Suspending ${suspendTarget?.fullName || suspendTarget?.email || 'this counselor'} immediately revokes all active sessions.`}
      >
        <form onSubmit={(e) => void handleSuspend(e)} className="space-y-4">
          <Input
            label="Suspension Reason"
            placeholder="Provide a clear reason (min 5 characters)..."
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSuspendTarget(null)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={actionLoading}>
              Suspend Counselor
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reactivate Confirm */}
      <ConfirmDialog
        open={Boolean(reactivateTarget)}
        onClose={() => setReactivateTarget(null)}
        onConfirm={() => void handleReactivate()}
        title="Reactivate Counselor Account"
        description={`Restore ACTIVE status for ${reactivateTarget?.fullName || reactivateTarget?.email || 'this counselor'}?`}
        confirmLabel="Reactivate"
        loading={actionLoading}
      />

      {/* Deactivate Confirm */}
      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={() => void handleDeactivate()}
        title="Deactivate Counselor Account"
        description={`Deactivate ${deactivateTarget?.fullName || deactivateTarget?.email || 'this counselor'}? Active sessions will be revoked immediately. All assigned students, subscriptions, remaining quota, messages, and call history will be preserved.`}
        confirmLabel="Deactivate Counselor"
        loading={actionLoading}
      />

      {/* Delete Confirm */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title="Delete Counselor Account"
        description={`Permanently delete ${deleteTarget?.fullName || deleteTarget?.email || 'this counselor'}? Deletion is blocked if the counselor has assigned students, messages, or call history—use Deactivate or reassign students to preserve student entitlements and history.`}
        confirmLabel="Delete Counselor"
        danger
        loading={actionLoading}
      />
    </div>
  );
}
