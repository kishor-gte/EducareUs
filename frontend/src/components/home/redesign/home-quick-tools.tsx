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
  Sparkles,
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
    color: 'bg-[#FFFBEB] text-[#D97706]',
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
    color: 'bg-[#FFFBEB] text-[#D97706]',
  },
];

function QuickToolsIllustration() {
  return (
    <svg
      viewBox="0 0 260 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto max-w-[220px] select-none shrink-0"
      aria-hidden="true"
    >
      <path
        d="M20 110C45 45 120 20 200 40C235 48 250 85 235 115C220 135 55 135 20 110Z"
        fill="#EEEDFF"
      />
      {/* Leaves */}
      <path d="M42 98C34 82 42 66 56 62C58 78 52 92 42 98Z" fill="#0D9488" fillOpacity="0.25" />
      <path d="M212 92C222 78 216 62 204 58C200 72 204 86 212 92Z" fill="#0D9488" fillOpacity="0.25" />

      {/* Checklist */}
      <rect x="82" y="28" width="96" height="84" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
      <rect x="96" y="44" width="12" height="12" rx="3" fill="#E8F7F2" stroke="#0D9488" strokeWidth="1.5" />
      <path d="M99 50L101.5 52.5L105 48" stroke="#0D9488" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="114" y="47" width="48" height="6" rx="3" fill="#4338CA" />

      <rect x="96" y="64" width="12" height="12" rx="3" fill="#E8F7F2" stroke="#0D9488" strokeWidth="1.5" />
      <path d="M99 70L101.5 72.5L105 68" stroke="#0D9488" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="114" y="67" width="40" height="6" rx="3" fill="#CBD5E1" />

      <rect x="96" y="84" width="12" height="12" rx="3" fill="#FFF4DC" stroke="#F59E0B" strokeWidth="1.5" />
      <rect x="114" y="87" width="44" height="6" rx="3" fill="#E2E8F0" />

      {/* Graduation Cap */}
      <g transform="translate(158, 16) rotate(10)">
        <path d="M22 0L44 10L22 20L0 10L22 0Z" fill="#17213C" />
        <path d="M10 14V23C10 26 15.5 28.5 22 28.5C28.5 28.5 34 26 34 23V14L22 20L10 14Z" fill="#4338CA" />
        <line x1="40" y1="12" x2="40" y2="25" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
      </g>

      {/* Stacked Books */}
      <g transform="translate(36, 86)">
        <rect x="0" y="18" width="44" height="9" rx="3" fill="#0D9488" />
        <rect x="4" y="9" width="38" height="9" rx="3" fill="#4338CA" />
        <rect x="8" y="0" width="32" height="9" rx="3" fill="#F59E0B" />
      </g>
    </svg>
  );
}

export function HomeQuickTools() {
  return (
    <section className="py-12 bg-gradient-to-b from-[#F5F3FF]/70 via-[#F8FAFC] to-[#F5F7FC] border-b border-[#E2E8F0]">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-14 space-y-7">
        {/* Heading + Illustration */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] border border-[#4338CA]/20 px-3 py-1 text-xs font-semibold text-[#4338CA]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Your Education, Simplified</span>
            </div>
            <h2 className="font-[family-name:var(--font-home-heading)] text-2xl sm:text-3xl font-bold tracking-tight text-[#17213C]">
              Everything You Need to{' '}
              <span className="text-[#4338CA]">Plan Your Future.</span>
            </h2>
            <p className="text-sm sm:text-base text-[#64748B]">
              Powerful discovery and admission tools for every step of your
              academic journey.
            </p>
          </div>

          <div className="hidden sm:flex items-center justify-end">
            <QuickToolsIllustration />
          </div>
        </div>

        {/* Connected Horizontal Feature Strip */}
        <div className="rounded-2xl border border-[#E2E8F0] bg-white shadow-sm overflow-x-auto">
          <div className="flex flex-row divide-x divide-[#E2E8F0] min-w-max lg:min-w-0">
            {QUICK_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.title}
                  href={tool.href}
                  className="group flex-1 min-w-[200px] lg:min-w-0 p-5 flex flex-col justify-between gap-4 hover:bg-[#F5F3FF]/50 transition-colors"
                >
                  <div className="space-y-3">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${tool.color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-[#17213C] group-hover:text-[#4338CA] transition-colors">
                        {tool.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#64748B] leading-relaxed">
                        {tool.desc}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#4338CA]">
                    <span>Open</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
