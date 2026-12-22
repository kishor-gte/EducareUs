'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AuthEducationAnimation } from '@/components/auth/auth-education-animation';
import {
  homeBodyFont,
  homeHeadingFont,
} from '@/components/home/redesign/home-fonts';

interface AuthSplitShellProps {
  activeTab: 'login' | 'register';
  children: React.ReactNode;
}

export function AuthSplitShell({ activeTab, children }: AuthSplitShellProps) {
  return (
    <div
      className={`${homeHeadingFont.variable} ${homeBodyFont.variable} font-[family-name:var(--font-home-body)] relative min-h-screen w-full overflow-x-clip bg-gradient-to-br from-white via-[#F5F7FC] to-[#EDE9FE] text-[#17213C]`}
    >
      {/* Subtle curved decorative shapes */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 220"
        className="pointer-events-none fixed bottom-0 left-0 w-full h-auto opacity-60 z-0"
        preserveAspectRatio="none"
      >
        <path
          fill="#EDE9FE"
          d="M0,128L80,144C160,160,320,192,480,186.7C640,181,800,139,960,122.7C1120,107,1280,117,1360,122.7L1440,128L1440,220L0,220Z"
        />
      </svg>

      <div className="relative z-10 mx-auto max-w-[1440px] min-h-screen px-6 sm:px-10 lg:px-14 py-8 lg:py-10 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
        {/* Left Educational Content (50%) */}
        <div className="w-full min-w-0 flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between">
            <Link href="/" className="inline-flex items-center">
              <Image
                src="/images/branding/educareus-logo.svg"
                alt="EducareUs — Discover · Compare · Get Guidance"
                width={210}
                height={47}
                priority
                className="h-10 sm:h-11 w-auto"
              />
            </Link>
            <Link
              href="/"
              className="lg:hidden text-xs font-semibold text-[#4338CA] hover:underline"
            >
              Back to Home
            </Link>
          </div>

          <div className="space-y-4">
            <h1 className="font-[family-name:var(--font-home-heading)] text-4xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight leading-[1.1] text-[#17213C]">
              Your Education Journey{' '}
              <span className="relative inline-block text-[#4338CA]">
                Starts Here
                <span
                  aria-hidden="true"
                  className="absolute left-0 -bottom-1.5 h-1.5 w-full rounded-full bg-[#F59E0B]"
                />
              </span>
            </h1>
            <p className="text-base sm:text-lg text-[#64748B] max-w-xl leading-relaxed">
              Explore colleges, courses, exams and get personalized admission guidance across India.
            </p>
          </div>

          {/* Animated Educational Illustration (Hidden on small mobile) */}
          <div className="hidden lg:block pt-1">
            <AuthEducationAnimation />
          </div>
        </div>

        {/* Right Authentication Card (50%) */}
        <div className="w-full min-w-0 flex justify-center">
          <div className="w-full max-w-[620px] rounded-[24px] border border-[#E2E8F0] bg-white p-7 sm:p-9 shadow-[0_24px_48px_-16px_rgba(23,33,60,0.12)]">
            {/* Segmented Tab Control */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 rounded-xl bg-[#EDE9FE]/55 p-1 border border-[#E2E8F0] mb-6"
            >
              <Link
                href="/login"
                role="tab"
                aria-selected={activeTab === 'login'}
                className={`h-11 flex items-center justify-center rounded-lg text-sm font-semibold transition-all ${
                  activeTab === 'login'
                    ? 'bg-[#4338CA] text-white shadow-xs'
                    : 'text-[#17213C] hover:text-[#4338CA]'
                }`}
              >
                Sign In
              </Link>
              <Link
                href="/register"
                role="tab"
                aria-selected={activeTab === 'register'}
                className={`h-11 flex items-center justify-center rounded-lg text-sm font-semibold transition-all ${
                  activeTab === 'register'
                    ? 'bg-[#4338CA] text-white shadow-xs'
                    : 'text-[#17213C] hover:text-[#4338CA]'
                }`}
              >
                Sign Up
              </Link>
            </div>

            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
