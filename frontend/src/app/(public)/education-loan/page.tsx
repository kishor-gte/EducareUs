'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  BadgeIndianRupee,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  FileText,
  HelpCircle,
  Landmark,
  MessageSquare,
  Percent,
  Search,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import {
  type EducationLoanInfo,
  educationLoanService,
} from '@/services/education-loan.service';

type SectionKey =
  | 'overview'
  | 'eligibilityCriteria'
  | 'expensesCovered'
  | 'requiredDocuments'
  | 'applicationProcess'
  | 'interestAndRepayment'
  | 'collateralAndCoApplicant'
  | 'governmentSchemes'
  | 'faqs';

interface SectionDef {
  key: SectionKey;
  title: string;
  subtitle: string;
  image: string;
  imageAlt: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SECTIONS: SectionDef[] = [
  {
    key: 'overview',
    title: 'Education Loan Overview',
    subtitle: 'Introduction and benefits',
    image: '/images/education-loan-banner.jpg',
    imageAlt: 'Student reviewing education loan overview',
    icon: BookOpen,
  },
  {
    key: 'eligibilityCriteria',
    title: 'Eligibility Criteria',
    subtitle: 'Who can apply?',
    image: '/images/hero-student.jpg',
    imageAlt: 'Eligible Indian students for education loan',
    icon: UserCheck,
  },
  {
    key: 'expensesCovered',
    title: 'Expenses Covered',
    subtitle: 'Tuition, hostel, books and more',
    image: '/images/campus-india.jpg',
    imageAlt: 'University campus and student living expenses',
    icon: BadgeIndianRupee,
  },
  {
    key: 'requiredDocuments',
    title: 'Required Documents',
    subtitle: 'Academic, identity and financial documents',
    image: '/images/classroom-library.jpg',
    imageAlt: 'Academic and financial documentation',
    icon: FileText,
  },
  {
    key: 'applicationProcess',
    title: 'Loan Application Process',
    subtitle: 'Step-by-step process',
    image: '/images/guidance-counselor.jpg',
    imageAlt: 'Step-by-step loan application guidance',
    icon: ClipboardList,
  },
  {
    key: 'interestAndRepayment',
    title: 'Interest Rates & Repayment',
    subtitle: 'Interest, moratorium and EMI',
    image: '/images/hero/slide-4-guidance.jpg',
    imageAlt: 'Interest rates and repayment planning',
    icon: Percent,
  },
  {
    key: 'collateralAndCoApplicant',
    title: 'Collateral & Co-Applicant',
    subtitle: 'Security and responsibilities',
    image: '/images/hero/slide-5-career.jpg',
    imageAlt: 'Collateral security and co-applicant support',
    icon: ShieldCheck,
  },
  {
    key: 'governmentSchemes',
    title: 'Government Loan Schemes',
    subtitle: 'Available government support',
    image: '/images/graduate-sunset.jpg',
    imageAlt: 'Government education loan support schemes',
    icon: Landmark,
  },
  {
    key: 'faqs',
    title: 'FAQs',
    subtitle: 'Common student questions',
    image: '/images/hero/slide-1-campus.jpg',
    imageAlt: 'Frequently asked questions on education loans',
    icon: HelpCircle,
  },
];

type ParsedBlock =
  | { type: 'subheading'; text: string }
  | { type: 'bullets'; items: string[] }
  | { type: 'steps'; items: Array<{ num: string; text: string }> }
  | { type: 'paragraph'; text: string };

function parseFormattedContent(raw: string): ParsedBlock[] {
  const lines = raw.split(/\r?\n/);
  const blocks: ParsedBlock[] = [];
  let bulletBuffer: string[] = [];
  let stepBuffer: Array<{ num: string; text: string }> = [];

  const flushBullets = () => {
    if (bulletBuffer.length > 0) {
      blocks.push({ type: 'bullets', items: bulletBuffer });
      bulletBuffer = [];
    }
  };

  const flushSteps = () => {
    if (stepBuffer.length > 0) {
      blocks.push({ type: 'steps', items: stepBuffer });
      stepBuffer = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushBullets();
      flushSteps();
      continue;
    }

    // Markdown heading (## or ###) or short heading ending with ':'
    if (/^#{1,4}\s+/.test(line)) {
      flushBullets();
      flushSteps();
      blocks.push({
        type: 'subheading',
        text: line.replace(/^#{1,4}\s+/, '').trim(),
      });
      continue;
    }

    if (line.length <= 70 && line.endsWith(':') && !/^\d+[.)]/.test(line)) {
      flushBullets();
      flushSteps();
      blocks.push({
        type: 'subheading',
        text: line.slice(0, -1).trim(),
      });
      continue;
    }

    // Bullet item (-, *, •)
    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      flushSteps();
      bulletBuffer.push(bulletMatch[1].trim());
      continue;
    }

    // Numbered step (1. or 1))
    const stepMatch = line.match(/^(\d+)[.)]\s+(.+)$/);
    if (stepMatch) {
      flushBullets();
      stepBuffer.push({ num: stepMatch[1], text: stepMatch[2].trim() });
      continue;
    }

