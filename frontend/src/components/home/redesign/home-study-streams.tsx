'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpen,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FlaskConical,
  GraduationCap,
  Leaf,
  Palette,
  Scale,
  Stethoscope,
} from 'lucide-react';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';
import { homeSerifFont } from '@/components/home/redesign/home-fonts';

function getStreamImage(name: string, idx: number): string {
  const lower = name.toLowerCase();
  if (lower.includes('eng') || lower.includes('tech'))
    return '/images/stream-engineering.jpg';
  if (lower.includes('dent')) return '/images/stream-ayush-dental.jpg';
  if (lower.includes('med') || lower.includes('health') || lower.includes('ayush'))
    return '/images/stream-medicine.jpg';
  if (lower.includes('comm') || lower.includes('manage') || lower.includes('fin'))
    return '/images/stream-management.jpg';
  if (lower.includes('art') || lower.includes('human') || lower.includes('law'))
    return '/images/classroom-library.jpg';
  if (lower.includes('sci') || lower.includes('research'))
    return '/images/campus-india.jpg';

  const fallbacks = [
    '/images/stream-engineering.jpg',
    '/images/stream-medicine.jpg',
    '/images/stream-management.jpg',
    '/images/stream-ayush-dental.jpg',
    '/images/campus-india.jpg',
    '/images/classroom-library.jpg',
  ];
  return fallbacks[idx % fallbacks.length];
}

function getStreamIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes('eng') || lower.includes('tech')) return Cpu;
  if (lower.includes('ayush')) return Leaf;
  if (lower.includes('med') || lower.includes('dent') || lower.includes('health'))
    return Stethoscope;
  if (lower.includes('comm') || lower.includes('manage') || lower.includes('fin'))
    return ChartNoAxesCombined;
  if (lower.includes('sci') || lower.includes('research')) return FlaskConical;
  if (lower.includes('law')) return Scale;
  if (lower.includes('art') || lower.includes('design') || lower.includes('arch'))
    return Palette;
  if (lower.includes('human')) return BookOpen;
  return GraduationCap;
}

const HEADING_WORDS = ['Find', 'Your', 'Academic', 'Pathway.'];

