'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, PasswordInput } from '@/components/ui/input';
import { ApiClientError } from '@/lib/api-client';
import { authService } from '@/services/auth.service';

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') ?? '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!token.trim() || !newPassword || newPassword !== confirmPassword) {
      setError('Provide a valid reset token and matching passwords.');
      return;
    }
    setLoading(true);
    try {
      await authService.resetPassword({
        token: token.trim(),
        newPassword,
        confirmPassword,
      });
      toast.success('Password reset successfully. Please sign in.');
      router.push('/login');
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Password reset failed. Please verify your token.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md p-6 sm:p-8 shadow-lg">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 mb-2.5">
          Credential Update
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
          Reset Password
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Enter your single-use reset token and choose a new strong password.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-md bg-[var(--color-error-soft)] border border-red-200 text-xs text-[var(--color-error)]"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Reset Token"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="Paste reset token"
        />
        <PasswordInput
          label="New Password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="8+ chars with upper, lower, number, symbol"
        />
        <PasswordInput
          label="Confirm New Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
        <Button type="submit" size="lg" loading={loading} className="w-full">
          Reset Password
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-[var(--color-text-secondary)]">
        <Link
          href="/login"
          className="font-medium text-[var(--color-primary)] hover:underline"
        >
          Back to Sign In
        </Link>
      </p>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <Card className="w-full max-w-md p-6 text-sm text-[var(--color-text-secondary)]">
          Loading...
        </Card>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
