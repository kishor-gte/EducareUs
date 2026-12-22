'use client';

import React from 'react';
import { GraduationCap, Headphones, Scale, Search } from 'lucide-react';
import { MotionSection, StaggerGrid, StaggerItem } from '@/components/ui/motion-section';

const STEPS = [
  {
    step: '01',
    title: 'Discover',
    desc: 'Explore verified colleges, universities, courses, and entrance exams.',
    icon: Search,
  },
  {
    step: '02',
    title: 'Compare',
    desc: 'Evaluate and shortlist your best options side-by-side.',
    icon: Scale,
  },
  {
    step: '03',
    title: 'Get Guidance',
    desc: 'Connect with expert counselors for personalized admission clarity.',
    icon: Headphones,
  },
  {
    step: '04',
    title: 'Start Your Journey',
    desc: 'Make an informed admission decision with confidence.',
    icon: GraduationCap,
  },
];

export function HomeHowItWorks() {
  return (
    <MotionSection className="py-12 lg:py-16 bg-[#F8FAFC]">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-14">
        <div className="max-w-2xl mb-10">
          <h2 className="font-[family-name:var(--font-home-heading)] text-2xl sm:text-3xl font-bold tracking-tight text-[#17213C]">
            How EducareUs Works
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-[#64748B]">
            A simple 4-step process to help you make the right admission decision.
          </p>
        </div>

        <div className="relative">
          {/* Desktop Horizontal Connecting Line */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-11 left-[12%] right-[12%] h-0.5 bg-gradient-to-r from-[#4338CA]/30 via-[#0D9488]/40 to-[#F59E0B]/40"
          />

          <StaggerGrid className="grid grid-cols-1 lg:grid-cols-4 gap-6 relative z-10">
            {STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <StaggerItem key={item.step}>
                  <div className="relative flex lg:flex-col items-start gap-4 lg:gap-0 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#4338CA]/30 hover:shadow-md h-full">
                    <div className="flex items-center justify-between lg:w-full shrink-0">
                      <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA] ring-4 ring-white">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="hidden lg:inline-block font-[family-name:var(--font-home-heading)] text-xs font-extrabold tracking-widest text-[#0D9488]">
                        STEP {item.step}
                      </span>
                    </div>
                    <div className="lg:mt-5">
                      <span className="lg:hidden inline-block font-[family-name:var(--font-home-heading)] text-[11px] font-extrabold tracking-widest text-[#0D9488] mb-1">
                        STEP {item.step}
                      </span>
                      <h3 className="font-[family-name:var(--font-home-heading)] text-lg font-bold text-[#17213C]">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#64748B]">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </div>
      </div>
    </MotionSection>
  );
}
