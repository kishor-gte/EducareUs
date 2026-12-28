'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Compass,
  FileCheck,
  GraduationCap,
  Headphones,
} from 'lucide-react';
import { homeSerifFont } from '@/components/home/redesign/home-fonts';

const COUNSELLING_BENEFITS = [
  {
    text: 'One-to-one personalized counselling',
    icon: Headphones,
  },
  {
    text: 'College & course selection support',
    icon: GraduationCap,
  },
  {
    text: 'Admission process & cutoff guidance',
    icon: FileCheck,
  },
  {
    text: 'Structured career roadmap from Class 10 onwards',
    icon: Compass,
  },
];

const HEADING_WORDS = ['Get', 'Expert', 'Admission', 'Guidance'];

export function HomeCounselling() {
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
      className={`${homeSerifFont.variable} relative overflow-hidden py-10 lg:py-12 bg-[#FAF6ED] border-y border-[#B98B42]/25`}
    >
      {/* Subtle curved gold decorative lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full border border-[#B98B42]/25"
      />

      <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative grid grid-cols-1 lg:grid-cols-[360px_1fr] xl:grid-cols-[400px_1fr] items-center gap-6 lg:gap-0">
          {/* Left: Overlapping Photograph with Royal-Blue Backdrop */}
          <div className="relative z-10 lg:-mr-12">
            <div
              aria-hidden="true"
              className="hidden sm:block absolute -top-4 -left-4 -bottom-4 right-10 rounded-3xl bg-[#2851BD] -z-10"
            />
            <div
              className={`relative h-[240px] sm:h-[275px] w-full overflow-hidden rounded-tl-[28px] rounded-br-[28px] rounded-tr-xl rounded-bl-xl border-2 border-[#E5B85C] bg-[#102445] shadow-lg transition-all duration-700 ${
                inView ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-6'
              }`}
            >
              <Image
                src="/images/guidance-counselor.jpg"
                alt="EducarrUs admission counselor guiding a student"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 400px"
              />
            </div>
          </div>

          {/* Right: Deep Royal-Navy Editorial Content Surface */}
          <div className="relative rounded-3xl bg-[#102445] text-white border border-[#E5B85C]/35 p-6 sm:p-8 lg:pl-20 lg:pr-10 lg:py-9 shadow-[0_20px_48px_-18px_rgba(16,36,69,0.4)] space-y-5">
            <div className="inline-flex flex-col gap-1.5">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#E5B85C]">
                <Headphones className="h-4 w-4" />
                <span>Admission Counselling</span>
              </span>
              <span
                className={`h-0.5 bg-[#E5B85C] transition-all duration-700 ${
                  inView ? 'w-16 opacity-100' : 'w-0 opacity-0'
                }`}
              />
            </div>

            <h2 className="font-[family-name:var(--font-home-serif)] text-[clamp(1.75rem,2.7vw,2.4rem)] font-normal tracking-tight text-white flex flex-wrap gap-x-2">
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

            <p className="text-sm sm:text-base text-[#D5DDEB] leading-relaxed max-w-2xl">
              Connect with experienced counselors for personalized college, course, entrance exam, and admission guidance tailored to your academic profile.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              {COUNSELLING_BENEFITS.map((benefit, idx) => {
                const Icon = benefit.icon;
                return (
                  <div
                    key={benefit.text}
                    style={{ transitionDelay: `${idx * 75}ms` }}
                    className={`group flex items-center gap-3 text-xs sm:text-sm font-medium text-[#FFF5E5] transition-all duration-500 ${
                      inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
                    }`}
                  >
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#173A83] border border-[#E5B85C]/40 text-[#E5B85C] group-hover:scale-110 transition-transform">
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
                className="group inline-flex items-center gap-2 h-11 rounded-xl bg-[#E5B85C] px-5 text-sm font-semibold text-[#102445] shadow-sm hover:bg-[#d6a748] transition-colors"
              >
                <span>Talk to a Counselor</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/student/packages"
                className="inline-flex items-center gap-2 h-11 rounded-xl border border-white/30 bg-[#173A83]/60 px-5 text-sm font-semibold text-white hover:border-[#E5B85C] hover:bg-[#173A83] transition-colors"
              >
                <span>View Counselling Packages</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
