'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  CircleHelp,
  Headset,
  Minus,
  Newspaper,
  Plus,
  Scale,
  Search,
} from 'lucide-react';
import { homeSerifFont } from '@/components/home/redesign/home-fonts';

const EDITORIAL_LINKS = [
  {
    tag: 'Admissions',
    title: 'Explore Latest Admission Updates & Notifications',
    desc: 'Stay updated with official admission schedules, counselling rounds, and deadlines.',
    href: '/admissions',
    img: '/images/classroom-library.jpg',
    icon: Bell,
  },
  {
    tag: 'Exams',
    title: 'Entrance Examination Announcements & Calendar',
    desc: 'Track tentative and confirmed dates for national and state entrance exams.',
    href: '/exam-calendar',
    img: '/images/graduate-sunset.jpg',
    icon: CalendarDays,
  },
  {
    tag: 'Blogs',
    title: 'Career & Education Guides on EducareUs Blogs',
    desc: 'Read structured guides on streams, courses, cutoffs, and career pathways.',
    href: '/blogs',
    img: '/images/campus-india.jpg',
    icon: BookOpen,
  },
];

const HOME_FAQS = [
  {
    q: 'How can I find the right college for my rank or score?',
    a: 'Use the College Predictor or browse verified colleges by stream, state, ownership, and historical cutoffs in the Colleges directory.',
    icon: Search,
  },
  {
    q: 'Can I compare multiple colleges or courses side-by-side?',
    a: 'Yes. Use the Compare button on any institution card or visit the Compare page to evaluate up to 4 institutions or courses side-by-side.',
    icon: Scale,
  },
  {
    q: 'How do I connect with an EducareUs counselor?',
    a: 'Click Talk to a Counselor or visit Student Workspace to message an experienced counselor and explore counselling packages.',
    icon: Headset,
  },
  {
    q: 'Are cutoffs and exam dates updated regularly?',
    a: 'Yes. EducareUs tracks official national, state, and university examination schedules and source-backed cutoff records.',
    icon: CalendarCheck,
  },
];

