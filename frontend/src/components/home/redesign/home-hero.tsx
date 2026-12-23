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
  Loader2,
  Search,
  Sparkles,
} from 'lucide-react';
import { discoveryService } from '@/services/discovery.service';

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
  const [isSearching, setIsSearching] = useState(false);
  const [noResult, setNoResult] = useState(false);

  const currentTab = SEARCH_TABS.find((t) => t.id === activeTab) ?? SEARCH_TABS[0];

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setNoResult(false);

    if (!trimmed) {
      router.push(currentTab.route);
      return;
    }

    setIsSearching(true);
    try {
      const encoded = encodeURIComponent(trimmed);

      if (activeTab === 'colleges') {
        const res = await discoveryService.listInstitutions({ search: trimmed, limit: 1 });
        if ((res.total ?? res.items.length) > 0) {
          router.push(`/colleges?search=${encoded}`);
        } else {
          setNoResult(true);
        }
        return;
      }

      if (activeTab === 'universities') {
        const res = await discoveryService.listUniversities(trimmed);
        if (res.length > 0) {
          router.push(`/universities?search=${encoded}`);
        } else {
          setNoResult(true);
        }
        return;
      }

      if (activeTab === 'courses') {
        const res = await discoveryService.listProgrammes({ search: trimmed, limit: 1 });
        if ((res.total ?? res.items.length) > 0) {
          router.push(`/courses?search=${encoded}`);
        } else {
          setNoResult(true);
        }
        return;
      }

      if (activeTab === 'exams') {
        const res = await discoveryService.listExaminations({ search: trimmed, limit: 1 });
        if ((res.total ?? res.items.length) > 0) {
          router.push(`/exams?search=${encoded}`);
        } else {
          setNoResult(true);
        }
        return;
      }

      // 'all' tab: search across colleges, universities, courses, and exams in parallel
      const [collegesRes, universitiesRes, coursesRes, examsRes] = await Promise.all([
        discoveryService.listInstitutions({ search: trimmed, limit: 1 }).catch(() => null),
        discoveryService.listUniversities(trimmed).catch(() => []),
        discoveryService.listProgrammes({ search: trimmed, limit: 1 }).catch(() => null),
        discoveryService.listExaminations({ search: trimmed, limit: 1 }).catch(() => null),
      ]);

      if ((collegesRes?.total ?? collegesRes?.items.length ?? 0) > 0) {
        router.push(`/colleges?search=${encoded}`);
      } else if (universitiesRes.length > 0) {
        router.push(`/universities?search=${encoded}`);
      } else if ((coursesRes?.total ?? coursesRes?.items.length ?? 0) > 0) {
        router.push(`/courses?search=${encoded}`);
      } else if ((examsRes?.total ?? examsRes?.items.length ?? 0) > 0) {
        router.push(`/exams?search=${encoded}`);
      } else {
        setNoResult(true);
      }
    } catch {
      setNoResult(true);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <section
      className="relative overflow-hidden border-b border-[#D3DEF0]"
      style={{
        background: 'linear-gradient(135deg, #E8F0FF 0%, #DCE7FF 50%, #C5D8FF 100%)',
      }}
    >
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-14 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-[55fr_45fr] gap-8 lg:gap-12 items-center">
        {/* Left: Copy + Global Search */}
        <div className="space-y-6 min-w-0 max-w-[860px]">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#2455D6]/25 bg-white/90 px-3.5 py-1.5 text-[13px] font-semibold text-[#2455D6]">
            <Sparkles className="h-3.5 w-3.5 text-[#FFD166]" />
            <span>India&apos;s Education Discovery &amp; Admission Platform</span>
          </div>

          <h1 className="font-[family-name:var(--font-home-heading)] text-[clamp(1.875rem,3.2vw,3.5rem)] font-extrabold tracking-tight leading-[1.15] text-[#14254C]">
            Discover the Right Education.{' '}
            <span className="block mt-1 text-[#2455D6]">Build the Right Future.</span>
          </h1>

          <p className="text-base sm:text-[18px] text-[#475569] max-w-[640px] leading-relaxed">
            Explore colleges, universities, courses, entrance exams and personalized admission guidance across India.
          </p>

          {/* Search Box */}
          <div className="rounded-[14px] border border-[#D3DEF0] focus-within:border-[#2455D6] bg-white p-3 shadow-[0_12px_32px_rgba(20,37,76,0.08)] transition-colors">
            <div className="flex flex-wrap gap-1.5 pb-2.5 border-b border-[#D3DEF0]">
              {SEARCH_TABS.map((tab) => {
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setNoResult(false);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#E8F0FF] text-[#2455D6] border-b-2 border-[#2455D6]'
                        : 'text-[#64748B] hover:text-[#14254C] hover:bg-[#F8FAFF]'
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
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (noResult) setNoResult(false);
                  }}
                  placeholder={currentTab.placeholder}
                  aria-label="Global education search"
                  className="w-full rounded-xl bg-[#F5F7FC] py-2.5 pl-9 pr-3 text-sm text-[#17213C] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30"
                />
              </div>
              <button
                type="submit"
                disabled={isSearching}
                className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#2455D6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1942B5] disabled:opacity-70 transition-colors shrink-0 cursor-pointer"
              >
                {isSearching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">Search</span>
              </button>
            </form>

            {noResult && (
              <p
                role="status"
                aria-live="polite"
                className="mt-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800"
              >
                No result found
              </p>
            )}
          </div>

          {/* Popular Searches */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[#64748B]">Popular Searches:</span>
            {POPULAR_SEARCHES.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-full border border-[#D3DEF0] bg-white px-3 py-1 font-medium text-[#475569] hover:border-[#2455D6] hover:bg-[#E8F0FF] hover:text-[#2455D6] transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>

          {/* CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/colleges"
              className="inline-flex items-center gap-2 rounded-[10px] bg-[#2455D6] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#1942B5] transition-colors"
            >
              <span>Explore Colleges</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/student/messages"
              className="inline-flex items-center gap-2 rounded-[10px] bg-[#FFD166] px-5 py-3 text-sm font-semibold text-[#14254C] hover:bg-[#F4BD43] transition-colors"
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
