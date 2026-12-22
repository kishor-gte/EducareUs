'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  Landmark,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { CompareToggleButton } from '@/components/compare/compare-toggle-button';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const PRIORITY_COURSE_KEYWORDS = [
  'mbbs',
  'md',
  'bds',
  'mds',
  'bhms',
  'bams',
  'ayurveda',
  'bba',
  'bbm',
  'mba',
  'b.tech',
  'b.e.',
  'm.tech',
  'bca',
  'mca',
];

const COURSE_FILTERS: Array<{ id: string; label: string; keywords: string[] }> = [
  { id: 'priority', label: 'All Priority Courses', keywords: [] },
  {
    id: 'medical-dental',
    label: 'Medical & Dental',
    keywords: ['mbbs', 'md', 'bds', 'mds', 'medical', 'dental'],
  },
  {
    id: 'ayush',
    label: 'AYUSH Systems',
    keywords: ['bams', 'bhms', 'ayurveda', 'homoeopathy', 'ayush'],
  },
  {
    id: 'engineering',
    label: 'Engineering',
    keywords: ['b.tech', 'b.e.', 'm.tech', 'engineering', 'technology'],
  },
  {
    id: 'management',
    label: 'Management',
    keywords: ['bba', 'bbm', 'mba', 'management', 'business'],
  },
  {
    id: 'computer-apps',
    label: 'Computer Apps',
    keywords: ['bca', 'mca', 'computer applications'],
  },
];

