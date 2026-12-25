'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Circle, Lock, Mail, Phone, User } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { AuthSplitShell } from '@/components/auth/auth-split-shell';
import { Button } from '@/components/ui/button';
import { Input, PasswordInput } from '@/components/ui/input';
import { ApiClientError } from '@/lib/api-client';
import {
  indianMobileSchema,
  sanitizeIndianMobileInput,
} from '@/lib/validation/mobile';
import { authService } from '@/services/auth.service';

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
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function StudentRegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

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
      await authService.registerStudent({
        fullName: values.fullName,
        mobileNumber: values.mobileNumber,
        email: values.email ? values.email : undefined,
        password: values.password,
        confirmPassword: values.confirmPassword,
        termsAccepted: values.termsAccepted,
        privacyAccepted: values.privacyAccepted,
        marketingOptIn: false,
      });

      toast.success('Verification OTP sent.');
      const params = new URLSearchParams({
        mobile: values.mobileNumber,
        purpose: 'registration',
      });
      router.push(`/verify-otp?${params.toString()}`);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setServerError(err.message);
      } else {
        setServerError('Unable to create account. Please try again.');
      }
    }
  };

  return (
    <AuthSplitShell activeTab="register">
      <div className="mb-5">
        <h2 className="font-[family-name:var(--font-home-heading)] text-2xl font-extrabold tracking-tight text-[#102445]">
          Create Your Student Account
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-[#526174]">
          Register to build your academic profile and explore colleges, courses, exams and admission pathways across India.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
        {/* Field 1: Full Name */}
        <div className="space-y-1">
          <label
            htmlFor="reg-fullname"
            className="block text-xs font-semibold text-[#102445]"
          >
            Full Name <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#526174]" />
            <Input
              id="reg-fullname"
              type="text"
              placeholder="e.g. Aarav Sharma"
              autoComplete="name"
              error={errors.fullName?.message}
              className="h-11 pl-10 rounded-xl border-[#E7D5B3]"
              {...register('fullName')}
            />
          </div>
        </div>

        {/* Field 2: Indian Mobile Number */}
        <div className="space-y-1">
          <label
            htmlFor="reg-mobile"
            className="block text-xs font-semibold text-[#102445]"
          >
            Indian Mobile Number <span className="text-red-500">*</span>
          </label>
          <div className="relative flex items-center w-full">
            <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#526174] z-10" />
            <span className="pointer-events-none absolute left-10 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#526174] border-r border-[#E7D5B3] pr-2 z-10">
              +91
            </span>
            <Input
              id="reg-mobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="9876543210"
              autoComplete="tel-national"
              error={errors.mobileNumber?.message}
              className="w-full h-11 pl-20 rounded-xl border-[#E7D5B3]"
              {...register('mobileNumber', {
                onChange: (e) => {
                  const cleaned = sanitizeIndianMobileInput(e.target.value);
                  setValue('mobileNumber', cleaned, { shouldValidate: true });
                },
              })}
            />
          </div>
        </div>

        {/* Field 3: Email Address (Optional) */}
        <div className="space-y-1">
          <label
            htmlFor="reg-email"
            className="block text-xs font-semibold text-[#102445]"
          >
            Email Address <span className="text-[#526174] font-normal">(Optional)</span>
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#526174]" />
            <Input
              id="reg-email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              error={errors.email?.message}
              className="h-11 pl-10 rounded-xl border-[#E7D5B3]"
              {...register('email')}
            />
          </div>
        </div>

        {/* Field 4: Password */}
        <div className="space-y-1">
          <label
            htmlFor="reg-password"
            className="block text-xs font-semibold text-[#102445]"
          >
            Password <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#526174] z-10" />
            <PasswordInput
              id="reg-password"
              placeholder="Create a strong password"
              autoComplete="new-password"
              error={errors.password?.message}
              className="h-11 pl-10 rounded-xl border-[#E7D5B3]"
              {...register('password')}
            />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
            {passwordChecks.map((chk) => (
              <span
                key={chk.label}
                className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                  chk.ok ? 'text-[#B98B42]' : 'text-[#526174]'
                }`}
              >
                {chk.ok ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <Circle className="h-2.5 w-2.5" />
                )}
                {chk.label}
              </span>
            ))}
          </div>
        </div>

        {/* Field 5: Confirm Password */}
        <div className="space-y-1">
          <label
            htmlFor="reg-confirm-password"
            className="block text-xs font-semibold text-[#102445]"
          >
            Confirm Password <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#526174] z-10" />
            <PasswordInput
              id="reg-confirm-password"
              placeholder="Re-enter your password"
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              className="h-11 pl-10 rounded-xl border-[#E7D5B3]"
              {...register('confirmPassword')}
            />
          </div>
        </div>

        {/* Mandatory Consents (No version numbers, no marketing checkbox) */}
        <div className="space-y-2 pt-2 border-t border-[#E7D5B3]">
          <label className="flex items-start gap-2 text-xs text-[#526174] cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 rounded border-[#E7D5B3] accent-[#2851BD]"
              {...register('termsAccepted')}
            />
            <span>
              I agree to the{' '}
              <Link href="/terms" className="font-semibold text-[#2851BD] hover:underline">
                Terms of Service
              </Link>
              .
            </span>
          </label>
          {errors.termsAccepted && (
            <p className="text-xs text-red-600">{errors.termsAccepted.message}</p>
          )}

          <label className="flex items-start gap-2 text-xs text-[#526174] cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 rounded border-[#E7D5B3] accent-[#2851BD]"
              {...register('privacyAccepted')}
            />
            <span>
              I agree to the{' '}
              <Link
                href="/privacy-policy"
                className="font-semibold text-[#2851BD] hover:underline"
              >
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {errors.privacyAccepted && (
            <p className="text-xs text-red-600">{errors.privacyAccepted.message}</p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-11 rounded-xl bg-[#2851BD] hover:bg-[#173A83] text-white font-semibold"
        >
          {isSubmitting ? 'Creating Account...' : 'Create Account & Send OTP'}
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-[#526174]">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-[#2851BD] hover:underline">
          Sign In
        </Link>
      </p>
    </AuthSplitShell>
  );
}
