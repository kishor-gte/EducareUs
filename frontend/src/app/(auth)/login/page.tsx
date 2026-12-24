'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { Button } from '@/components/ui/button';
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
    <AuthSplitShell activeTab="login">
      <div className="mb-5">
        <h2 className="font-[family-name:var(--font-home-heading)] text-2xl font-extrabold tracking-tight text-[#17213C]">
          Welcome Back
        </h2>
        <p className="mt-1 text-sm text-[#64748B]">
          Sign in to your EducareUs account.
        </p>
      </div>

      {/* Role Switcher (Student / Counselor) */}
      <div className="mb-5 flex items-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => {
            setRoleTab('student');
            setError(null);
          }}
          className={`rounded-lg px-3 py-1.5 font-semibold transition-colors ${
            roleTab === 'student'
              ? 'bg-[#EEF2FF] text-[#4338CA]'
              : 'text-[#64748B] hover:bg-slate-100'
          }`}
        >
          Student
        </button>
        <button
          type="button"
          onClick={() => {
            setRoleTab('counselor');
            setError(null);
          }}
          className={`rounded-lg px-3 py-1.5 font-semibold transition-colors ${
            roleTab === 'counselor'
              ? 'bg-[#EEF2FF] text-[#4338CA]'
              : 'text-[#64748B] hover:bg-slate-100'
          }`}
        >
          Counselor
        </button>
      </div>

      {hasPendingSave && (
        <div className="mb-4 rounded-xl border border-[#4338CA]/20 bg-[#EEF2FF] p-3 text-xs text-[#4338CA]">
          Sign in to save this item to your student shortlist.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 space-y-1.5"
        >
          <p>{error}</p>
          {unverifiedHint && (
            <Link
              href="/verify-otp"
              className="inline-block font-semibold text-[#4338CA] hover:underline"
            >
              Verify your account with OTP &rarr;
            </Link>
          )}
        </div>
      )}

      {roleTab === 'student' ? (
        <form onSubmit={handleStudentLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="login-identifier"
              className="block text-xs font-semibold text-[#17213C]"
            >
              Email or Mobile Number <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
              <Input
                id="login-identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="you@example.com or 9876543210"
                autoComplete="username"
                required
                className="h-11 pl-10 rounded-xl border-[#E2E8F0]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-[#17213C]"
              >
                Password <span className="text-red-500">*</span>
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-[#4338CA] hover:underline"
              >
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B] z-10" />
              <PasswordInput
                id="login-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                className="h-11 pl-10 rounded-xl border-[#E2E8F0]"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] text-white font-semibold"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleCounselorLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="counselor-email"
              className="block text-xs font-semibold text-[#17213C]"
            >
              Counselor Email <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
              <Input
                id="counselor-email"
                type="email"
                value={counselorEmail}
                onChange={(e) => setCounselorEmail(e.target.value)}
                placeholder="counselor@educareus.in"
                autoComplete="email"
                required
                className="h-11 pl-10 rounded-xl border-[#E2E8F0]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="counselor-password"
              className="block text-xs font-semibold text-[#17213C]"
            >
              Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B] z-10" />
              <PasswordInput
                id="counselor-password"
                value={counselorPassword}
                onChange={(e) => setCounselorPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                className="h-11 pl-10 rounded-xl border-[#E2E8F0]"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] text-white font-semibold"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>
      )}

      {roleTab === 'student' && (
        <p className="mt-6 text-center text-xs text-[#64748B]">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="font-semibold text-[#4338CA] hover:underline">
            Sign Up
          </Link>
        </p>
      )}
    </AuthSplitShell>
  );
}

export default function StudentLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F7FC]" />}>
      <StudentLoginContent />
    </Suspense>
  );
}
