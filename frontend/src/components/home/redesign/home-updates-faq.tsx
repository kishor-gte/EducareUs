'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ChevronDown, HelpCircle, Newspaper } from 'lucide-react';

const EDITORIAL_LINKS = [
  {
    tag: 'Admissions',
    title: 'Explore Latest Admission Updates & Notifications',
    desc: 'Stay updated with official admission schedules, counselling rounds, and deadlines.',
    href: '/admissions',
    img: '/images/classroom-library.jpg',
  },
  {
    tag: 'Exams',
    title: 'Entrance Examination Announcements & Calendar',
    desc: 'Track tentative and confirmed dates for national and state entrance exams.',
    href: '/exam-calendar',
    img: '/images/graduate-sunset.jpg',
  },
  {
    tag: 'Blogs',
    title: 'Career & Education Guides on EducareUs Blogs',
    desc: 'Read structured guides on streams, courses, cutoffs, and career pathways.',
    href: '/blogs',
    img: '/images/campus-india.jpg',
  },
];

const HOME_FAQS = [
  {
    q: 'How can I find the right college for my rank or score?',
    a: 'Use the College Predictor or browse verified colleges by stream, state, ownership, and historical cutoffs in the Colleges directory.',
  },
  {
    q: 'Can I compare multiple colleges or courses side-by-side?',
    a: 'Yes. Use the Compare button on any institution card or visit the Compare page to evaluate up to 4 institutions or courses side-by-side.',
  },
  {
    q: 'How do I connect with an EducareUs counselor?',
    a: 'Click Talk to a Counselor or visit Student Workspace to message an experienced counselor and explore counselling packages.',
  },
  {
    q: 'Are cutoffs and exam dates updated regularly?',
    a: 'Yes. EducareUs tracks official national, state, and university examination schedules and source-backed cutoff records.',
  },
];

export function HomeUpdatesAndFaq() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <section className="py-12 bg-white border-t border-[#E2E8F0]">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Latest Updates & Blogs */}
        <div className="lg:col-span-7">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-[family-name:var(--font-home-heading)] text-2xl sm:text-3xl font-bold tracking-tight text-[#17213C]">
                Latest Updates &amp; Blogs
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Stay informed with admission updates, exam announcements, and career insights.
              </p>
            </div>
            <Link
              href="/blogs"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#4338CA] hover:text-[#3730A3] shrink-0"
            >
              <span>View All Blogs</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {EDITORIAL_LINKS.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F5F7FC]/60 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-md"
              >
                <div className="relative h-32 w-full overflow-hidden">
                  <Image
                    src={item.img}
                    alt={item.title}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, 25vw"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-semibold text-[#4338CA]">
                      <Newspaper className="h-3 w-3" />
                      {item.tag}
                    </span>
                    <h3 className="mt-2 font-[family-name:var(--font-home-heading)] text-sm font-bold text-[#17213C] line-clamp-2 group-hover:text-[#4338CA]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#64748B] line-clamp-2">
                      {item.desc}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#4338CA]">
                    Read More
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Right: Frequently Asked Questions */}
        <div className="lg:col-span-5">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-[family-name:var(--font-home-heading)] text-2xl sm:text-3xl font-bold tracking-tight text-[#17213C]">
                Frequently Asked Questions
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Quick answers to common admission questions.
              </p>
            </div>
            <Link
              href="/faqs"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#4338CA] hover:text-[#3730A3] shrink-0"
            >
              <span>View All FAQs</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="space-y-3">
            {HOME_FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl border border-[#E2E8F0] bg-[#F5F7FC]/60 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold text-[#17213C] hover:bg-white transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <HelpCircle className="h-4 w-4 shrink-0 text-[#4338CA]" />
                      <span>{faq.q}</span>
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 pt-1 text-xs leading-relaxed text-[#64748B] bg-white border-t border-[#E2E8F0]">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
