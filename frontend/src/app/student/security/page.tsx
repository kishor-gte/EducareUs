'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  KeyRound,
  Laptop,
  LogOut,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input, PasswordInput } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import { authService } from '@/services/auth.service';
import { consentService } from '@/services/consent.service';

type SessionStatusFilter = 'ALL' | 'ACTIVE' | 'REVOKED' | 'COMPROMISED';

export default function StudentSecurityPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, logout } = useAuth();

  const sessionsQuery = useQuery({
    queryKey: ['my-sessions'],
    queryFn: () => authService.listSessions(),
  });

  const consentsQuery = useQuery({
    queryKey: ['my-consents'],
    queryFn: () => consentService.getMyConsents(),
  });

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  const [statusFilter, setStatusFilter] = useState<SessionStatusFilter>('ALL');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [logoutAllOpen, setLogoutAllOpen] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('Please fill in all password fields.');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation password do not match.');
      return;
    }
    setChangingPass(true);
    try {
      await authService.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated successfully.');
      void queryClient.invalidateQueries({ queryKey: ['my-sessions'] });
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to change password.',
      );
    } finally {
      setChangingPass(false);
    }
  };

  const handleRevokeSession = async (id: string) => {
    setRevokingId(id);
    try {
      await authService.revokeSession(id);
      toast.success('Session revoked.');
      void queryClient.invalidateQueries({ queryKey: ['my-sessions'] });
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to revoke session.',
      );
    } finally {
      setRevokingId(null);
    }
  };

  const handleLogoutAll = async () => {
    setLoggingOutAll(true);
    try {
      await authService.logoutAll();
      await logout();
      toast.success('All active sessions revoked.');
      setLogoutAllOpen(false);
      router.push('/login');
    } catch {
      toast.error('Failed to revoke all sessions.');
    } finally {
      setLoggingOutAll(false);
    }
  };

  const handleToggleMarketing = async (granted: boolean) => {
    try {
      await consentService.updateOptionalConsent(
        'MARKETING_COMMUNICATION',
        granted,
      );
      toast.success('Marketing consent preference updated.');
      void queryClient.invalidateQueries({ queryKey: ['my-consents'] });
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to update consent.',
      );
    }
  };

  const handleRequestDeletion = async () => {
    if (!deletePassword) {
      toast.error('Please enter your password to confirm deletion.');
      return;
    }
    setDeletingAccount(true);
    try {
      await consentService.requestAccountDeletion({
        password: deletePassword,
        reason: deleteReason || undefined,
      });
      toast.success(
        'Account deletion request submitted. Your sessions have been revoked.',
      );
      setDeleteDialogOpen(false);
      await logout();
      router.push('/');
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to request account deletion.',
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  const allSessions = useMemo(
    () => sessionsQuery.data ?? [],
    [sessionsQuery.data],
  );

  const statusCounts = useMemo(() => {
    const counts = { ALL: allSessions.length, ACTIVE: 0, REVOKED: 0, COMPROMISED: 0 };
    for (const s of allSessions) {
      if (s.status === 'ACTIVE') counts.ACTIVE++;
      else if (s.status === 'REVOKED') counts.REVOKED++;
      else if (s.status === 'COMPROMISED') counts.COMPROMISED++;
    }
    return counts;
  }, [allSessions]);

  const filteredSessions = useMemo(() => {
    if (statusFilter === 'ALL') return allSessions;
    return allSessions.filter((s) => s.status === statusFilter);
  }, [allSessions, statusFilter]);

  const totalSessions = filteredSessions.length;
  const totalPages = Math.max(1, Math.ceil(totalSessions / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalSessions);
  const paginatedSessions = useMemo(
    () => filteredSessions.slice(startIndex, endIndex),
    [filteredSessions, startIndex, endIndex],
  );

  const renderSessionStatusBadge = (
    status: string,
    isCurrent?: boolean,
  ) => {
    if (isCurrent) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EEEDFF] text-[#4338CA] text-xs font-semibold">
          <CheckCircle2 className="h-3 w-3" />
          Current Session
        </span>
      );
    }
    if (status === 'ACTIVE') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E8F7F2] text-[#059669] text-xs font-semibold">
          <CheckCircle2 className="h-3 w-3" />
          Active
        </span>
      );
    }
    if (status === 'COMPROMISED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold">
          <ShieldAlert className="h-3 w-3" />
          Compromised
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
        Revoked
      </span>
    );
  };

  return (
    <div className="w-full min-w-0 space-y-6">
      {/* Security & Privacy Hero */}
      <section
        className="rounded-2xl border border-[#E2E8F0] p-5 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{
          background:
            'linear-gradient(135deg, #EEEDFF 0%, #EAF2FF 55%, #FFFFFF 100%)',
        }}
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 border border-[#4338CA]/20 shadow-xs">
            <ShieldCheck className="h-3.5 w-3.5 text-[#4338CA]" />
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#4338CA]">
              Account Protection
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#14213D]">
            Security &amp; <span className="text-[#4338CA]">Privacy</span>
          </h1>
          <p className="text-sm text-[#64748B] max-w-2xl">
            Manage your account password, verified email, privacy consents, and
            active device sessions.
          </p>
        </div>
      </section>

      {/* Password & Verification / Consent */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card className="p-5 sm:p-6 rounded-2xl border-[#E2E8F0] space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#E2E8F0]">
            <span className="h-9 w-9 rounded-xl bg-[#EEEDFF] text-[#4338CA] flex items-center justify-center">
              <KeyRound className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#14213D]">
                Change Password
              </h2>
              <p className="text-xs text-[#64748B]">
                Use at least 8 characters with a strong mix of letters and numbers.
              </p>
            </div>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-3.5">
            <PasswordInput
              label="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
            <PasswordInput
              label="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <PasswordInput
              label="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            <div className="pt-1">
              <Button
                type="submit"
                variant="primary"
                loading={changingPass}
                className="bg-[#4338CA] hover:bg-[#3730A3] text-white"
              >
                Update Password
              </Button>
            </div>
          </form>
        </Card>

        <Card className="p-5 sm:p-6 rounded-2xl border-[#E2E8F0] space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#E2E8F0]">
            <span className="h-9 w-9 rounded-xl bg-[#E8F7F2] text-[#0D9488] flex items-center justify-center">
              <Mail className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#14213D]">
                Verification &amp; Consent
              </h2>
              <p className="text-xs text-[#64748B]">
                Review your email verification status and privacy preferences.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] px-3.5 py-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#64748B]">Account Email</p>
              <p className="text-sm font-semibold text-[#14213D] truncate">
                {user?.email ?? '—'}
              </p>
            </div>
            <Badge variant={user?.emailVerified ? 'success' : 'warning'}>
              {user?.emailVerified ? 'Verified' : 'Unverified'}
            </Badge>
          </div>

          {consentsQuery.isLoading ? (
            <Skeleton className="h-28 w-full rounded-xl" />
          ) : consentsQuery.isError ? (
            <ErrorState
              message="Could not load consent history."
              onRetry={() => consentsQuery.refetch()}
            />
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FC]/60 p-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#14213D]">
                    Admission &amp; Scholarship Updates
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Optional email/SMS alerts for exam deadlines and counselling rounds.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    handleToggleMarketing(
                      !consentsQuery.data?.some(
                        (c) =>
                          c.consentType === 'MARKETING_COMMUNICATION' &&
                          c.isGranted,
                      ),
                    )
                  }
                >
                  {consentsQuery.data?.some(
                    (c) =>
                      c.consentType === 'MARKETING_COMMUNICATION' && c.isGranted,
                  )
                    ? 'Disable'
                    : 'Enable'}
                </Button>
              </div>

              <div className="space-y-1.5 text-xs">
                {(consentsQuery.data ?? []).map((c) => (
                  <div
                    key={`${c.consentType}-${c.version}`}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#F7F8FC] px-3 py-2 border border-[#E2E8F0]/70"
                  >
                    <span className="text-[#14213D] font-medium truncate">
                      {c.consentType.replace(/_/g, ' ')} (v{c.version})
                    </span>
                    <Badge variant={c.isGranted ? 'success' : 'neutral'}>
                      {c.isGranted ? 'Accepted' : 'Opted out'}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Device & Session Management */}
      <Card className="p-5 sm:p-6 rounded-2xl border-[#E2E8F0] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-xl bg-[#EAF2FF] text-[#2563EB] flex items-center justify-center">
              <Laptop className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#14213D]">
                Device &amp; Session Management
              </h2>
              <p className="text-xs text-[#64748B]">
                Monitor active, revoked, and compromised sessions across your devices.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="danger"
            size="sm"
            onClick={() => setLogoutAllOpen(true)}
            className="gap-1.5 shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout All Devices
          </Button>
        </div>

        {/* Status Filters & Page Size */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'ALL', label: 'All Sessions' },
                { key: 'ACTIVE', label: 'Active' },
                { key: 'REVOKED', label: 'Revoked' },
                { key: 'COMPROMISED', label: 'Compromised' },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.key);
                    setCurrentPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#4338CA] text-white'
                      : 'bg-[#F7F8FC] text-[#64748B] border border-[#E2E8F0] hover:bg-[#EEEDFF] hover:text-[#4338CA]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-[#14213D]'
                    }`}
                  >
                    {statusCounts[tab.key]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <label htmlFor="session-page-size">Rows per page:</label>
            <select
              id="session-page-size"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="h-8 px-2.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#14213D] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/20"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>

        {sessionsQuery.isLoading ? (
          <Skeleton className="h-40 w-full rounded-xl" />
        ) : sessionsQuery.isError ? (
          <ErrorState
            message="Failed to load active sessions."
            onRetry={() => sessionsQuery.refetch()}
          />
        ) : paginatedSessions.length === 0 ? (
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F8FC] p-8 text-center space-y-2">
            <Laptop className="h-7 w-7 text-[#64748B] mx-auto" />
            <p className="text-sm font-semibold text-[#14213D]">
              No sessions found
            </p>
            <p className="text-xs text-[#64748B]">
              {statusFilter === 'ALL'
                ? 'No session history is available.'
                : `No ${statusFilter.toLowerCase()} sessions found.`}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto rounded-xl border border-[#E2E8F0]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F7F8FC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    <th className="py-3 px-4">Device / Session</th>
                    <th className="py-3 px-4">Last Active</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {paginatedSessions.map((s) => (
                    <tr
                      key={s.id}
                      className="hover:bg-[#F7F8FC]/70 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <Laptop className="h-4 w-4 text-[#4338CA] shrink-0" />
                          <span className="font-semibold text-[#14213D]">
                            {s.deviceName ?? 'Browser Session'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#64748B]">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" />
                          {new Date(s.lastActivityAt).toLocaleString()}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {renderSessionStatusBadge(s.status, s.isCurrent)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {!s.isCurrent && s.status === 'ACTIVE' && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={revokingId === s.id}
                            onClick={() => handleRevokeSession(s.id)}
                          >
                            {revokingId === s.id ? 'Revoking...' : 'Revoke'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Session Cards */}
            <div className="md:hidden space-y-3">
              {paginatedSessions.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F7F8FC]/60 p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Laptop className="h-4 w-4 text-[#4338CA] shrink-0" />
                      <span className="text-sm font-semibold text-[#14213D] truncate">
                        {s.deviceName ?? 'Browser Session'}
                      </span>
                    </div>
                    {renderSessionStatusBadge(s.status, s.isCurrent)}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-[#64748B]">
                      {new Date(s.lastActivityAt).toLocaleString()}
                    </span>
                    {!s.isCurrent && s.status === 'ACTIVE' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={revokingId === s.id}
                        onClick={() => handleRevokeSession(s.id)}
                      >
                        {revokingId === s.id ? 'Revoking...' : 'Revoke'}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
              <p className="text-xs text-[#64748B]">
                Showing{' '}
                <strong className="font-semibold text-[#14213D]">
                  {startIndex + 1}–{endIndex}
                </strong>{' '}
                of{' '}
                <strong className="font-semibold text-[#14213D]">
                  {totalSessions}
                </strong>{' '}
                {totalSessions === 1 ? 'session' : 'sessions'}
              </p>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-2.5 text-xs"
                >
                  <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                  Previous
                </Button>
                <span className="px-2.5 text-xs font-semibold text-[#14213D] tabular-nums">
                  Page {safePage} of {totalPages}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="h-8 px-2.5 text-xs"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Danger Zone */}
      <Card className="p-5 sm:p-6 rounded-2xl border-rose-200 bg-rose-50/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="h-9 w-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-rose-950">
                Danger Zone — Request Account Deletion
              </h2>
              <p className="text-xs sm:text-sm text-rose-900/80 mt-0.5">
                Submitting a deletion request revokes your sessions immediately
                and queues your account for PII anonymisation review.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="danger"
            onClick={() => setDeleteDialogOpen(true)}
            className="gap-1.5 shrink-0"
          >
            <Trash2 className="h-4 w-4" />
            Request Account Deletion
          </Button>
        </div>
      </Card>

      {/* Logout All Devices Confirmation */}
      <ConfirmDialog
        open={logoutAllOpen}
        onClose={() => setLogoutAllOpen(false)}
        onConfirm={handleLogoutAll}
        title="Logout All Devices"
        description="This will revoke all active sessions across your devices, including your current session, and sign you out."
        confirmLabel="Logout All Devices"
        danger
        loading={loggingOutAll}
      />

      {/* Account Deletion Confirmation */}
      <Modal
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        title="Request Account Deletion"
        description="Enter your current password to confirm. This action cannot be undone without admin review."
      >
        <div className="space-y-3 pt-2">
          <PasswordInput
            label="Current Password"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            required
          />
          <Input
            label="Reason (optional)"
            value={deleteReason}
            onChange={(e) => setDeleteReason(e.target.value)}
            placeholder="Let us know why you're leaving"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={deletingAccount}
              onClick={handleRequestDeletion}
            >
              Confirm Deletion
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
