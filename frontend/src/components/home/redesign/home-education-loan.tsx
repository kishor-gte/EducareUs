'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeIndianRupee,
  FileCheck,
  Headphones,
  Landmark,
  Percent,
  ShieldCheck,
} from 'lucide-react';
import { homeSerifFont } from '@/components/home/redesign/home-fonts';

const LOAN_BENEFITS = [
  {
    text: 'Eligibility, collateral & co-applicant check',
    icon: ShieldCheck,
  },
  {
    text: 'Tuition, hostel, books & exam expenses covered',
    icon: BadgeIndianRupee,
  },
  {
    text: 'Step-by-step documents & application process',
    icon: FileCheck,
  },
  {
    text: 'Interest rates, moratorium & govt. schemes',
    icon: Percent,
  },
];

const HEADING_WORDS = ['Plan', 'Your', 'Education', 'Loan', 'Smartly'];

export function HomeEducationLoan() {
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      className={`${homeSerifFont.variable} relative overflow-hidden py-10 lg:py-12 bg-[#F3F4F6] border-b border-[#B98B42]/20`}
    >
      {/* Subtle curved gold decorative line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full border border-[#B98B42]/25"
      />

      <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative grid grid-cols-1 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_420px] items-center gap-6 lg:gap-0">
          {/* Left: Crisp White Editorial Content Surface */}
          <div className="relative order-2 lg:order-1 rounded-3xl bg-white text-[#102438] border border-[#B98B42]/35 p-6 sm:p-8 lg:pr-20 lg:pl-10 lg:py-9 shadow-[0_20px_48px_-18px_rgba(16,36,69,0.16)] space-y-5">
            <div className="inline-flex flex-col gap-1.5">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#2851BD]">
                <Landmark className="h-4 w-4 text-[#B98B42]" />
                <span>Education Loan Guidance</span>
              </span>
              <span
                className={`h-0.5 bg-[#E5B85C] transition-all duration-700 ${
                  inView ? 'w-16 opacity-100' : 'w-0 opacity-0'
                }`}
              />
            </div>

            <h2 className="font-[family-name:var(--font-home-serif)] text-[clamp(1.75rem,2.7vw,2.4rem)] font-normal tracking-tight text-[#102445] flex flex-wrap gap-x-2">
              {HEADING_WORDS.map((word, i) => (
                <span
                  key={word}
                  style={{ transitionDelay: `${i * 75}ms` }}
                  className={`inline-block transition-all duration-500 ${
                    inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
                  }`}
                >
                  {word}
                </span>
              ))}
            </h2>

            <p className="text-sm sm:text-base text-[#526174] leading-relaxed max-w-2xl">
              Understand eligibility criteria, required documents, interest rates, moratorium periods, and government education loan schemes to fund your higher studies with confidence.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              {LOAN_BENEFITS.map((benefit, idx) => {
                const Icon = benefit.icon;
                return (
                  <div
                    key={benefit.text}
                    style={{ transitionDelay: `${idx * 75}ms` }}
                    className={`group flex items-center gap-3 text-xs sm:text-sm font-medium text-[#102438] transition-all duration-500 ${
                      inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
                    }`}
                  >
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E8EEFC] border border-[#2851BD]/20 text-[#2851BD] group-hover:scale-110 transition-transform">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span>{benefit.text}</span>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/student/messages"
                className="group inline-flex items-center gap-2 h-11 rounded-xl bg-[#2851BD] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#173A83] transition-colors"
              >
                <span>Explore Loan Guide</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/student/messages"
                className="inline-flex items-center gap-2 h-11 rounded-xl bg-[#E5B85C] px-5 text-sm font-semibold text-[#102445] shadow-sm hover:bg-[#d6a748] transition-colors"
              >
                <Headphones className="h-4 w-4 text-[#102445]" />
                <span>Talk to a Counselor</span>
              </Link>
            </div>
          </div>

          {/* Right: Overlapping Visual Stack with Navy Backdrop */}
          <div className="relative order-1 lg:order-2 z-10 lg:-ml-12">
            <div
              aria-hidden="true"
              className="hidden sm:block absolute -top-4 -right-4 -bottom-4 left-10 rounded-3xl bg-[#102445] -z-10"
            />
            <div
              className={`relative h-[240px] sm:h-[275px] w-full overflow-hidden rounded-tr-[28px] rounded-bl-[28px] rounded-tl-xl rounded-br-xl border-2 border-[#E5B85C] bg-[#102445] shadow-lg transition-all duration-700 ${
                inView ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-6'
              }`}
            >
              <Image
                src="/images/education-loan-banner.jpg"
                alt="Student reviewing education loan options and repayment plans"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 420px"
              />
            </div>

            {/* Secondary inset image for richer visual context */}
            <div
              className={`hidden sm:flex items-center gap-2.5 absolute -bottom-5 left-3 lg:-left-6 rounded-2xl border border-[#E5B85C]/80 bg-[#102445]/95 p-2 pr-3.5 shadow-lg backdrop-blur-sm transition-all duration-700 delay-150 ${
                inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
              }`}
            >
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#E5B85C]/50">
                <Image
                  src="/images/campus-india.jpg"
                  alt="Indian university campus covered by education loans"
                  fill
                  className="object-cover"
                  sizes="48px"
                />
              </div>
              <div className="leading-tight">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#E5B85C]">
                  India &amp; Study Abroad
                </p>
                <p className="text-xs font-medium text-white">
                  Tuition, Hostel &amp; Fees
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
