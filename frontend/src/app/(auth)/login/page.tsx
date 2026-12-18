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

  const [roleTab, setRoleTab] = useState<'student' | 'counselor'>('student');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [counselorEmail, setCounselorEmail] = useState('');
  const [counselorPassword, setCounselorPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unverifiedHint, setUnverifiedHint] = useState(false);

  const handleStudentLogin = async (e: React.FormEvent) => {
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

  const handleCounselorLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setUnverifiedHint(false);

    const email = counselorEmail.trim();
    if (!email || !counselorPassword) {
      setError('Enter your counselor email and password.');
      return;
    }

    setLoading(true);
    try {
      const session = await authService.loginCounselor({
        email,
        password: counselorPassword,
        deviceName: 'EducareUs Web',
      });
      setAuthenticatedSession(session);
      toast.success('Signed in to Counselor Dashboard.');
      router.push('/counselor/dashboard');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to sign in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md p-6 sm:p-8 shadow-lg">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 mb-2.5">
          EducareUs Account Access
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
          {roleTab === 'student' ? 'Student Sign In' : 'Counselor Sign In'}
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          {roleTab === 'student'
            ? 'Access your EducareUs student profile, academic history, and preferences.'
            : 'Sign in with your counselor email and password to access your counselor dashboard.'}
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

      {/* Role Switcher */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-[var(--color-surface-secondary)] rounded-xl border border-slate-200/70 mb-5">
        <button
          type="button"
          onClick={() => {
            setRoleTab('student');
            setError(null);
            setUnverifiedHint(false);
          }}
          className={`h-9 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
            roleTab === 'student'
              ? 'bg-white text-[var(--color-primary)] shadow-sm'
              : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
          }`}
        >
          Student Login
        </button>
        <button
          type="button"
          onClick={() => {
            setRoleTab('counselor');
            setError(null);
            setUnverifiedHint(false);
          }}
          className={`h-9 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
            roleTab === 'counselor'
              ? 'bg-white text-[var(--color-primary)] shadow-sm'
              : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
          }`}
        >
          Counselor Login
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

      {roleTab === 'student' ? (
        <form onSubmit={handleStudentLogin} className="space-y-4">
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
        <form onSubmit={handleCounselorLogin} className="space-y-4">
          <Input
            label="Counselor Email"
            type="email"
            placeholder="counselor@educareus.in"
            value={counselorEmail}
            onChange={(e) => setCounselorEmail(e.target.value)}
            autoComplete="email"
          />

          <PasswordInput
            label="Password"
            placeholder="Enter your password"
            value={counselorPassword}
            onChange={(e) => setCounselorPassword(e.target.value)}
            autoComplete="current-password"
          />

          <Button type="submit" size="lg" loading={loading} className="w-full">
            Sign In as Counselor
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