    flushBullets();
    flushSteps();
    blocks.push({ type: 'paragraph', text: line });
  }

  flushBullets();
  flushSteps();
  return blocks;
}

function FormattedLoanContent({ content }: { content: string }) {
  const blocks = useMemo(() => parseFormattedContent(content), [content]);

  return (
    <div className="space-y-4">
      {blocks.map((block, idx) => {
        if (block.type === 'subheading') {
          return (
            <div key={idx} className="pt-2">
              <h3 className="inline-flex items-center gap-2 text-[15px] font-bold text-[#17213C]">
                <span className="h-4 w-1 rounded-full bg-indigo-600" />
                {block.text}
              </h3>
            </div>
          );
        }

        if (block.type === 'bullets') {
          return (
            <ul key={idx} className="space-y-2.5 pl-1">
              {block.items.map((item, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 rounded-xl bg-slate-50/80 border border-slate-200/70 px-3.5 py-2.5 text-sm text-slate-700 leading-relaxed"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'steps') {
          return (
            <ol key={idx} className="space-y-2.5">
              {block.items.map((step, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 rounded-xl bg-indigo-50/40 border border-indigo-100 px-4 py-3 text-sm text-slate-700 leading-relaxed"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white text-xs font-bold mt-0.5">
                    {step.num}
                  </span>
                  <span>{step.text}</span>
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p
            key={idx}
            className="text-[15px] text-slate-600 leading-7"
          >
            {block.text}
          </p>
        );
      })}
    </div>
  );
}

export default function EducationLoanInfoPage() {
  const [selectedId, setSelectedId] = useState<string>('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loanSearch, setLoanSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [activeSectionIndex, setActiveSectionIndex] = useState<number>(0);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  useEffect(() => {
    if (dropdownOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [dropdownOpen]);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
        setLoanSearch('');
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setLoanSearch('');
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const loansQuery = useQuery({
    queryKey: ['public-education-loans'],
    queryFn: () => educationLoanService.listPublic(),
  });

  const loanTypes = useMemo(() => loansQuery.data ?? [], [loansQuery.data]);

  const filteredLoanTypes = useMemo(() => {
    const q = loanSearch.trim().toLowerCase();
    if (!q) return loanTypes;
    return loanTypes.filter(
      (loan) =>
        loan.loanType.toLowerCase().includes(q) ||
        (loan.subtitle ?? '').toLowerCase().includes(q),
    );
  }, [loanTypes, loanSearch]);

  const activeLoan = useMemo(() => {
    if (loanTypes.length === 0) return null;
    if (selectedId) {
      const found = loanTypes.find((item) => item.id === selectedId);
      if (found) return found;
    }
    return loanTypes[0];
  }, [loanTypes, selectedId]);

  const faqs = useMemo(() => {
    if (!activeLoan?.faqs || !Array.isArray(activeLoan.faqs)) return [];
    return activeLoan.faqs.filter((f) => f.question && f.answer);
  }, [activeLoan]);

  const currentSection = SECTIONS[activeSectionIndex] ?? SECTIONS[0];
  const CurrentIcon = currentSection.icon;
  const prevSection =
    activeSectionIndex > 0 ? SECTIONS[activeSectionIndex - 1] : null;
  const nextSection =
    activeSectionIndex < SECTIONS.length - 1
      ? SECTIONS[activeSectionIndex + 1]
      : null;

  const sectionHasContent = (loan: EducationLoanInfo, key: SectionKey) => {
    if (key === 'faqs') {
      return Array.isArray(loan.faqs) && loan.faqs.length > 0;
    }
    const val = loan[key];
    return typeof val === 'string' && val.trim().length > 0;
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      {/* Hero Header with Education Loan Visual */}
      <section className="relative z-30 overflow-visible bg-gradient-to-br from-[#17213C] via-[#1B2848] to-[#23325B] text-white py-10 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-medium text-indigo-100">
              <Landmark className="h-3.5 w-3.5 text-emerald-300" />
              Student Financial Guidance
            </div>

            <div className="space-y-2.5">
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                Education Loan Info
              </h1>
              <p className="text-sm sm:text-base text-indigo-100/90 leading-relaxed max-w-2xl">
                Understand education loans, eligibility, documents and repayment
                before financing your education.
              </p>
            </div>

            {/* Education Loan Type Dropdown (max 5 visible, scrollable) */}
            {!loansQuery.isLoading && loanTypes.length > 0 && (
              <div className="pt-1 max-w-md" ref={dropdownRef}>
                <label
                  id="education-loan-type-label"
                  className="block text-xs font-semibold uppercase tracking-wider text-indigo-200 mb-1.5"
                >
                  Select Education Loan Type
                </label>
                <div className="relative">
                  <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={dropdownOpen}
                    aria-labelledby="education-loan-type-label"
                    onClick={() => {
                      setDropdownOpen((prev) => {
                        if (prev) setLoanSearch('');
                        return !prev;
                      });
                    }}
                    className="w-full flex items-center justify-between rounded-xl bg-white text-slate-900 font-semibold text-sm h-11 px-4 border border-white/20 shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  >
                    <span className="truncate">
                      {activeLoan?.loanType ?? 'Select loan type'}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-500 shrink-0 transition-transform ${
                        dropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {dropdownOpen && (
                    <div className="absolute z-50 mt-2 w-full rounded-xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden">
                      <div className="p-2 border-b border-slate-100 bg-slate-50/70">
                        <div className="relative flex items-center">
                          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
                          <input
                            ref={searchInputRef}
                            type="text"
                            value={loanSearch}
                            onChange={(e) => setLoanSearch(e.target.value)}
                            placeholder="Search loan type..."
                            aria-label="Search education loan type"
                            className="w-full h-9 pl-8 pr-7 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400"
                          />
                          {loanSearch && (
                            <button
                              type="button"
                              onClick={() => setLoanSearch('')}
                              aria-label="Clear search"
                              className="absolute right-2 text-slate-400 hover:text-slate-600"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <ul
                        role="listbox"
                        aria-labelledby="education-loan-type-label"
                        className="py-1 max-h-[220px] overflow-y-auto"
                      >
                        {filteredLoanTypes.length === 0 ? (
                          <li className="px-4 py-3 text-xs text-slate-500 text-center">
                            No matching loan types found.
                          </li>
                        ) : (
                          filteredLoanTypes.map((loan) => {
                            const isSelected = loan.id === activeLoan?.id;
                            return (
                              <li
                                key={loan.id}
                                role="option"
                                aria-selected={isSelected}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedId(loan.id);
                                    setActiveSectionIndex(0);
                                    setOpenFaqIndex(0);
                                    setDropdownOpen(false);
                                    setLoanSearch('');
                                  }}
                                  className={`w-full h-11 px-4 flex items-center justify-between text-left text-sm transition-colors ${
                                    isSelected
                                      ? 'bg-indigo-50 text-indigo-700 font-semibold'
                                      : 'text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  <span className="truncate">
                                    {loan.loanType}
                                  </span>
                                  {isSelected && (
                                    <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />
                                  )}
                                </button>
                              </li>
                            );
                          })
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/20 shadow-xl bg-[#111930]">
              <Image
                src="/images/education-loan-banner.jpg"
                alt="Education Loan Guidance for Students"
                fill
                priority
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main Content: Section-by-Section (One Section Per Page View) */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {loansQuery.isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Skeleton className="h-96 lg:col-span-4 rounded-2xl" />
            <Skeleton className="h-[480px] lg:col-span-8 rounded-2xl" />
          </div>
        ) : loansQuery.isError ? (
          <ErrorState
            message="Unable to load education loan information."
            onRetry={() => void loansQuery.refetch()}
          />
        ) : !activeLoan ? (
          <Card className="p-8">
            <EmptyState
              title="Education loan guides coming soon"
              description="Our team is updating verified education loan details. Please check back shortly."
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sidebar: Page-wise Section Navigator */}
            <aside className="lg:col-span-4 lg:sticky lg:top-20">
              <Card className="p-4 border border-[var(--color-border)] shadow-xs flex flex-col lg:h-[calc(100vh-7rem)] lg:max-h-[680px]">
                <div className="shrink-0 px-2 pb-3 mb-2 border-b border-[var(--color-border)]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                    {activeLoan.loanType}
                  </p>
                  <h2 className="text-sm font-bold text-[#17213C] mt-0.5">
                    Guide Sections ({SECTIONS.length} Pages)
                  </h2>
                  {activeLoan.subtitle && (
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {activeLoan.subtitle}
                    </p>
                  )}
                </div>

                {/* Mobile horizontal pills / Desktop scrollable vertical list */}
                <nav
                  aria-label="Education loan sections"
                  className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-x-hidden lg:flex-1 lg:overflow-y-auto lg:pr-1 pb-1 lg:pb-0"
                >
                  {SECTIONS.map((sec, idx) => {
                    const Icon = sec.icon;
                    const isActive = idx === activeSectionIndex;
                    const hasData = sectionHasContent(activeLoan, sec.key);
                    return (
                      <button
                        key={sec.key}
                        type="button"
                        onClick={() => {
                          setActiveSectionIndex(idx);
                          setOpenFaqIndex(0);
                        }}
                        className={`shrink-0 lg:w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all border ${
                          isActive
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-white text-slate-700 border-transparent hover:bg-slate-50 hover:border-slate-200'
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-indigo-50 text-indigo-600'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold truncate">
                            {idx + 1}. {sec.title}
                          </p>
                          <p
                            className={`hidden lg:block text-[11px] truncate ${
                              isActive ? 'text-indigo-100' : 'text-slate-400'
                            }`}
                          >
                            {sec.subtitle}
                          </p>
                        </div>
                        {!hasData && !isActive && (
                          <span className="hidden lg:inline-block h-2 w-2 rounded-full bg-slate-200" />
                        )}
                      </button>
                    );
                  })}
                </nav>
              </Card>
            </aside>

            {/* Right Content Area: Active Section Page (Header & Footer constant, only body scrolls) */}
            <div className="lg:col-span-8">
              <Card className="overflow-hidden border border-[var(--color-border)] shadow-sm flex flex-col lg:h-[calc(100vh-7rem)] lg:max-h-[680px]">
                {/* Section Visual Banner (Constant) */}
                <div className="relative h-44 sm:h-52 w-full bg-slate-900 shrink-0">
                  <Image
                    src={currentSection.image}
                    alt={currentSection.imageAlt}
                    fill
                    className="object-cover opacity-85"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#17213C] via-[#17213C]/55 to-transparent" />
                  <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 text-white">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-200 mb-1">
                      <CurrentIcon className="h-3.5 w-3.5" />
                      <span>
                        Page {activeSectionIndex + 1} of {SECTIONS.length}
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                      {currentSection.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-indigo-100/90 mt-0.5">
                      {currentSection.subtitle}
                    </p>
                  </div>
                </div>

                {/* Section Body (Only this content area scrolls) */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-7">
                  {currentSection.key === 'faqs' ? (
                    faqs.length === 0 ? (
                      <p className="text-sm text-[var(--color-text-muted)]">
                        No FAQs added for this loan type yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {faqs.map((faq, idx) => {
                          const isOpen = openFaqIndex === idx;
                          return (
                            <div
                              key={idx}
                              className="rounded-xl border border-[var(--color-border)] bg-slate-50/60 overflow-hidden"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenFaqIndex(isOpen ? null : idx)
                                }
                                className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold text-[#17213C] hover:bg-white transition-colors"
                              >
                                <span className="flex items-center gap-2.5">
                                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold">
                                    Q{idx + 1}
                                  </span>
                                  {faq.question}
                                </span>
                                <ChevronDown
                                  className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                                    isOpen ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>
                              {isOpen && (
                                <div className="px-4 pb-4 pt-2 border-t border-[var(--color-border)] bg-white">
                                  <FormattedLoanContent content={faq.answer} />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )
                  ) : (() => {
                    const text = activeLoan[currentSection.key];
                    if (!text || text.trim().length === 0) {
                      return (
                        <p className="text-sm text-[var(--color-text-muted)]">
                          Details for this section have not been added yet.
                        </p>
                      );
                    }
                    return <FormattedLoanContent content={text} />;
                  })()}
                </div>

                {/* Page-by-Page Prev / Next Footer (Constant) */}
                <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-7 py-4 bg-slate-50/80 border-t border-[var(--color-border)]">
                  {prevSection ? (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSectionIndex(activeSectionIndex - 1)
                      }
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-colors"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Previous: {prevSection.title}</span>
                    </button>
                  ) : (
                    <span />
                  )}

                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      href={`/student/messages?loanType=${encodeURIComponent(activeLoan.loanType)}&section=${encodeURIComponent(currentSection.title)}`}
                      className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>Chat with Counselor</span>
                    </Link>

                    {nextSection && (
                      <button
                        type="button"
                        onClick={() =>
                          setActiveSectionIndex(activeSectionIndex + 1)
                        }
                        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
                      >
                        <span>Next: {nextSection.title}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
