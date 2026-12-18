'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ApiClientError } from '@/lib/api-client';
import { authService } from '@/services/auth.service';
import { useSearchParams } from 'next/navigation';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') ?? '');
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!token.trim()) {
      setError('Enter your email verification token.');
      return;
    }
    setLoading(true);
    try {
      await authService.verifyEmail(token.trim());
      setVerified(true);
      toast.success('Email address verified successfully.');
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Email verification failed.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md p-6 sm:p-8 shadow-lg">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 mb-2.5">
          Email Security
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
          Verify Email Address
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Confirm your email address using the single-use verification token.
        </p>
      </div>

      {verified ? (
        <div className="space-y-4">
          <div className="p-3 rounded-md bg-[var(--color-success-soft)] border border-green-200 text-xs text-[var(--color-success)]">
            Your email address has been verified.
          </div>
          <Link href="/student/dashboard">
            <Button className="w-full">Go to Dashboard</Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-md bg-[var(--color-error-soft)] border border-red-200 text-xs text-[var(--color-error)]"
            >
              {error}
            </div>
          )}
          <Input
            label="Verification Token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste verification token"
          />
          <Button type="submit" size="lg" loading={loading} className="w-full">
            Verify Email
          </Button>
        </form>
      )}
    </Card>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <Card className="w-full max-w-md p-6 text-sm text-[var(--color-text-secondary)]">
          Loading...
        </Card>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
