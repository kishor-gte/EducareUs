'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, PasswordInput } from '@/components/ui/input';
import { ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import { authService } from '@/services/auth.service';

function getSafeRedirect(raw: string | null): string | null {
  if (!raw) return null;
  if (!raw.startsWith('/') || raw.startsWith('//')) return null;
  return raw;
}

function StudentLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuthenticatedSession } = useAuth();
  const safeRedirect = getSafeRedirect(searchParams.get('redirect'));
  const hasPendingSave = Boolean(safeRedirect?.includes('pendingSave='));

  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [mobileForOtp, setMobileForOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unverifiedHint, setUnverifiedHint] = useState(false);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setUnverifiedHint(false);

    const trimmed = identifier.trim();
    if (!trimmed || !password) {
      setError('Enter your registered email or mobile number and password.');
      return;
    }

    const isEmail = trimmed.includes('@');
    setLoading(true);
    try {
      const session = await authService.loginStudent({
        email: isEmail ? trimmed : undefined,
        mobileNumber: isEmail ? undefined : trimmed,
        password,
        deviceName: 'EducareUs Web',
      });
      setAuthenticatedSession(session);
      toast.success('Signed in successfully.');
      router.push(safeRedirect ?? '/student/dashboard');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        if (err.code === 'ACCOUNT_UNVERIFIED') {
          setUnverifiedHint(true);
        }
      } else {
        setError('Unable to sign in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendLoginOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleaned = mobileForOtp.trim();
    if (!cleaned) {
      setError('Enter your registered 10-digit Indian mobile number.');
      return;
    }

    setLoading(true);
    try {
      await authService.sendOtp(cleaned, 'login');
      toast.success('If registered, a login OTP has been sent.');
      router.push(
        `/verify-otp?mobile=${encodeURIComponent(cleaned)}&purpose=login`,
      );
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to send OTP right now.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md p-6">
      <div className="mb-5">
        <h1 className="text-xl font-semibold text-[var(--color-text)]">
          Student Sign In
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Access your EducareUs student profile, academic history, and
          preferences.
        </p>
      </div>

      {safeRedirect && (
        <div className="mb-4 p-3 rounded-md bg-indigo-50 border border-indigo-200 text-xs text-indigo-800">
          {hasPendingSave
            ? safeRedirect.includes('/compare')
              ? 'An authenticated student account is required to save comparisons. Sign in to return and save your comparison set.'
              : 'An authenticated student account is required to maintain a personal shortlist. Sign in to return and complete your save.'
            : 'Sign in with your student account to continue back to your page.'}
        </div>
      )}

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-[var(--color-surface-secondary)] rounded-md mb-5">
        <button
          type="button"
          onClick={() => {
            setMode('password');
            setError(null);
          }}
          className={`h-8 text-xs font-medium rounded transition-colors cursor-pointer ${
            mode === 'password'
              ? 'bg-white text-[var(--color-text)] shadow-xs'
              : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
          }`}
        >
          Email / Password
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('otp');
            setError(null);
          }}
          className={`h-8 text-xs font-medium rounded transition-colors cursor-pointer ${
            mode === 'otp'
              ? 'bg-white text-[var(--color-text)] shadow-xs'
              : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
          }`}
        >
          Mobile OTP
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-md bg-[var(--color-error-soft)] border border-red-200 text-xs text-[var(--color-error)] space-y-1.5"
        >
          <p>{error}</p>
          {unverifiedHint && (
            <Link
              href="/verify-otp?purpose=registration"
              className="inline-block font-semibold text-[var(--color-primary)] hover:underline"
            >
              Verify your mobile number now →
            </Link>
          )}
        </div>
      )}

      {mode === 'password' ? (
        <form onSubmit={handlePasswordLogin} className="space-y-4">
          <Input
            label="Email or Mobile Number"
            placeholder="student@example.com or 9876543210"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            autoComplete="username"
          />

          <PasswordInput
            label="Password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />

          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-[var(--color-primary)] hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <Button type="submit" size="lg" loading={loading} className="w-full">
            Sign In
          </Button>
        </form>
      ) : (
        <form onSubmit={handleSendLoginOtp} className="space-y-4">
          <Input
            label="Registered Indian Mobile Number"
            placeholder="e.g. 9876543210"
            value={mobileForOtp}
            onChange={(e) => setMobileForOtp(e.target.value)}
            inputMode="tel"
          />
          <Button type="submit" size="lg" loading={loading} className="w-full">
            Send Login OTP
          </Button>
        </form>
      )}

      <div className="mt-5 pt-4 border-t border-[var(--color-border)] flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
        <span>
          New to EducareUs?{' '}
          <Link
            href="/register"
            className="font-medium text-[var(--color-primary)] hover:underline"
          >
            Create account
          </Link>
        </span>
        <Link
          href="/admin/login"
          className="text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
        >
          Admin Portal
        </Link>
      </div>
    </Card>
  );
}

export default function StudentLoginPage() {
  return (
    <Suspense fallback={<Card className="w-full max-w-md p-6 h-96"><div /></Card>}>
      <StudentLoginContent />
    </Suspense>
  );
}
