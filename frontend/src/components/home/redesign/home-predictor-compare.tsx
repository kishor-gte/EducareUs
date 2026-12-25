'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Calculator,
  ChartBar,
  ChartNoAxesCombined,
  ClipboardCheck,
  GitCompareArrows,
  GraduationCap,
  Landmark,
  Scale,
  SearchCheck,
  Target,
} from 'lucide-react';

function PredictorIllustration() {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-52 w-52 sm:h-60 sm:w-60 items-center justify-center select-none"
    >
      <div className="absolute inset-3 rounded-full border border-dashed border-[#E5B85C]/35" />
      <div className="flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full bg-[#142F59] border-2 border-[#E5B85C]/70 shadow-lg">
        <GraduationCap className="h-12 w-12 sm:h-14 sm:w-14 text-[#E5B85C] stroke-[1.5]" />
      </div>
      <span className="absolute top-2 left-6 flex h-11 w-11 items-center justify-center rounded-full bg-[#142F59] border border-[#E5B85C]/50 text-[#A8C4FF] shadow-md">
        <Target className="h-5 w-5 stroke-[1.75]" />
      </span>
      <span className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#142F59] border border-[#E5B85C]/50 text-[#E5B85C] shadow-md">
        <ChartNoAxesCombined className="h-5 w-5 stroke-[1.75]" />
      </span>
      <span className="absolute bottom-4 left-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#142F59] border border-[#E5B85C]/50 text-[#E5B85C] shadow-md">
        <Calculator className="h-5 w-5 stroke-[1.75]" />
      </span>
      <span className="absolute bottom-2 right-6 flex h-11 w-11 items-center justify-center rounded-full bg-[#142F59] border border-[#E5B85C]/50 text-[#A8C4FF] shadow-md">
        <SearchCheck className="h-5 w-5 stroke-[1.75]" />
      </span>
    </div>
  );
}

function CompareIllustration() {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-52 w-52 sm:h-60 sm:w-60 items-center justify-center select-none"
    >
      <div className="absolute inset-3 rounded-full border border-dashed border-[#B98B42]/45" />
      <div className="flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full bg-[#FFF5E5] border-2 border-[#B98B42]/70 shadow-sm">
        <Scale className="h-12 w-12 sm:h-14 sm:w-14 text-[#2851BD] stroke-[1.5]" />
      </div>
      <span className="absolute top-2 left-6 flex h-11 w-11 items-center justify-center rounded-full bg-white border border-[#B98B42]/50 text-[#2851BD] shadow-xs">
        <GitCompareArrows className="h-5 w-5 stroke-[1.75]" />
      </span>
      <span className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white border border-[#B98B42]/50 text-[#102445] shadow-xs">
        <Landmark className="h-5 w-5 stroke-[1.75]" />
      </span>
      <span className="absolute bottom-4 left-4 flex h-11 w-11 items-center justify-center rounded-full bg-white border border-[#B98B42]/50 text-[#B98B42] shadow-xs">
        <ClipboardCheck className="h-5 w-5 stroke-[1.75]" />
      </span>
      <span className="absolute bottom-2 right-6 flex h-11 w-11 items-center justify-center rounded-full bg-white border border-[#B98B42]/50 text-[#2851BD] shadow-xs">
        <ChartBar className="h-5 w-5 stroke-[1.75]" />
      </span>
    </div>
  );
}

export function HomePredictorCompare() {
  return (
    <section className="relative overflow-hidden bg-[#102445] border-b border-[#B98B42]/25">
      {/* Upper Band: College Predictor (Deep Royal Navy) */}
      <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8 lg:pt-12 lg:pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-8 items-center">
          <div className="space-y-3 min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#142F59] border border-[#E5B85C]/35 px-3.5 py-1 text-xs font-semibold text-[#E5B85C]">
              <Calculator className="h-3.5 w-3.5" />
              Rank &amp; Score Intelligence
            </span>
            <h2 className="font-[family-name:var(--font-home-heading)] text-[clamp(1.75rem,2.6vw,2.35rem)] font-bold text-white leading-tight">
              Find Your Ideal College
            </h2>
            <p className="text-sm sm:text-base text-[#A8C4FF] leading-relaxed max-w-md">
              Get personalized college recommendations based on your entrance exam rank, score, category, and state preferences.
            </p>
            <div className="pt-2">
              <Link
                href="/predictors"
                className="group inline-flex items-center gap-2 h-11 rounded-full bg-[#E5B85C] px-6 text-sm font-semibold text-[#102445] shadow-sm hover:bg-[#d6a748] transition-colors"
              >
                <span>Try College Predictor</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          <div className="flex items-center justify-center lg:justify-end">
            <div className="relative p-2 edu-float-slow">
              <PredictorIllustration />
            </div>
          </div>
        </div>
      </div>

      {/* Continuous Curved Wave Divider with Golden Edge */}
      <div className="relative w-full overflow-hidden leading-none">
        <svg
          viewBox="0 0 1440 90"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-12 sm:h-16 lg:h-20 block"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 70 C 380 10, 960 95, 1440 15 L 1440 90 L 0 90 Z"
            fill="#FAF6ED"
          />
          <path
            d="M0 70 C 380 10, 960 95, 1440 15"
            stroke="#E5B85C"
            strokeWidth="3"
            fill="none"
          />
        </svg>
      </div>

      {/* Lower Band: Compare Colleges (Warm Cream) */}
      <div className="relative bg-[#FAF6ED]">
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute bottom-0 right-0 w-48 h-24 bg-[#102445] rounded-tl-[100%] border-t-2 border-[#E5B85C]"
        />
        <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-10 lg:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-8 items-center">
            <div className="order-2 lg:order-1 flex items-center justify-center lg:justify-start">
              <div className="relative p-2 edu-float-slow">
                <CompareIllustration />
              </div>
            </div>

            <div className="order-1 lg:order-2 space-y-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2851BD]/10 border border-[#2851BD]/20 px-3.5 py-1 text-xs font-semibold text-[#2851BD]">
                <Scale className="h-3.5 w-3.5" />
                Side-by-Side Comparison
              </span>
              <h2 className="font-[family-name:var(--font-home-heading)] text-[clamp(1.75rem,2.6vw,2.35rem)] font-bold text-[#102438] leading-tight">
                Compare Before You Decide
              </h2>
              <p className="text-sm sm:text-base text-[#526174] leading-relaxed max-w-md">
                Compare colleges, courses, fees, cutoffs, approvals, and accreditation side-by-side in one place.
              </p>
              <div className="pt-2">
                <Link
                  href="/compare"
                  className="group inline-flex items-center gap-2 h-11 rounded-full bg-[#2851BD] px-6 text-sm font-semibold text-white shadow-sm hover:bg-[#1e3f99] transition-colors"
                >
                  <span>Compare Colleges</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
