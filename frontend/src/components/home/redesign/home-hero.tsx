'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { HomeHeroCarousel } from '@/components/home/redesign/home-hero-carousel';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  Building2,
  ClipboardCheck,
  GraduationCap,
  Headphones,
  Landmark,
  Search,
  Sparkles,
} from 'lucide-react';

type SearchTab = 'all' | 'colleges' | 'universities' | 'courses' | 'exams';

const SEARCH_TABS: Array<{ id: SearchTab; label: string; route: string; placeholder: string }> = [
  { id: 'all', label: 'All', route: '/colleges', placeholder: 'Search for colleges, courses, exams, or universities...' },
  { id: 'colleges', label: 'Colleges', route: '/colleges', placeholder: 'Search verified colleges or cities...' },
  { id: 'universities', label: 'Universities', route: '/universities', placeholder: 'Search central, state or deemed universities...' },
  { id: 'courses', label: 'Courses', route: '/courses', placeholder: 'Search MBBS, B.Tech, MBA, B.Sc...' },
  { id: 'exams', label: 'Exams', route: '/exams', placeholder: 'Search JEE, NEET, KCET, CUET, CAT...' },
];

const POPULAR_SEARCHES = [
  { label: 'Engineering Colleges', href: '/colleges?search=Engineering' },
  { label: 'NEET', href: '/exams?search=NEET' },
  { label: 'MBA', href: '/courses?search=MBA' },
  { label: 'B.Sc', href: '/courses?search=B.Sc' },
  { label: 'KCET', href: '/exams?search=KCET' },
  { label: 'CUET', href: '/exams?search=CUET' },
];

export function HomeHero() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<SearchTab>('all');
  const [query, setQuery] = useState('');

  const currentTab = SEARCH_TABS.find((t) => t.id === activeTab) ?? SEARCH_TABS[0];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push(currentTab.route);
      return;
    }
    router.push(`${currentTab.route}?search=${encodeURIComponent(trimmed)}`);
  };

  return (
    <section
      className="relative overflow-hidden border-b border-[#173A83] bg-[#102445] text-white"
      style={{
        backgroundImage:
          'radial-gradient(circle at 12% 20%, rgba(40, 81, 189, 0.28), transparent 45%), radial-gradient(circle at 88% 80%, rgba(229, 184, 92, 0.12), transparent 42%), linear-gradient(135deg, #102445 0%, #142F59 60%, #102445 100%)',
      }}
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-7 sm:py-9 lg:py-12 grid grid-cols-1 lg:grid-cols-[54fr_46fr] gap-6 lg:gap-8 items-center">
        {/* Left: Copy + Global Search */}
        <div className="space-y-4 sm:space-y-5 min-w-0 edu-fade-up">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E5B85C]/40 bg-[#142F49]/90 px-3.5 py-1.5 text-xs sm:text-[13px] font-semibold text-[#E5B85C]">
            <Sparkles className="h-3.5 w-3.5 text-[#E5B85C] shrink-0" />
            <span>India&apos;s Education Discovery &amp; Admission Platform</span>
          </div>

          <h1 className="font-[family-name:var(--font-home-heading)] text-[clamp(1.65rem,3.3vw,3.35rem)] font-extrabold tracking-tight leading-[1.12] text-white">
            Discover the Right Education.{' '}
            <span className="block mt-1 text-[#E5B85C]">Build the Right Future.</span>
          </h1>

          <p className="text-[clamp(0.875rem,1.1vw,1.0625rem)] text-[#D5E1EC] max-w-[620px] leading-relaxed">
            Explore colleges, universities, courses, entrance exams and personalized admission guidance across India.
          </p>

          {/* Search Box */}
          <div className="rounded-2xl border border-white/15 focus-within:border-[#E5B85C] bg-white p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.28)] transition-all">
            <div className="flex flex-wrap gap-1.5 pb-2.5 border-b border-[#E7D5B3]/60">
              {SEARCH_TABS.map((tab) => {
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? 'bg-[#E8EEFC] text-[#2851BD] ring-1 ring-[#2851BD]/25'
                        : 'text-[#526174] hover:text-[#102438] hover:bg-[#FAF6ED]'
                    }`}
                  >
                    {tab.id === 'colleges' && <Building2 className="h-3.5 w-3.5" />}
                    {tab.id === 'universities' && <GraduationCap className="h-3.5 w-3.5" />}
                    {tab.id === 'courses' && <BookOpen className="h-3.5 w-3.5" />}
                    {tab.id === 'exams' && <ClipboardCheck className="h-3.5 w-3.5" />}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSearch} className="mt-2.5 flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#526174]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={currentTab.placeholder}
                  aria-label="Global education search"
                  className="w-full rounded-xl bg-[#FAF6ED] py-2.5 pl-9 pr-3 text-sm text-[#102438] placeholder:text-[#526174] focus:outline-none focus:ring-2 focus:ring-[#2851BD]/30"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2851BD] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#173A83] transition-colors shrink-0 shadow-sm"
              >
                <Search className="h-4 w-4" />
                <span className="hidden sm:inline">Search</span>
              </button>
            </form>
          </div>

          {/* Popular Searches */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[#D5E1EC]/80">Popular Searches:</span>
            {POPULAR_SEARCHES.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-full border border-white/15 bg-[#142F49]/80 px-3 py-1 font-medium text-[#D5E1EC] hover:border-[#E5B85C] hover:bg-[#2851BD]/40 hover:text-white transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
            <Link
              href="/colleges"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2851BD] px-5 py-3 text-[13px] sm:text-sm font-semibold text-white shadow-sm hover:bg-[#173A83] transition-all"
            >
              <span>Explore Colleges</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/student/messages"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#E5B85C] px-5 py-3 text-[13px] sm:text-sm font-semibold text-[#102445] hover:bg-[#d6a748] transition-all shadow-sm"
            >
              <Headphones className="h-4 w-4 text-[#102445]" />
              <span>Talk to a Counselor</span>
            </Link>
            <Link
              href="/student/messages"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5B85C]/60 bg-[#142F49]/80 px-5 py-3 text-[13px] sm:text-sm font-semibold text-white hover:border-[#E5B85C] hover:bg-[#173A83] transition-all shadow-sm"
            >
              <Landmark className="h-4 w-4 text-[#E5B85C]" />
              <span>Education Loan Info</span>
            </Link>
          </div>
        </div>

        {/* Right: Educational Image Carousel */}
        <div className="w-full min-w-0">
          <HomeHeroCarousel />
        </div>
      </div>
    </section>
  );
}
