'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ApiClientError } from '@/lib/api-client';
import { authService } from '@/services/auth.service';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError('Please enter your registered email address.');
      return;
    }

    setLoading(true);
    try {
      await authService.forgotPassword(email.trim());
      setSubmitted(true);
      toast.success(
        'If an account exists for that email, reset instructions have been sent.',
      );
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to process password reset right now.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md p-6 sm:p-8 shadow-lg">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 mb-2.5">
          Account Recovery
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
          Forgot Password
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Enter your registered email address to receive a single-use password
          reset token.
        </p>
      </div>

      {submitted ? (
        <div className="space-y-4">
          <div className="p-3 rounded-md bg-[var(--color-success-soft)] border border-green-200 text-xs text-[var(--color-success)]">
            If an account matches that email address, a password reset link or
            token has been queued for delivery.
          </div>
          <Link href="/reset-password">
            <Button variant="outline" className="w-full">
              Have a reset token? Reset Password
            </Button>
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
            label="Email Address"
            type="email"
            placeholder="student@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button type="submit" size="lg" loading={loading} className="w-full">
            Send Reset Instructions
          </Button>
        </form>
      )}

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
