'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  GraduationCap,
  Headphones,
  Landmark,
  MapPin,
  Scale,
  Search,
  Sparkles,
} from 'lucide-react';
import { homeSerifFont } from '@/components/home/redesign/home-fonts';

const STEPS = [
  {
    step: '01',
    title: 'Discover',
    desc: 'Explore verified colleges, universities, courses, and entrance exams.',
    primaryIcon: Landmark,
    secondaryIcon: Search,
    accentIcon: BookOpen,
  },
  {
    step: '02',
    title: 'Compare',
    desc: 'Evaluate and shortlist your best options side-by-side.',
    primaryIcon: Scale,
    secondaryIcon: BookOpen,
    accentIcon: Sparkles,
  },
  {
    step: '03',
    title: 'Get Guidance',
    desc: 'Connect with expert counselors for personalized admission clarity.',
    primaryIcon: Headphones,
    secondaryIcon: Compass,
    accentIcon: Sparkles,
  },
  {
    step: '04',
    title: 'Start Your Journey',
    desc: 'Make an informed admission decision with confidence.',
    primaryIcon: GraduationCap,
    secondaryIcon: BookOpen,
    accentIcon: Sparkles,
  },
];

const HEADING_WORDS = ['How', 'EducarrUs', 'Works'];

export function HomeHowItWorks() {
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
      className={`${homeSerifFont.variable} relative overflow-hidden py-10 lg:py-12 bg-[#FAF6ED] border-b border-[#B98B42]/25`}
    >
      <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Centered Header */}
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-10 lg:mb-12">
          <h2 className="font-[family-name:var(--font-home-serif)] text-[clamp(1.75rem,2.8vw,2.45rem)] font-normal tracking-tight text-[#102445] flex flex-wrap justify-center gap-x-2">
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
          <div className="flex items-center justify-center gap-2">
            <span className="h-px w-10 bg-[#B98B42]/60" />
            <span className="h-2 w-2 rotate-45 bg-[#E5B85C]" />
            <span className="h-px w-10 bg-[#B98B42]/60" />
          </div>
          <p className="text-sm sm:text-base text-[#526174]">
            A simple 4-step process to help you make the right admission decision.
          </p>
        </div>

        {/* Desktop Ribbon Journey Map */}
        <div className="relative">
          {/* Flowing Royal-Blue Ribbon with Golden Edge (Desktop) */}
          <svg
            viewBox="0 0 1200 120"
            fill="none"
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute top-1/2 left-0 w-full h-24 -translate-y-1/2 z-0"
            preserveAspectRatio="none"
          >
            <path
              d="M 20 75 C 220 115, 360 25, 600 65 C 840 105, 980 20, 1180 45"
              stroke="#2851BD"
              strokeWidth="16"
              strokeLinecap="round"
              strokeDasharray="1400"
              strokeDashoffset={inView ? 0 : 1400}
              style={{ transition: 'stroke-dashoffset 1.2s ease-out' }}
            />
            <path
              d="M 20 75 C 220 115, 360 25, 600 65 C 840 105, 980 20, 1180 45"
              stroke="#E5B85C"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="1400"
              strokeDashoffset={inView ? 0 : 1400}
              style={{ transition: 'stroke-dashoffset 1.3s ease-out' }}
            />
          </svg>

          {/* Milestones Grid */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-6">
            {STEPS.map((item, idx) => {
              const PrimaryIcon = item.primaryIcon;
              const SecondaryIcon = item.secondaryIcon;
              const isReversed = idx % 2 === 1;

              return (
                <div
                  key={item.step}
                  style={{ transitionDelay: `${idx * 100}ms` }}
                  className={`group flex flex-col items-center text-center gap-4 transition-all duration-500 ${
                    inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                  }`}
                >
                  {/* Text Block (Top on odd index? No: Top on 01 & 03, Bottom on 02 & 04 on desktop) */}
                  <div
                    className={`space-y-1.5 ${
                      isReversed ? 'lg:order-3' : 'lg:order-1'
                    }`}
                  >
                    <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-widest uppercase text-[#B98B42]">
                      <span className="h-px w-4 bg-[#B98B42]/60" />
                      <span>STEP {item.step}</span>
                      <span className="h-px w-4 bg-[#B98B42]/60" />
                    </div>
                    <h3 className="font-[family-name:var(--font-home-serif)] text-xl font-normal text-[#102445] group-hover:text-[#2851BD] transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#526174] leading-relaxed max-w-[230px] mx-auto">
                      {item.desc}
                    </p>
                  </div>

                  {/* Golden Location Marker */}
                  <div className="lg:order-2 relative flex items-center justify-center">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FFF5E5] border-2 border-[#E5B85C] text-[#B98B42] shadow-sm group-hover:scale-110 transition-transform">
                      <MapPin className="h-4 w-4" />
                    </span>
                  </div>

                  {/* Dimensional Academic Illustration */}
                  <div
                    className={`edu-float-slow flex items-center justify-center ${
                      isReversed ? 'lg:order-1' : 'lg:order-3'
                    }`}
                  >
                    <div className="relative flex h-24 w-32 items-center justify-center rounded-full bg-gradient-to-b from-[#FFF5E5] to-[#F2E8D5] border-2 border-[#E5B85C] shadow-[0_12px_24px_-10px_rgba(16,36,69,0.25)] group-hover:border-[#2851BD] transition-colors">
                      <PrimaryIcon className="h-10 w-10 text-[#2851BD] stroke-[1.6]" />
                      <span className="absolute -bottom-1.5 -right-1.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#102445] border border-[#E5B85C] text-[#E5B85C] shadow-xs">
                        <SecondaryIcon className="h-4 w-4" />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
