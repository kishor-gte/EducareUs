import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Headphones } from 'lucide-react';

const COUNSELLING_BENEFITS = [
  'One-to-one personalized counselling',
  'College & course selection support',
  'Admission process & cutoff guidance',
  'Structured career roadmap from Class 10 onwards',
];

export function HomeCounselling() {
  return (
    <section className="py-12 bg-white border-y border-[#E2E8F0]">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-3xl border border-[#E2E8F0] bg-[#F5F7FC] p-6 sm:p-10">
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-md">
              <Image
                src="/images/guidance-counselor.jpg"
                alt="EducareUs admission counselor guiding a student"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3.5 py-1 text-xs font-semibold text-[#4338CA]">
              <Headphones className="h-3.5 w-3.5 text-[#0D9488]" />
              Admission Counselling
            </span>

            <h2 className="font-[family-name:var(--font-home-heading)] text-2xl sm:text-4xl font-bold tracking-tight text-[#17213C]">
              Get Expert Admission Guidance
            </h2>

            <p className="text-sm sm:text-base text-[#64748B] leading-relaxed max-w-2xl">
              Connect with experienced counselors for personalized college, course, entrance exam, and admission guidance tailored to your academic profile.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {COUNSELLING_BENEFITS.map((benefit) => (
                <div key={benefit} className="flex items-center gap-2.5 text-sm font-medium text-[#17213C]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" />
                  <span>{benefit}</span>
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/student/messages"
                className="inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#D97706] transition-colors"
              >
                <span>Talk to a Counselor</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/student/packages"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3 text-sm font-semibold text-[#17213C] hover:border-[#4338CA]/40 hover:text-[#4338CA] transition-colors"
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
