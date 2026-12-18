'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Check, Circle } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, PasswordInput } from '@/components/ui/input';
import { ApiClientError } from '@/lib/api-client';
import {
  indianMobileSchema,
  sanitizeIndianMobileInput,
} from '@/lib/validation/mobile';
import { authService } from '@/services/auth.service';
import { consentService } from '@/services/consent.service';

const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(160),
    mobileNumber: indianMobileSchema,
    email: z
      .string()
      .trim()
      .email('Enter a valid email address')
      .optional()
      .or(z.literal('')),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128)
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[a-z]/, 'Include at least one lowercase letter')
      .regex(/\d/, 'Include at least one number')
      .regex(/[^A-Za-z0-9]/, 'Include at least one special character'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    termsAccepted: z.boolean().refine((v) => v === true, {
      message: 'You must accept the Terms of Service',
    }),
    privacyAccepted: z.boolean().refine((v) => v === true, {
      message: 'You must accept the Privacy Policy',
    }),
    marketingOptIn: z.boolean().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function StudentRegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const { data: policies } = useQuery({
    queryKey: ['consent-policies'],
    queryFn: () => consentService.listPolicies(),
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      mobileNumber: '',
      email: '',
      password: '',
      confirmPassword: '',
      termsAccepted: false,
      privacyAccepted: false,
      marketingOptIn: false,
    },
  });

  const passwordVal = watch('password') ?? '';
  const passwordChecks = [
    { label: '8+ characters', ok: passwordVal.length >= 8 },
    {
      label: 'Uppercase & lowercase',
      ok: /[A-Z]/.test(passwordVal) && /[a-z]/.test(passwordVal),
    },
    {
      label: 'Number & symbol',
      ok: /\d/.test(passwordVal) && /[^A-Za-z0-9]/.test(passwordVal),
    },
  ];

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const res = await authService.registerStudent({
        fullName: values.fullName,
        mobileNumber: values.mobileNumber,
        email: values.email ? values.email : undefined,
        password: values.password,
        confirmPassword: values.confirmPassword,
        termsAccepted: values.termsAccepted,
        privacyAccepted: values.privacyAccepted,
        marketingOptIn: Boolean(values.marketingOptIn),
      });

      toast.success('Verification OTP sent to your email.');
      const params = new URLSearchParams({
        mobile: values.mobileNumber,
        purpose: 'registration',
        masked: res.maskedMobileNumber,
      });
      if (values.email) {
        params.set('email', values.email);
      }
      router.push(`/verify-otp?${params.toString()}`);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Registration failed. Please try again.';
      setServerError(message);
      toast.error(message);
    }
  };

  return (
    <Card className="w-full max-w-md p-6 sm:p-8 shadow-lg">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 mb-2.5">
          Student Onboarding
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
          Create your Student Account
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Register to build your academic profile and explore pathways across
          India.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-md bg-[var(--color-error-soft)] border border-red-200 text-xs text-[var(--color-error)]"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          label="Full Name"
          placeholder="e.g. Aarav Sharma"
          autoComplete="name"
          error={errors.fullName?.message}
          {...register('fullName')}
        />

        <Input
          label="Indian Mobile Number"
          type="tel"
          placeholder="10-digit mobile (e.g. 9876543210)"
          inputMode="numeric"
          maxLength={10}
          autoComplete="tel"
          error={errors.mobileNumber?.message}
          {...register('mobileNumber', {
            onChange: (e) => {
              const sanitized = sanitizeIndianMobileInput(e.target.value);
              if (sanitized !== e.target.value) {
                e.target.value = sanitized;
                setValue('mobileNumber', sanitized, { shouldValidate: true });
              }
            },
          })}
        />

        <Input
          label="Email Address (Optional)"
          type="email"
          placeholder="student@example.com"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="space-y-2">
          <PasswordInput
            label="Password"
            placeholder="Create a strong password"
            autoComplete="new-password"
            error={errors.password?.message}
            {...register('password')}
          />
          <div className="flex flex-wrap gap-3 text-[11px]">
            {passwordChecks.map((rule) => (
              <span
                key={rule.label}
                className={`inline-flex items-center gap-1 ${
                  rule.ok
                    ? 'text-[var(--color-success)]'
                    : 'text-[var(--color-text-muted)]'
                }`}
              >
                {rule.ok ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <Circle className="h-2.5 w-2.5" />
                )}
                {rule.label}
              </span>
            ))}
          </div>
        </div>

        <PasswordInput
          label="Confirm Password"
          placeholder="Re-enter your password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <div className="space-y-2 pt-1 border-t border-[var(--color-border)]">
          <label className="flex items-start gap-2 text-xs text-[var(--color-text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 rounded border-[var(--color-border-strong)] accent-[var(--color-primary)]"
              {...register('termsAccepted')}
            />
            <span>
              I accept the{' '}
              <Link
                href="/terms"
                className="text-[var(--color-primary)] hover:underline"
              >
                Terms of Service
              </Link>
              {policies?.find((p) => p.consentType === 'TERMS_OF_SERVICE')
                ? ` (v${policies.find((p) => p.consentType === 'TERMS_OF_SERVICE')?.version})`
                : ''}
              .
            </span>
          </label>
          {errors.termsAccepted && (
            <p className="text-xs text-[var(--color-error)]">
              {errors.termsAccepted.message}
            </p>
          )}

          <label className="flex items-start gap-2 text-xs text-[var(--color-text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 rounded border-[var(--color-border-strong)] accent-[var(--color-primary)]"
              {...register('privacyAccepted')}
            />
            <span>
              I accept the{' '}
              <Link
                href="/privacy-policy"
                className="text-[var(--color-primary)] hover:underline"
              >
                Privacy Policy
              </Link>
              {policies?.find((p) => p.consentType === 'PRIVACY_POLICY')
                ? ` (v${policies.find((p) => p.consentType === 'PRIVACY_POLICY')?.version})`
                : ''}
              .
            </span>
          </label>
          {errors.privacyAccepted && (
            <p className="text-xs text-[var(--color-error)]">
              {errors.privacyAccepted.message}
            </p>
          )}

          <label className="flex items-start gap-2 text-xs text-[var(--color-text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 rounded border-[var(--color-border-strong)] accent-[var(--color-primary)]"
              {...register('marketingOptIn')}
            />
            <span>
              Send optional admission &amp; exam updates (optional).
            </span>
          </label>
        </div>

        <Button
          type="submit"
          size="lg"
          loading={isSubmitting}
          className="w-full"
        >
          Create Account &amp; Send OTP
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-[var(--color-text-secondary)]">
        Already have an account?{' '}
        <Link
          href="/login"
          className="font-medium text-[var(--color-primary)] hover:underline"
        >
          Sign in
        </Link>
      </p>
    </Card>
  );
}
