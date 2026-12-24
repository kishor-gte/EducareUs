'use client';

import React from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Calculator, Scale } from 'lucide-react';

function PredictorIllustration() {
  const prefersReduced = useReducedMotion();
  return (
    <svg viewBox="0 0 180 130" fill="none" className="w-36 sm:w-44 h-auto shrink-0" aria-hidden="true">
      {/* University Building */}
      <rect x="28" y="48" width="76" height="62" rx="6" fill="#FFFFFF" stroke="#C7D2FE" strokeWidth="1.5" />
      <polygon points="66,24 22,48 110,48" fill="#4338CA" />
      <rect x="40" y="60" width="10" height="36" rx="2" fill="#E0E7FF" />
      <rect x="61" y="60" width="10" height="36" rx="2" fill="#E0E7FF" />
      <rect x="82" y="60" width="10" height="36" rx="2" fill="#E0E7FF" />
      {/* Prediction Bar Chart */}
      <motion.rect
        x="116"
        y="74"
        width="10"
        height="36"
        rx="3"
        fill="#818CF8"
        animate={prefersReduced ? undefined : { scaleY: [0.85, 1, 0.85] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: '121px 110px' }}
      />
      <motion.rect
        x="131"
        y="56"
        width="10"
        height="54"
        rx="3"
        fill="#4338CA"
        animate={prefersReduced ? undefined : { scaleY: [0.9, 1, 0.9] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
        style={{ transformOrigin: '136px 110px' }}
      />
      <motion.rect
        x="146"
        y="40"
        width="10"
        height="70"
        rx="3"
        fill="#F59E0B"
        animate={prefersReduced ? undefined : { scaleY: [0.88, 1, 0.88] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
        style={{ transformOrigin: '151px 110px' }}
      />
      {/* Magnifying Glass */}
      <motion.g
        animate={prefersReduced ? undefined : { y: [0, -4, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <circle cx="132" cy="36" r="14" fill="#EEF2FF" stroke="#4338CA" strokeWidth="2.5" />
        <line x1="142" y1="46" x2="152" y2="56" stroke="#4338CA" strokeWidth="3" strokeLinecap="round" />
      </motion.g>
    </svg>
  );
}

function CompareIllustration() {
  const prefersReduced = useReducedMotion();
  return (
    <svg viewBox="0 0 180 130" fill="none" className="w-36 sm:w-44 h-auto shrink-0" aria-hidden="true">
      {/* Left Comparison Card */}
      <motion.g
        animate={prefersReduced ? undefined : { y: [0, -3, 0] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <rect x="18" y="28" width="64" height="82" rx="8" fill="#FFFFFF" stroke="#99F6E4" strokeWidth="1.5" />
        <rect x="28" y="40" width="44" height="10" rx="3" fill="#2851BD" />
        <rect x="28" y="58" width="36" height="6" rx="2" fill="#CCFBF1" />
        <rect x="28" y="70" width="44" height="6" rx="2" fill="#E2E8F0" />
        <circle cx="34" cy="92" r="7" fill="#2851BD" />
        <path d="M31 92L33 94L37 90" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </motion.g>

      {/* Right Comparison Card */}
      <motion.g
        animate={prefersReduced ? undefined : { y: [0, -3, 0] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
      >
        <rect x="98" y="28" width="64" height="82" rx="8" fill="#FFFFFF" stroke="#99F6E4" strokeWidth="1.5" />
        <rect x="108" y="40" width="44" height="10" rx="3" fill="#17213C" />
        <rect x="108" y="58" width="36" height="6" rx="2" fill="#E2E8F0" />
        <rect x="108" y="70" width="44" height="6" rx="2" fill="#CCFBF1" />
        <circle cx="114" cy="92" r="7" fill="#2851BD" />
        <path d="M111 92L113 94L117 90" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </motion.g>

      {/* Center VS Badge */}
      <circle cx="90" cy="68" r="11" fill="#F59E0B" />
      <text x="90" y="72" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="800">
        VS
      </text>
    </svg>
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