export function HomeStudyStreams() {
  const sectionRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [inView, setInView] = useState(false);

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
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const streamsQuery = useQuery({
    queryKey: ['home-redesign-streams'],
    queryFn: () => discoveryService.listStreams(),
    staleTime: 5 * 60 * 1000,
  });

  const streams = streamsQuery.data ?? [];

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || streams.length === 0) return;
    const cardWidth = 340;
    const idx = Math.round(el.scrollLeft / cardWidth);
    setActiveIndex(Math.max(0, Math.min(idx, streams.length - 1)));
  };

  const scrollByCard = (direction: 'prev' | 'next') => {
    const el = scrollRef.current;
    if (!el) return;
    const delta = direction === 'next' ? 360 : -360;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <section
      ref={sectionRef}
      className={`${homeSerifFont.variable} relative overflow-hidden py-10 lg:py-12 bg-[#102445] text-[#FAF6ED] border-b border-[#36558A]/40`}
    >
      {/* Subtle curved background texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full border border-[#36558A]/35 opacity-60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full border border-[#36558A]/30 opacity-50"
      />

      <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
        {/* Heading + View All */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-3">
              <span className="text-xs sm:text-sm font-semibold tracking-wide text-[#E5B85C]">
                Discover Your Interests
              </span>
              <span
                className={`h-px bg-[#E5B85C] transition-all duration-700 ${
                  inView ? 'w-12 opacity-100' : 'w-0 opacity-0'
                }`}
              />
            </div>

            <h2 className="font-[family-name:var(--font-home-serif)] text-[clamp(1.75rem,2.8vw,2.5rem)] font-normal tracking-tight text-[#FAF6ED] flex flex-wrap gap-x-2">
              {HEADING_WORDS.map((word, i) => (
                <span
                  key={word}
                  style={{ transitionDelay: `${i * 75}ms` }}
                  className={`inline-block transition-all duration-500 ${
                    inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
                  }`}
                >
                  {word}
                </span>
              ))}
            </h2>

            <p className="text-[clamp(0.82rem,1vw,0.95rem)] text-[#D5DDEB]">
              Explore study streams that align with your interests and career
              goals.
            </p>
          </div>

          <Link
            href="/streams"
            className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl border border-[#E5B85C]/60 bg-[#142B55] text-xs sm:text-sm font-semibold text-[#FAF6ED] hover:bg-[#173A83] hover:border-[#E5B85C] transition-all shrink-0 self-start sm:self-auto"
          >
            <span>View All Streams</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#E5B85C]" />
          </Link>
        </div>

        {/* Loading */}
        {streamsQuery.isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Skeleton
                key={idx}
                className="h-60 rounded-2xl bg-[#142B55]"
              />
            ))}
          </div>
        )}

        {/* Error */}
        {streamsQuery.isError && (
          <ErrorState
            message="Unable to load study streams."
            onRetry={() => void streamsQuery.refetch()}
          />
        )}

        {/* Editorial Photographic Carousel */}
        {!streamsQuery.isLoading && !streamsQuery.isError && streams.length > 0 && (
          <div className="space-y-5">
            <div
              ref={scrollRef}
              onScroll={handleScroll}
              className="flex gap-5 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {streams.map((stream, idx) => {
                const Icon = getStreamIcon(stream.name);
                const imgSrc = getStreamImage(stream.name, idx);

                return (
                  <Link
                    key={stream.id}
                    href={`/streams/${stream.slug}`}
                    style={{ transitionDelay: `${Math.min(idx, 5) * 60}ms` }}
                    className={`group snap-start shrink-0 w-[280px] sm:w-[calc((100%-20px)/2)] lg:w-[calc((100%-40px)/3)] rounded-2xl bg-[#173A83] border border-[#36558A] overflow-hidden hover:border-[#E5B85C] transition-all duration-300 ${
                      inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                    }`}
                  >
                    {/* Upper Image with Gold Top Border & Curved Corner */}
                    <div className="relative h-[150px] sm:h-[168px] lg:h-[185px] w-full overflow-hidden rounded-tl-[26px] border-t-2 border-[#E5B85C]/80">
                      <Image
                        src={imgSrc}
                        alt={stream.name}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                        sizes="(max-width: 640px) 280px, (max-width: 1024px) 50vw, 380px"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#102445]/50 via-transparent to-transparent" />
                    </div>

                    {/* Overlapping Cream Circular Icon */}
                    <div className="relative z-10 -mt-5 ml-5 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF5DF] text-[#2851BD] border-2 border-[#E5B85C] shadow-sm transition-transform duration-300 group-hover:scale-110">
                      <Icon className="h-5 w-5 stroke-[1.8]" />
                    </div>

                    {/* Stream Title & Directional Arrow */}
                    <div className="px-5 pt-2.5 pb-4 flex items-center justify-between gap-3">
                      <h3 className="font-[family-name:var(--font-home-heading)] text-[clamp(1rem,1.25vw,1.18rem)] font-bold text-[#FAF6ED] group-hover:text-[#E5B85C] group-hover:translate-x-0.5 transition-all line-clamp-2">
                        {stream.name}
                      </h3>
                      <ArrowRight className="h-4 w-4 text-[#FAF6ED] group-hover:text-[#E5B85C] group-hover:translate-x-1 transition-all shrink-0" />
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Pagination Dots & Prev/Next Controls */}
            <div className="flex items-center justify-end gap-4">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {streams.slice(0, Math.min(streams.length, 6)).map((s, idx) => (
                  <span
                    key={s.id}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      idx === activeIndex % 6
                        ? 'w-5 bg-[#E5B85C]'
                        : 'w-2 bg-[#36558A]'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollByCard('prev')}
                  aria-label="Previous study streams"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5B85C]/60 bg-[#142B55] text-[#E5B85C] hover:bg-[#E5B85C] hover:text-[#102445] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollByCard('next')}
                  aria-label="Next study streams"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5B85C]/60 bg-[#142B55] text-[#E5B85C] hover:bg-[#E5B85C] hover:text-[#102445] transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