export function HomeUpdatesAndFaq() {
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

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

  const featuredArticle = EDITORIAL_LINKS[0];
  const supportingArticles = EDITORIAL_LINKS.slice(1);
  const FeaturedIcon = featuredArticle.icon;

  return (
    <section
      ref={sectionRef}
      className={`${homeSerifFont.variable} relative overflow-hidden py-10 lg:py-12 bg-[#FAF6ED] border-b border-[#B98B42]/25`}
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-start">
          {/* Left: Magazine Editorial News & Blogs */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#B98B42]/40">
              <div className="flex items-start gap-3">
                <span className="mt-1.5 h-9 w-1 rounded-full bg-[#B98B42] shrink-0" />
                <div>
                  <h2 className="font-[family-name:var(--font-home-serif)] text-[clamp(1.65rem,2.5vw,2.2rem)] font-normal tracking-tight text-[#102445]">
                    Latest Updates &amp;{' '}
                    <span className="text-[#2851BD]">Blogs</span>
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-[#526174]">
                    Stay informed with admission updates, exam announcements, and career insights.
                  </p>
                </div>
              </div>

              <Link
                href="/blogs"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#2851BD] hover:text-[#102445] shrink-0 self-start sm:self-auto transition-colors"
              >
                <span>View All Blogs</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Featured Editorial Article */}
            <Link
              href={featuredArticle.href}
              className={`group grid grid-cols-1 sm:grid-cols-[260px_1fr] gap-5 items-center pb-5 border-b border-[#B98B42]/35 transition-all duration-500 ${
                inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
              }`}
            >
              <div className="relative h-44 sm:h-40 w-full overflow-hidden rounded-xl border border-[#B98B42]/40 bg-[#FFF5E5]">
                <Image
                  src={featuredArticle.img}
                  alt={featuredArticle.title}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                  sizes="(max-width: 640px) 100vw, 260px"
                />
              </div>
              <div className="space-y-2 min-w-0">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B98B42]">
                  <FeaturedIcon className="h-3.5 w-3.5" />
                  <span>{featuredArticle.tag}</span>
                </span>
                <h3 className="font-[family-name:var(--font-home-serif)] text-lg sm:text-xl font-normal text-[#102438] group-hover:text-[#2851BD] transition-colors leading-snug">
                  {featuredArticle.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#526174] leading-relaxed">
                  {featuredArticle.desc}
                </p>
                <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#2851BD] pt-1">
                  <span>Read More</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>

            {/* Supporting Editorial Rows */}
            <div className="divide-y divide-[#B98B42]/30">
              {supportingArticles.map((item, idx) => {
                const TagIcon = item.icon ?? Newspaper;
                return (
                  <Link
                    key={item.title}
                    href={item.href}
                    style={{ transitionDelay: `${(idx + 1) * 80}ms` }}
                    className={`group py-4 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-500 ${
                      inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="relative h-16 w-24 sm:w-28 shrink-0 overflow-hidden rounded-lg border border-[#B98B42]/35 bg-[#FFF5E5]">
                        <Image
                          src={item.img}
                          alt={item.title}
                          fill
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                          sizes="112px"
                        />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B98B42]">
                          <TagIcon className="h-3 w-3" />
                          <span>{item.tag}</span>
                        </span>
                        <h3 className="font-[family-name:var(--font-home-heading)] text-sm sm:text-base font-bold text-[#102438] group-hover:text-[#2851BD] transition-colors leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-xs text-[#526174] line-clamp-1">
                          {item.desc}
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2851BD] shrink-0 self-end sm:self-center">
                      <span>Read More</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right: Deep Royal-Navy Interactive FAQ Panel */}
          <div className="lg:col-span-5 rounded-tl-[36px] rounded-tr-2xl rounded-b-2xl bg-[#102445] text-white border border-[#E5B85C]/50 p-6 sm:p-7 shadow-[0_18px_40px_-16px_rgba(16,36,69,0.35)]">
            <div className="flex items-start justify-between gap-3 mb-5">
              <div>
                <h2 className="font-[family-name:var(--font-home-serif)] text-[clamp(1.5rem,2.2vw,1.95rem)] font-normal tracking-tight text-white leading-tight">
                  Frequently Asked{' '}
                  <span className="text-[#E5B85C]">Questions</span>
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#D5DDEB]">
                  Quick answers to common admission questions.
                </p>
              </div>
              <Link
                href="/faqs"
                className="inline-flex items-center gap-1 text-xs font-semibold text-white hover:text-[#E5B85C] shrink-0 border-b border-[#E5B85C]/50 pb-0.5 transition-colors"
              >
                <span>View All FAQs</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#E5B85C]" />
              </Link>
            </div>

            <div className="divide-y divide-[#E5B85C]/30">
              {HOME_FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                const FaqIcon = faq.icon ?? CircleHelp;

                return (
                  <div key={faq.q} className="py-2 first:pt-0 last:pb-0">
                    {isOpen ? (
                      <div className="rounded-xl bg-[#FAF6ED] text-[#102438] p-4 shadow-sm">
                        <button
                          type="button"
                          onClick={() => setOpenFaq(null)}
                          aria-expanded={true}
                          className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FaqIcon className="h-4 w-4 shrink-0 text-[#B98B42]" />
                            <span className="font-[family-name:var(--font-home-heading)] text-sm font-bold text-[#102438]">
                              {faq.q}
                            </span>
                          </div>
                          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#B98B42] text-[#B98B42]">
                            <Minus className="h-3.5 w-3.5" />
                          </span>
                        </button>
                        <p className="mt-2.5 pl-6 text-xs sm:text-sm text-[#526174] leading-relaxed">
                          {faq.a}
                        </p>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setOpenFaq(idx)}
                        aria-expanded={false}
                        className="w-full flex items-center justify-between gap-3 py-3 text-left cursor-pointer group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <FaqIcon className="h-4 w-4 shrink-0 text-[#E5B85C]" />
                          <span className="font-[family-name:var(--font-home-heading)] text-sm font-semibold text-white group-hover:text-[#E5B85C] transition-colors">
                            {faq.q}
                          </span>
                        </div>
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#E5B85C]/60 text-[#E5B85C] group-hover:bg-[#E5B85C] group-hover:text-[#102445] transition-colors">
                          <Plus className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