export function PopularCoursesSection() {
  const [courseFilter, setCourseFilter] = useState<string>('priority');
  const gridRef = useRef<HTMLDivElement>(null);

  const programmesQuery = useQuery({
    queryKey: ['public-programmes-compass'],
    queryFn: () => discoveryService.listProgrammes({}),
    staleTime: 5 * 60 * 1000,
  });

  const filteredProgrammes = useMemo(() => {
    const all = programmesQuery.data?.items ?? [];
    const filterMeta =
      COURSE_FILTERS.find((f) => f.id === courseFilter) ?? COURSE_FILTERS[0];

    const scorePriority = (text: string, shortName?: string | null) => {
      const lower = text.toLowerCase();
      const shortLower = (shortName ?? '').toLowerCase();
      // Exact priority abbreviations rank highest (push QAP test codes down)
      const exactIdx = PRIORITY_COURSE_KEYWORDS.findIndex(
        (kw) => shortLower === kw || lower === kw || lower.startsWith(kw + ' '),
      );
      if (exactIdx !== -1) return exactIdx;
      if (lower.startsWith('qap')) return 1000;
      const fuzzyIdx = PRIORITY_COURSE_KEYWORDS.findIndex((kw) =>
        lower.includes(kw),
      );
      return fuzzyIdx === -1 ? 900 : 100 + fuzzyIdx;
    };

    const matching =
      filterMeta.keywords.length === 0
        ? [...all]
        : all.filter((p) => {
            const hay = `${p.name} ${p.shortName ?? ''} ${p.code} ${p.stream?.name ?? ''} ${p.qualification?.name ?? ''}`.toLowerCase();
            return filterMeta.keywords.some((kw) => hay.includes(kw));
          });

    return matching
      .sort((a, b) => {
        const sa = scorePriority(`${a.shortName ?? ''} ${a.name} ${a.code}`, a.shortName);
        const sb = scorePriority(`${b.shortName ?? ''} ${b.name} ${b.code}`, b.shortName);
        if (sa !== sb) return sa - sb;
        return (b._count?.offerings ?? 0) - (a._count?.offerings ?? 0);
      })
      .slice(0, 6);
  }, [programmesQuery.data, courseFilter]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !gridRef.current || filteredProgrammes.length === 0)
      return;

    const cards = gridRef.current.querySelectorAll('.course-card-item');
    if (!cards.length) return;

    gsap.fromTo(
      cards,
      { y: 14, scale: 0.98 },
      {
        y: 0,
        scale: 1,
        duration: 0.42,
        stagger: 0.045,
        ease: 'power2.out',
        clearProps: 'transform',
      },
    );
  }, [courseFilter, filteredProgrammes.length]);

  return (
    <section className="py-16 lg:py-20 bg-[var(--color-bg)] border-b border-slate-200">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-indigo-600">
              <BookOpen className="h-3.5 w-3.5" />
              Canonical Academic Programmes
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Popular courses built on clean master taxonomy.
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Inspect verified degree programmes across Medicine, AYUSH,
              Dental, Engineering, Management, and Computer Applications.
            </p>
          </div>
          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-white border border-slate-300 text-sm font-semibold text-slate-900 hover:border-indigo-300 hover:bg-indigo-50/50 transition-colors shrink-0 self-start md:self-auto"
          >
            Explore All Courses
            <ArrowRight className="h-4 w-4 text-indigo-600" />
          </Link>
        </div>

        {/* Category Filter Pills */}
        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="Filter courses by discipline"
        >
          {COURSE_FILTERS.map((tab) => {
            const active = courseFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCourseFilter(tab.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-xs scale-[1.03]'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {programmesQuery.isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
              >
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
          </div>
        )}

        {programmesQuery.isError && !programmesQuery.isLoading && (
          <ErrorState
            title="Unable to load courses"
            message="Please check your connection and try loading published programmes again."
            onRetry={() => void programmesQuery.refetch()}
          />
        )}

        {!programmesQuery.isLoading &&
          !programmesQuery.isError &&
          filteredProgrammes.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-800">
                No published courses match this category filter yet.
              </p>
              <button
                type="button"
                onClick={() => setCourseFilter('priority')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Show All Priority Courses
              </button>
            </div>
          )}

        {!programmesQuery.isLoading &&
          !programmesQuery.isError &&
          filteredProgrammes.length > 0 && (
            <div
              ref={gridRef}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              {filteredProgrammes.map((p) => {
                const slugOrCode = p.slug || p.code || p.id;
                const offeringsCount = p._count?.offerings ?? 0;
                const shortDisplay =
                  p.shortName && p.shortName !== p.name
                    ? `${p.shortName} — ${p.name}`
                    : p.name;

                return (
                  <article
                    key={p.id}
                    className="course-card-item group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 hover:border-indigo-300 hover:shadow-md transition-all"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {p.educationLevel?.name && (
                            <span className="rounded-full bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                              {p.educationLevel.name}
                            </span>
                          )}
                          {p.qualification?.name && (
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                              {p.qualification.name}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <SaveBookmarkButton
                            entityType="PROGRAMME"
                            entityId={p.id}
                            label={p.name}
                            variant="icon"
                          />
                          <CompareToggleButton
                            mode="PROGRAMME"
                            item={{
                              id: p.id,
                              label: shortDisplay,
                              sublabel: p.stream?.name ?? null,
                            }}
                            variant="icon"
                          />
                        </div>
                      </div>

                      <div>
                        <Link
                          href={`/courses/${encodeURIComponent(slugOrCode)}`}
                          className="text-base font-bold text-slate-900 group-hover:text-indigo-700 transition-colors line-clamp-2"
                        >
                          {p.name}
                          {p.shortName && p.shortName !== p.name && (
                            <span className="ml-1.5 text-xs font-semibold text-indigo-600">
                              ({p.shortName})
                            </span>
                          )}
                        </Link>
                        <p className="mt-1.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                          {p.description ||
                            `${p.qualification?.name ?? 'Canonical'} programme under ${p.stream?.name ?? 'verified academic stream'}.`}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500 font-medium truncate">
                        {p.stream?.name ?? 'Academic Taxonomy'}
                        {offeringsCount > 0
                          ? ` · ${offeringsCount} verified offering${offeringsCount === 1 ? '' : 's'}`
                          : ''}
                      </span>
                      <Link
                        href={`/courses/${encodeURIComponent(slugOrCode)}`}
                        className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline shrink-0"
                      >
                        Details
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
      </div>
    </section>
  );
}

export function InstitutionDiscoverySection() {
  const [directoryTab, setDirectoryTab] = useState<'colleges' | 'universities'>(
    'colleges',
  );
  const [selectedStreamId, setSelectedStreamId] = useState<string>('');
  const sectionRef = useRef<HTMLElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const filtersQuery = useQuery({
    queryKey: ['public-filters'],
    queryFn: () => discoveryService.getFilterOptions(),
    staleTime: 5 * 60 * 1000,
  });

  const collegesQuery = useQuery({
    queryKey: ['home-colleges-discovery', selectedStreamId],
    queryFn: () =>
      discoveryService.listInstitutions({
        limit: 6,
        sort: 'name_asc',
        streamId: selectedStreamId || undefined,
      }),
    staleTime: 2 * 60 * 1000,
  });

  const universitiesQuery = useQuery({
    queryKey: ['home-universities-discovery'],
    queryFn: () => discoveryService.listUniversities(),
    staleTime: 2 * 60 * 1000,
  });

  // Campus banner subtle parallax/scale reveal on scroll into section
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !sectionRef.current || !bannerRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(bannerRef.current, {
        scale: 0.96,
        y: 16,
        duration: 0.65,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 82%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const colleges = collegesQuery.data?.items ?? [];
  const totalColleges = collegesQuery.data?.total ?? 0;
  const universities = (universitiesQuery.data ?? []).slice(0, 6);
  const quickStreams = (filtersQuery.data?.streams ?? []).slice(0, 6);

  // Staggered card animation on directory/filter switches
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !gridRef.current) return;

    const cards = gridRef.current.querySelectorAll('.inst-card-item');
    if (!cards.length) return;

    gsap.fromTo(
      cards,
      { y: 14, scale: 0.985 },
      {
        y: 0,
        scale: 1,
        duration: 0.4,
        stagger: 0.045,
        ease: 'power2.out',
        clearProps: 'transform',
      },
    );
  }, [directoryTab, selectedStreamId, colleges.length, universities.length]);

  return (
    <section
      ref={sectionRef}
      className="py-16 lg:py-24 bg-white border-b border-slate-200"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Editorial Split Banner */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-indigo-600">
              <Building2 className="h-3.5 w-3.5" />
              College &amp; University Discovery
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Discover where your future belongs.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
              Every institution displayed on EducareUs undergoes verification
              against official regulatory sources before publication—showing
              real ownership, statutory approvals, accreditations, and verified
              academic offerings.
            </p>

            {/* Switcher + Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div
                role="tablist"
                aria-label="Institution directory type"
                className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={directoryTab === 'colleges'}
                  onClick={() => setDirectoryTab('colleges')}
                  className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    directoryTab === 'colleges'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Colleges &amp; Institutes
                  {totalColleges > 0 ? ` (${totalColleges})` : ''}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={directoryTab === 'universities'}
                  onClick={() => setDirectoryTab('universities')}
                  className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    directoryTab === 'universities'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Universities
                  {universitiesQuery.data?.length
                    ? ` (${universitiesQuery.data.length})`
                    : ''}
                </button>
              </div>

              <Link
                href={directoryTab === 'colleges' ? '/colleges' : '/universities'}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
              >
                Open Full{' '}
                {directoryTab === 'colleges' ? 'Colleges' : 'Universities'}{' '}
                Directory
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Campus Visual */}
          <div className="lg:col-span-5">
            <div
              ref={bannerRef}
              data-pathway-target="campus-banner"
              className="group relative h-56 sm:h-64 w-full rounded-3xl overflow-hidden border border-slate-200 shadow-sm"
            >
              <Image
                src="/images/campus-india.jpg"
                alt="Modern Indian higher education university campus courtyard"
                fill
                sizes="(max-width: 1024px) 100vw, 560px"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2 text-white">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-200">
                    Verified Publication Standard
                  </p>
                  <p className="text-sm font-bold">
                    Real-time PostgreSQL &amp; statutory taxonomy
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-1 text-[11px] font-semibold text-white shrink-0">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verified
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Stream Pills for Colleges */}
        {directoryTab === 'colleges' && quickStreams.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedStreamId('')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                selectedStreamId === ''
                  ? 'bg-indigo-600 text-white scale-[1.03]'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Verified Colleges
            </button>
            {quickStreams.map((stream) => (
              <button
                key={stream.id}
                type="button"
                onClick={() => setSelectedStreamId(stream.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  selectedStreamId === stream.id
                    ? 'bg-indigo-600 text-white scale-[1.03]'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {stream.name}
              </button>
            ))}
          </div>
        )}

        <div ref={gridRef}>
          {/* Colleges Grid */}
          {directoryTab === 'colleges' && (
            <>
              {collegesQuery.isLoading && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3"
                    >
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-5 w-4/5" />
                      <Skeleton className="h-4 w-3/5" />
                    </div>
                  ))}
                </div>
              )}

              {collegesQuery.isError && !collegesQuery.isLoading && (
                <ErrorState
                  title="Unable to load institutions"
                  message="Could not retrieve verified institutions right now."
                  onRetry={() => void collegesQuery.refetch()}
                />
              )}

              {!collegesQuery.isLoading &&
                !collegesQuery.isError &&
                colleges.length === 0 && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center space-y-3">
                    <p className="text-sm font-semibold text-slate-800">
                      No published colleges match this stream filter yet.
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {selectedStreamId && (
                        <button
                          type="button"
                          onClick={() => setSelectedStreamId('')}
                          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          Reset Stream Filter
                        </button>
                      )}
                      <Link
                        href="/colleges"
                        className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                      >
                        Open Colleges Directory
                      </Link>
                    </div>
                  </div>
                )}

              {!collegesQuery.isLoading &&
                !collegesQuery.isError &&
                colleges.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {colleges.map((inst) => {
                      const topRank = inst.rankings?.[0];
                      const topAccred = inst.accreditations?.[0];
                      const offeringCount = inst._count?.programmeOfferings ?? 0;

                      return (
                        <article
                          key={inst.id}
                          className="inst-card-item group flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/50 p-5 hover:bg-white hover:border-indigo-300 hover:shadow-md transition-all"
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex flex-wrap gap-1.5">
                                {inst.verificationStatus === 'VERIFIED' && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                    <CheckCircle2 className="h-3 w-3" />
                                    Verified
                                  </span>
                                )}
                                {inst.isInstituteOfNationalImportance && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                                    <Award className="h-3 w-3" />
                                    INI
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5">
                                <SaveBookmarkButton
                                  entityType="INSTITUTION"
                                  entityId={inst.id}
                                  label={inst.canonicalName}
                                  variant="icon"
                                />
                                <CompareToggleButton
                                  mode="INSTITUTION"
                                  item={{
                                    id: inst.id,
                                    label: inst.canonicalName,
                                    sublabel: inst.state?.name ?? null,
                                  }}
                                  variant="icon"
                                />
                              </div>
                            </div>

                            <div>
                              <Link
                                href={`/colleges/${encodeURIComponent(inst.slug)}`}
                                className="text-base font-bold text-slate-900 group-hover:text-indigo-700 line-clamp-2"
                              >
                                {inst.canonicalName}
                              </Link>
                              <p className="mt-1 flex items-center gap-1 text-xs text-slate-600">
                                <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                <span className="truncate">
                                  {[inst.district?.name, inst.state?.name]
                                    .filter(Boolean)
                                    .join(', ') || 'India'}
                                </span>
                              </p>
                            </div>

                            <div className="flex flex-wrap gap-1.5 text-[11px]">
                              {inst.institutionType?.name && (
                                <span className="rounded-md bg-white border border-slate-200 px-2 py-0.5 font-medium text-slate-700">
                                  {inst.institutionType.name}
                                </span>
                              )}
                              {inst.ownership?.name && (
                                <span className="rounded-md bg-white border border-slate-200 px-2 py-0.5 font-medium text-slate-700">
                                  {inst.ownership.name}
                                </span>
                              )}
                              {topAccred?.authority?.code && (
                                <span className="rounded-md bg-indigo-50 border border-indigo-100 px-2 py-0.5 font-semibold text-indigo-700">
                                  {topAccred.authority.code}
                                  {topAccred.gradeOrRating
                                    ? ` ${topAccred.gradeOrRating}`
                                    : ''}
                                </span>
                              )}
                              {topRank?.rank && (
                                <span className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 font-semibold text-amber-800">
                                  {topRank.rankingOrganisation || 'Rank'} #
                                  {topRank.rank}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="mt-4 pt-3 border-t border-slate-200/80 flex items-center justify-between gap-2 text-xs">
                            <span className="text-slate-500">
                              {offeringCount > 0
                                ? `${offeringCount} published programme${offeringCount === 1 ? '' : 's'}`
                                : inst.establishedYear
                                  ? `Estd. ${inst.establishedYear}`
                                  : 'Verified profile'}
                            </span>
                            <Link
                              href={`/colleges/${encodeURIComponent(inst.slug)}`}
                              className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline shrink-0"
                            >
                              View Details
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
            </>
          )}

          {/* Universities Grid */}
          {directoryTab === 'universities' && (
            <>
              {universitiesQuery.isLoading && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3"
                    >
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-5 w-4/5" />
                    </div>
                  ))}
                </div>
              )}

              {universitiesQuery.isError && !universitiesQuery.isLoading && (
                <ErrorState
                  title="Unable to load universities"
                  message="Could not retrieve published universities right now."
                  onRetry={() => void universitiesQuery.refetch()}
                />
              )}

              {!universitiesQuery.isLoading &&
                !universitiesQuery.isError &&
                universities.length === 0 && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center space-y-2">
                    <p className="text-sm font-semibold text-slate-800">
                      Visit the Universities directory to search verified
                      degree-awarding universities.
                    </p>
                    <Link
                      href="/universities"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      Open Universities Directory
                    </Link>
                  </div>
                )}

              {!universitiesQuery.isLoading &&
                !universitiesQuery.isError &&
                universities.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {universities.map((uni) => (
                      <article
                        key={uni.id}
                        className="inst-card-item group flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/50 p-5 hover:bg-white hover:border-indigo-300 hover:shadow-md transition-all"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                              <Landmark className="h-3 w-3" />
                              {uni.universityCategory ||
                                uni.universityType ||
                                'University'}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <SaveBookmarkButton
                                entityType="UNIVERSITY"
                                entityId={uni.id}
                                label={uni.name}
                                variant="icon"
                              />
                              <CompareToggleButton
                                mode="UNIVERSITY"
                                item={{
                                  id: uni.id,
                                  label: uni.name,
                                  sublabel: uni.state?.name ?? null,
                                }}
                                variant="icon"
                              />
                            </div>
                          </div>

                          <div>
                            <Link
                              href={`/universities/${encodeURIComponent(uni.slug)}`}
                              className="text-base font-bold text-slate-900 group-hover:text-indigo-700 line-clamp-2"
                            >
                              {uni.name}
                            </Link>
                            <p className="mt-1 flex items-center gap-1 text-xs text-slate-600">
                              <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span>
                                {uni.state?.name || 'India'}
                                {uni.establishedYear
                                  ? ` · Estd. ${uni.establishedYear}`
                                  : ''}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs">
                          <span className="text-slate-500">
                            {uni.shortName || 'Verified University'}
                          </span>
                          <Link
                            href={`/universities/${encodeURIComponent(uni.slug)}`}
                            className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                          >
                            Explore University
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export function ExploreIndiaSection() {
  const [stateSearch, setStateSearch] = useState('');

  const filtersQuery = useQuery({
    queryKey: ['public-filters'],
    queryFn: () => discoveryService.getFilterOptions(),
    staleTime: 5 * 60 * 1000,
  });

  const filteredStates = useMemo(() => {
    const all = filtersQuery.data?.states ?? [];
    const q = stateSearch.trim().toLowerCase();
    const list = q ? all.filter((s) => s.name.toLowerCase().includes(q)) : all;
    return list;
  }, [filtersQuery.data?.states, stateSearch]);

  return (
    <section className="py-16 lg:py-20 bg-[var(--color-bg)] border-b border-slate-200">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-indigo-600">
              <MapPin className="h-3.5 w-3.5" />
              All-India Regional Coverage
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Explore education across India.
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Filter verified institutions directly by State or Union Territory
              and inspect regional colleges, universities, and admission bodies.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={stateSearch}
              onChange={(e) => setStateSearch(e.target.value)}
              placeholder="Filter State or UT..."
              aria-label="Filter states and union territories"
              className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
        </div>

        {filtersQuery.isLoading ? (
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-28 rounded-full" />
            ))}
          </div>
        ) : filteredStates.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-2">
            <p className="text-sm text-slate-600">
              No state or union territory matches &ldquo;{stateSearch}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => setStateSearch('')}
              className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
            >
              Show all states
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {filteredStates.map((st) => (
              <Link
                key={st.id}
                href={`/colleges?stateId=${encodeURIComponent(st.id)}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-800 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
              >
                <MapPin className="h-3 w-3 text-indigo-500" />
                {st.name}
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
