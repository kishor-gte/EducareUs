'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { OtpInput } from '@/components/ui/otp-input';
import { ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import { authService } from '@/services/auth.service';
import type { OtpPurpose } from '@/types/api';

function VerifyOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuthenticatedSession } = useAuth();

  const initialMobile = searchParams.get('mobile') ?? '';
  const email = searchParams.get('email');
  const purpose = (searchParams.get('purpose') as OtpPurpose) ?? 'registration';
  const masked = searchParams.get('masked');

  const [mobileNumber, setMobileNumber] = useState(initialMobile);
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(60);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!mobileNumber.trim()) {
      setError('Mobile number is required.');
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the 6-digit OTP sent to your email.');
      return;
    }

    if (submitting || registrationSuccess) return;
    setSubmitting(true);
    try {
      if (purpose === 'login') {
        const session = await authService.loginStudentOtp({
          mobileNumber,
          otp,
          deviceName: 'EducarrUs Web',
        });
        setAuthenticatedSession(session);
        toast.success('Signed in successfully. Welcome to EducarrUs!');
        router.push('/student/dashboard');
      } else {
        const result = await authService.verifyOtp({
          mobileNumber,
          otp,
          purpose,
          deviceName: 'EducarrUs Web',
        });
        if (result.verified && result.accountActivated) {
          setRegistrationSuccess(true);
        } else {
          setError('Account verification could not be confirmed. Please try again.');
        }
      }
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'OTP verification failed. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || !mobileNumber.trim()) return;
    setError(null);
    setResending(true);
    try {
      const res = await authService.resendOtp(mobileNumber, purpose);
      setCooldown(res.cooldownSeconds || 60);
      toast.success('A new OTP has been dispatched.');
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to resend OTP right now.';
      setError(msg);
      toast.error(msg);
    } finally {
      setResending(false);
    }
  };

  return (
    <Card className="w-full max-w-md p-6 sm:p-8 shadow-lg">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 mb-2.5">
          Two-Factor Verification
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
          Verify Email OTP
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Enter the 6-digit verification code sent to{' '}
          <span className="font-semibold text-[var(--color-text)]">
            {email || masked || 'your registered email'}
          </span>
          .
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

      <form onSubmit={handleVerify} className="space-y-4">
        {!initialMobile && (
          <Input
            label="Mobile Number"
            value={mobileNumber}
            onChange={(e) => setMobileNumber(e.target.value)}
            placeholder="9876543210"
          />
        )}

        <div className="space-y-1.5">
          <label className="block text-[13px] font-medium text-[var(--color-text)]">
            6-Digit OTP
          </label>
          <OtpInput
            value={otp}
            onChange={setOtp}
            disabled={submitting}
            error={undefined}
          />
        </div>

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          Verify &amp; Continue
        </Button>
      </form>

      <div className="mt-4 flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={() => void handleResend()}
          disabled={cooldown > 0 || resending}
          className="font-medium text-[var(--color-primary)] hover:underline disabled:text-[var(--color-text-muted)] disabled:no-underline cursor-pointer"
        >
          {cooldown > 0
            ? `Resend OTP in ${cooldown}s`
            : resending
              ? 'Sending...'
              : 'Resend OTP'}
        </button>
        <Link
          href="/register"
          className="text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
        >
          Change details
        </Link>
      </div>

      {registrationSuccess && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="registration-success-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200"
        >
          <div className="w-full max-w-md rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-6 sm:p-8 shadow-2xl text-center animate-in zoom-in-95 duration-200">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 animate-bounce">
              <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
            </div>
            <h2
              id="registration-success-title"
              className="text-xl font-semibold text-[var(--color-text)]"
            >
              Registration Successful!
            </h2>
            <p className="mt-2 text-sm text-[var(--color-text-secondary)] leading-relaxed">
              Your EducarrUs account has been created and verified successfully.
              Please sign in to continue.
            </p>
            <div className="mt-6">
              <Button
                type="button"
                className="w-full"
                onClick={() => router.push('/login')}
              >
                Continue to Login
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense
      fallback={
        <Card className="w-full max-w-md p-6 text-sm text-[var(--color-text-secondary)]">
          Loading verification...
        </Card>
      }
    >
      <VerifyOtpContent />
    </Suspense>
  );
}
