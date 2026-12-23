'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FlaskConical,
  GraduationCap,
  HeartPulse,
  Palette,
  Scale,
  Sparkles,
} from 'lucide-react';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';

const PASTEL_STYLES = [
  { bg: 'bg-[#EEF2FF]', icon: 'text-[#4338CA]' },
  { bg: 'bg-[#F0FDFA]', icon: 'text-[#0D9488]' },
  { bg: 'bg-[#FFFBEB]', icon: 'text-[#D97706]' },
  { bg: 'bg-[#F3E8FF]', icon: 'text-[#6D28D9]' },
  { bg: 'bg-[#EFF6FF]', icon: 'text-[#2563EB]' },
  { bg: 'bg-[#ECFDF5]', icon: 'text-[#059669]' },
];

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
  if (lower.includes('med') || lower.includes('dent') || lower.includes('ayush'))
    return HeartPulse;
  if (lower.includes('manage') || lower.includes('comm') || lower.includes('fin'))
    return Briefcase;
  if (lower.includes('sci') || lower.includes('research')) return FlaskConical;
  if (lower.includes('law')) return Scale;
  if (lower.includes('design') || lower.includes('arch')) return Palette;
  if (lower.includes('art') || lower.includes('human')) return BookOpen;
  return GraduationCap;
}

export function HomeStudyStreams() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const streamsQuery = useQuery({
    queryKey: ['home-redesign-streams'],
    queryFn: () => discoveryService.listStreams(),
    staleTime: 5 * 60 * 1000,
  });

  const streams = streamsQuery.data ?? [];

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || streams.length === 0) return;
    const cardWidth = 260;
    const idx = Math.round(el.scrollLeft / cardWidth);
    setActiveIndex(Math.max(0, Math.min(idx, streams.length - 1)));
  };

  const scrollByCard = (direction: 'prev' | 'next') => {
    const el = scrollRef.current;
    if (!el) return;
    const delta = direction === 'next' ? 270 : -270;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <section className="py-12 bg-[#F5F7FC] border-b border-[#E2E8F0]">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-14 space-y-7">
        {/* Heading + View All */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] border border-[#0D9488]/20 px-3 py-1 text-xs font-semibold text-[#0D9488]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Discover Your Interests</span>
            </div>
            <h2 className="font-[family-name:var(--font-home-heading)] text-2xl sm:text-3xl font-bold tracking-tight text-[#17213C]">
              Find Your Academic Pathway.
            </h2>
            <p className="text-sm sm:text-base text-[#64748B]">
              Explore study streams that align with your interests and career
              goals.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => scrollByCard('prev')}
              aria-label="Previous study streams"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#17213C] hover:border-[#4338CA] hover:text-[#4338CA] transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByCard('next')}
              aria-label="Next study streams"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#17213C] hover:border-[#4338CA] hover:text-[#4338CA] transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <Link
              href="/streams"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-[#4338CA]/25 bg-white text-xs sm:text-sm font-semibold text-[#4338CA] hover:bg-[#EEF2FF] transition-colors"
            >
              <span>View All Streams</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Loading */}
        {streamsQuery.isLoading && (
          <div className="flex gap-5 overflow-hidden">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton
                key={idx}
                className="h-60 w-[240px] rounded-[28px] shrink-0"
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

        {/* Horizontal Capsule Carousel */}
        {!streamsQuery.isLoading && !streamsQuery.isError && streams.length > 0 && (
          <div className="space-y-4">
            <div
              ref={scrollRef}
              onScroll={handleScroll}
              className="flex gap-5 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {streams.map((stream, idx) => {
                const Icon = getStreamIcon(stream.name);
                const pastel = PASTEL_STYLES[idx % PASTEL_STYLES.length];
                const imgSrc = getStreamImage(stream.name, idx);

                return (
                  <Link
                    key={stream.id}
                    href={`/streams/${stream.slug}`}
                    className="group shrink-0 w-[220px] sm:w-[245px] snap-start rounded-[28px] border border-[#E2E8F0] bg-white overflow-hidden shadow-xs hover:shadow-md hover:border-[#4338CA]/35 transition-all duration-200 flex flex-col"
                  >
                    <div className="relative h-36 w-full overflow-hidden bg-slate-100">
                      <Image
                        src={imgSrc}
                        alt={stream.name}
                        fill
                        sizes="245px"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div
                      className={`flex-1 p-4 flex items-center gap-3 ${pastel.bg}`}
                    >
                      <span
                        className={`h-9 w-9 rounded-xl bg-white/90 shadow-xs flex items-center justify-center shrink-0 ${pastel.icon}`}
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-[#17213C] leading-snug">
                        {stream.name}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Pagination Dots */}
            {streams.length > 1 && (
              <div className="flex items-center justify-center gap-1.5">
                {streams.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Scroll to ${s.name}`}
                    onClick={() => {
                      scrollRef.current?.scrollTo({
                        left: idx * 260,
                        behavior: 'smooth',
                      });
                    }}
                    className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${
                      activeIndex === idx
                        ? 'w-6 bg-[#4338CA]'
                        : 'w-2 bg-[#CBD5E1] hover:bg-[#94A3B8]'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
