import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  Calculator,
  Calendar,
  Scale,
} from 'lucide-react';

const QUICK_TOOLS = [
  {
    title: 'Find Colleges',
    desc: 'Search & explore top colleges across India',
    href: '/colleges',
    icon: Building2,
    color: 'bg-[#EEF2FF] text-[#4338CA]',
  },
  {
    title: 'Explore Courses',
    desc: 'Discover courses, streams & career paths',
    href: '/courses',
    icon: BookOpen,
    color: 'bg-[#F0FDFA] text-[#0D9488]',
  },
  {
    title: 'College Predictor',
    desc: 'Find colleges based on your rank or score',
    href: '/predictors',
    icon: Calculator,
    color: 'bg-[#FFFBEB] text-[#F59E0B]',
  },
  {
    title: 'Compare Colleges',
    desc: 'Side-by-side comparison of colleges & courses',
    href: '/compare',
    icon: Scale,
    color: 'bg-[#EEF2FF] text-[#4338CA]',
  },
  {
    title: 'Exam Calendar',
    desc: 'Check important exam dates & schedules',
    href: '/exam-calendar',
    icon: Calendar,
    color: 'bg-[#F0FDFA] text-[#0D9488]',
  },
  {
    title: 'Check Cutoffs',
    desc: 'Explore past year cutoffs & trends',
    href: '/cutoffs',
    icon: BarChart3,
    color: 'bg-[#FFFBEB] text-[#F59E0B]',
  },
];

export function HomeQuickTools() {
  return (
    <section className="py-10 bg-[#F5F7FC]">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {QUICK_TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.title}
                href={tool.href}
                className="group rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#4338CA]/40 hover:shadow-[0_12px_28px_-10px_rgba(23,33,60,0.12)]"
              >
                <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${tool.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-[family-name:var(--font-home-heading)] text-base font-bold text-[#17213C] group-hover:text-[#4338CA] transition-colors">
                  {tool.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                  {tool.desc}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#4338CA]">
                  <span>Open</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
