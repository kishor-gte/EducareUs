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
    <section className="relative overflow-hidden bg-gradient-to-b from-[#EEF2FF]/70 via-[#F5F7FC] to-[#F5F7FC] border-b border-[#E2E8F0]">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-14 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-[55fr_45fr] gap-8 lg:gap-12 items-center">
        {/* Left: Copy + Global Search */}
        <div className="space-y-6 min-w-0">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#4338CA]/20 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#4338CA] shadow-xs">
            <Sparkles className="h-3.5 w-3.5 text-[#0D9488]" />
            <span>India&apos;s Education Discovery &amp; Admission Platform</span>
          </div>

          <h1 className="font-[family-name:var(--font-home-heading)] text-[clamp(1.875rem,3.2vw,3.75rem)] font-extrabold tracking-tight leading-[1.08] text-[#17213C]">
            Discover the Right{' '}
            <span className="text-[#4338CA]">Education.</span>{' '}
            <span className="block mt-1">Build the Right Future.</span>
          </h1>

          <p className="text-base sm:text-lg text-[#64748B] max-w-2xl leading-relaxed">
            Explore colleges, universities, courses, entrance exams and personalized admission guidance across India.
          </p>

          {/* Search Box */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-[0_12px_32px_-12px_rgba(23,33,60,0.12)]">
            <div className="flex flex-wrap gap-1.5 pb-2.5 border-b border-[#E2E8F0]">
              {SEARCH_TABS.map((tab) => {
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#4338CA] text-white'
                        : 'text-[#64748B] hover:bg-[#F5F7FC] hover:text-[#17213C]'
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
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={currentTab.placeholder}
                  aria-label="Global education search"
                  className="w-full rounded-xl bg-[#F5F7FC] py-2.5 pl-9 pr-3 text-sm text-[#17213C] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4338CA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3730A3] transition-colors shrink-0"
              >
                <Search className="h-4 w-4" />
                <span className="hidden sm:inline">Search</span>
              </button>
            </form>
          </div>

          {/* Popular Searches */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[#64748B]">Popular Searches:</span>
            {POPULAR_SEARCHES.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-full border border-[#E2E8F0] bg-white px-3 py-1 font-medium text-[#17213C] hover:border-[#4338CA]/40 hover:text-[#4338CA] transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>

          {/* CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/colleges"
              className="inline-flex items-center gap-2 rounded-xl bg-[#4338CA] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#3730A3] transition-colors"
            >
              <span>Explore Colleges</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/student/messages"
              className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3 text-sm font-semibold text-[#17213C] hover:border-[#0D9488]/50 hover:text-[#0D9488] transition-colors"
            >
              <Headphones className="h-4 w-4 text-[#0D9488]" />
              <span>Talk to a Counselor</span>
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
