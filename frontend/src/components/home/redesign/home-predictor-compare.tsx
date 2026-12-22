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
        <rect x="28" y="40" width="44" height="10" rx="3" fill="#0D9488" />
        <rect x="28" y="58" width="36" height="6" rx="2" fill="#CCFBF1" />
        <rect x="28" y="70" width="44" height="6" rx="2" fill="#E2E8F0" />
        <circle cx="34" cy="92" r="7" fill="#0D9488" />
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
        <circle cx="114" cy="92" r="7" fill="#0D9488" />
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
    <section className="py-12 lg:py-16 bg-[#F8FAFC]">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* College Predictor Banner */}
          <div className="relative overflow-hidden rounded-3xl border border-[#4338CA]/15 bg-gradient-to-br from-[#EEF2FF] via-white to-[#EDE9FE]/50 p-7 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4338CA]/10 px-3 py-1 text-xs font-semibold text-[#4338CA]">
                <Calculator className="h-3.5 w-3.5" />
                Rank &amp; Score Intelligence
              </span>
              <h2 className="font-[family-name:var(--font-home-heading)] text-2xl sm:text-3xl font-bold text-[#17213C]">
                Find Your Ideal College
              </h2>
              <p className="text-sm text-[#64748B] leading-relaxed max-w-md">
                Get personalized college recommendations based on your entrance exam rank, score, category, and state preferences.
              </p>
              <div className="pt-2">
                <Link
                  href="/predictors"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#4338CA] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#3730A3] transition-colors"
                >
                  <span>Try College Predictor</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <PredictorIllustration />
          </div>

          {/* Compare Colleges Banner */}
          <div className="relative overflow-hidden rounded-3xl border border-[#0D9488]/20 bg-gradient-to-br from-[#F0FDFA] via-white to-[#EEF2FF]/40 p-7 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D9488]/10 px-3 py-1 text-xs font-semibold text-[#0D9488]">
                <Scale className="h-3.5 w-3.5" />
                Side-by-Side Comparison
              </span>
              <h2 className="font-[family-name:var(--font-home-heading)] text-2xl sm:text-3xl font-bold text-[#17213C]">
                Compare Before You Decide
              </h2>
              <p className="text-sm text-[#64748B] leading-relaxed max-w-md">
                Compare colleges, courses, fees, cutoffs, approvals, and accreditation side-by-side in one place.
              </p>
              <div className="pt-2">
                <Link
                  href="/compare"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#0F766E] transition-colors"
                >
                  <span>Compare Colleges</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <CompareIllustration />
          </div>
        </div>
      </div>
    </section>
  );
}
