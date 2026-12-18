'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, PasswordInput } from '@/components/ui/input';
import { ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import { authService } from '@/services/auth.service';

export default function AdminLoginPage() {
  const router = useRouter();
  const { setAuthenticatedSession } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [mfaMode, setMfaMode] = useState<'totp' | 'recovery'>('totp');
  const [totpCode, setTotpCode] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Administrator email and password are required.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.loginAdmin({
        email: email.trim(),
        password,
        deviceName: 'EducareUs Admin Console',
      });

      if (res.mfaRequired) {
        setChallengeToken(res.challengeToken);
        toast.info('Enter your 6-digit TOTP MFA code to complete sign in.');
        return;
      }

      setAuthenticatedSession(res);
      toast.success('Administrator signed in.');
      router.push('/admin/dashboard');
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Administrator authentication failed.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleMfaVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeToken) return;
    setError(null);
    setLoading(true);
    try {
      const session = await authService.verifyAdminMfa({
        challengeToken,
        totpCode: mfaMode === 'totp' ? totpCode.trim() : undefined,
        recoveryCode: mfaMode === 'recovery' ? recoveryCode.trim() : undefined,
        deviceName: 'EducareUs Admin Console',
      });
      setAuthenticatedSession(session);
      toast.success('MFA verified. Welcome to EducareUs Admin.');
      router.push('/admin/dashboard');
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Invalid MFA code.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="edu-enhanced min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/70 px-4 py-8">
      <Card className="edu-page-enter w-full max-w-md p-6 sm:p-7">
        <div className="flex items-center gap-3 mb-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-semibold text-[var(--color-text)]">
              EducareUs Administrator
            </h1>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Protected governance portal
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-md bg-[var(--color-error-soft)] border border-red-200 text-xs text-[var(--color-error)]"
          >
            {error}
          </div>
        )}

        {!challengeToken ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <Input
              label="Administrator Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@educareus.in"
              autoComplete="username"
            />
            <PasswordInput
              label="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
            <Button
              type="submit"
              size="lg"
              loading={loading}
              className="w-full"
            >
              Sign In to Admin Console
            </Button>
          </form>
        ) : (
          <form onSubmit={handleMfaVerify} className="space-y-4">
            <div className="grid grid-cols-2 gap-1 p-1 bg-[var(--color-surface-secondary)] rounded-md">
              <button
                type="button"
                onClick={() => setMfaMode('totp')}
                className={`h-8 text-xs font-medium rounded cursor-pointer ${
                  mfaMode === 'totp'
                    ? 'bg-white text-[var(--color-text)] shadow-xs'
                    : 'text-[var(--color-text-secondary)]'
                }`}
              >
                Authenticator TOTP
              </button>
              <button
                type="button"
                onClick={() => setMfaMode('recovery')}
                className={`h-8 text-xs font-medium rounded cursor-pointer ${
                  mfaMode === 'recovery'
                    ? 'bg-white text-[var(--color-text)] shadow-xs'
                    : 'text-[var(--color-text-secondary)]'
                }`}
              >
                Recovery Code
              </button>
            </div>

            {mfaMode === 'totp' ? (
              <Input
                label="6-Digit TOTP Code"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="123456"
                inputMode="numeric"
                maxLength={6}
              />
            ) : (
              <Input
                label="Single-Use Recovery Code"
                value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value)}
                placeholder="XXXXX-XXXXX"
              />
            )}

            <Button
              type="submit"
              size="lg"
              loading={loading}
              className="w-full"
            >
              Verify MFA &amp; Continue
            </Button>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-[var(--color-border)] text-center text-xs text-[var(--color-text-secondary)]">
          <Link href="/" className="hover:text-[var(--color-primary)]">
            Return to EducareUs Public Website
          </Link>
        </div>
      </Card>
    </div>
  );
}
