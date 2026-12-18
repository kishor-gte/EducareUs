'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input, PasswordInput } from '@/components/ui/input';
import { ConfirmDialog } from '@/components/ui/modal';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import { authService } from '@/services/auth.service';
import { consentService } from '@/services/consent.service';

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
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPass(true);
    try {
      await authService.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
        revokeOtherSessions: true,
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
    }
  };

  const handleLogoutAll = async () => {
    try {
      await authService.logoutAll();
      await logout();
      toast.success('All active sessions revoked.');
      router.push('/login');
    } catch {
      toast.error('Failed to revoke all sessions.');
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
    setDeletingAccount(true);
    try {
      await consentService.requestAccountDeletion({
        password: deletePassword,
        reason: deleteReason.trim() || undefined,
      });
      toast.success('Account deletion request submitted.');
      setDeleteDialogOpen(false);
      await logout();
      router.push('/');
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to submit deletion request.',
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-5">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6 shadow-xs">
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
          Security &amp; Privacy
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your account password, verified email, privacy consents, and active device sessions.
        </p>
      </div>

      {/* Password & Email Verification */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 space-y-4">
          <h2 className="text-base font-semibold text-[var(--color-text)]">
            Change Password
          </h2>
          <form onSubmit={handleChangePassword} className="space-y-3">
            <PasswordInput
              label="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <PasswordInput
              label="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <PasswordInput
              label="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <Button type="submit" loading={changingPass}>
              Update Password
            </Button>
          </form>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold text-[var(--color-text)]">
            Verification &amp; Consent
          </h2>
          <div className="text-xs text-[var(--color-text-secondary)] space-y-2">
            <p>
              Email:{' '}
              <span className="font-medium text-[var(--color-text)]">
                {user?.email ?? 'Not set'}
              </span>{' '}
              ({user?.emailVerified ? 'Verified' : 'Unverified'})
            </p>
            {user?.email && !user.emailVerified && (
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  try {
                    await authService.sendEmailVerification();
                    toast.success('Verification email queued.');
                  } catch (err) {
                    toast.error(
                      err instanceof ApiClientError
                        ? err.message
                        : 'Failed to send verification email.',
                    );
                  }
                }}
              >
                Send Verification Email
              </Button>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--color-border)] space-y-2">
            <p className="text-xs font-semibold text-[var(--color-text)]">
              Consent History
            </p>
            {consentsQuery.isLoading ? (
              <Skeleton className="h-16" />
            ) : (
              <div className="space-y-1.5">
                {(consentsQuery.data ?? []).map((c) => (
                  <div
                    key={c.consentType}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="text-[var(--color-text-secondary)]">
                      {c.title} (v{c.version})
                    </span>
                    {c.isMandatory ? (
                      <Badge variant="success">Accepted</Badge>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleToggleMarketing(!c.isGranted)}
                        className="text-[var(--color-primary)] font-medium hover:underline cursor-pointer"
                      >
                        {c.isGranted
                          ? 'Opted In (Withdraw)'
                          : 'Opted Out (Enable)'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Active Sessions */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--color-text)]">
              Active Sessions
            </h2>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Manage devices currently signed into your EducareUs account.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleLogoutAll()}
          >
            Logout All Devices
          </Button>
        </div>

        {sessionsQuery.isLoading ? (
          <Skeleton className="h-24" />
        ) : sessionsQuery.isError ? (
          <ErrorState
            message="Failed to load sessions."
            onRetry={() => void sessionsQuery.refetch()}
          />
        ) : (
          <div className="divide-y divide-[var(--color-border)]">
            {(sessionsQuery.data ?? []).map((s) => (
              <div
                key={s.id}
                className="py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-[var(--color-text)]">
                      {s.deviceName ?? 'Web Session'}
                    </span>
                    {s.isCurrent && <Badge variant="primary">Current</Badge>}
                    <Badge
                      variant={s.status === 'ACTIVE' ? 'success' : 'neutral'}
                    >
                      {s.status}
                    </Badge>
                  </div>
                  <p className="text-[var(--color-text-secondary)] mt-0.5">
                    Last active: {new Date(s.lastActivityAt).toLocaleString()}
                  </p>
                </div>
                {s.status === 'ACTIVE' && !s.isCurrent && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleRevokeSession(s.id)}
                  >
                    Revoke
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Account Deletion */}
      <Card className="p-5 border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--color-error)]">
            Request Account Deletion
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Submitting a verified deletion request revokes active sessions and
            queues your account for PII anonymisation review.
          </p>
        </div>
        <Button
          variant="danger"
          size="sm"
          onClick={() => setDeleteDialogOpen(true)}
        >
          Request Deletion
        </Button>
      </Card>

      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={() => void handleRequestDeletion()}
        title="Confirm Account Deletion Request"
        description="Enter your current password to verify your identity."
        confirmLabel="Submit Deletion Request"
        danger
        loading={deletingAccount}
      />
      {deleteDialogOpen && (
        <div className="hidden">
          <Input
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
          />
          <Input
            value={deleteReason}
            onChange={(e) => setDeleteReason(e.target.value)}
          />
        </div>
      )}
    </div>
  );
}
