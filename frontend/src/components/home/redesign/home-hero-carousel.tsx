'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HeroSlide {
  src: string;
  alt: string;
  title: string;
  description: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    src: '/images/hero/slide-1-campus.jpg',
    alt: 'Happy Indian college students carrying books and backpacks on a university campus',
    title: 'Discover Your Dream College',
    description: 'Explore verified universities and colleges across every state in India.',
  },
  {
    src: '/images/hero/slide-2-courses.jpg',
    alt: 'Indian students collaborating in a modern engineering and computer laboratory',
    title: 'Choose the Right Course',
    description: 'Compare canonical degrees, specialisations, and career pathways.',
  },
  {
    src: '/images/hero/slide-3-exams.jpg',
    alt: 'Indian students preparing together for entrance and competitive examinations in a library',
    title: 'Prepare for Your Future',
    description: 'Track national and state entrance exams, schedules, and cutoffs.',
  },
  {
    src: '/images/hero/slide-4-guidance.jpg',
    alt: 'Education counselor guiding Indian students in a modern counselling session',
    title: 'Get Expert Admission Guidance',
    description: 'Receive personalized 1-on-1 counselling from experienced mentors.',
  },
  {
    src: '/images/hero/slide-5-career.jpg',
    alt: 'Happy Indian university graduates wearing graduation gowns and caps',
    title: 'Build Your Dream Career',
    description: 'Make confident admission decisions that shape your future.',
  },
];

const AUTOPLAY_INTERVAL_MS = 5000;

export function HomeHeroCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const goTo = useCallback((index: number) => {
    setActiveIndex((index + HERO_SLIDES.length) % HERO_SLIDES.length);
  }, []);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  }, []);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(goNext, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, goNext]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    if (Math.abs(delta) > 40) {
      if (delta < 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="EducareUs education journey highlights"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] rounded-[24px]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[24px] border border-[#E2E8F0] bg-[#17213C] shadow-[0_24px_48px_-16px_rgba(23,33,60,0.2)]">
        {HERO_SLIDES.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div
              key={slide.src}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${
                isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                priority={idx === 0}
                loading={idx === 0 ? 'eager' : 'lazy'}
                className="object-cover object-center"
                sizes="(max-width: 1024px) 100vw, 45vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#17213C]/85 via-[#17213C]/25 to-transparent" />
              <div className="absolute bottom-11 left-5 right-5 sm:bottom-12 sm:left-6 sm:right-6 text-white">
                <p className="font-[family-name:var(--font-home-heading)] text-lg sm:text-xl font-bold leading-snug">
                  {slide.title}
                </p>
                <p className="mt-1 text-xs sm:text-sm text-slate-200 line-clamp-2">
                  {slide.description}
                </p>
              </div>
            </div>
          );
        })}

        {/* Previous / Next Arrows */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous slide"
          className="absolute left-3 top-1/2 -translate-y-1/2 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#17213C] shadow-md backdrop-blur-xs hover:bg-white hover:text-[#4338CA] transition-colors"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Next slide"
          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#17213C] shadow-md backdrop-blur-xs hover:bg-white hover:text-[#4338CA] transition-colors"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Pagination Dots */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
          {HERO_SLIDES.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={slide.title}
                type="button"
                onClick={() => goTo(idx)}
                aria-label={`Go to slide ${idx + 1}: ${slide.title}`}
                aria-current={isActive ? 'true' : undefined}
                className={`h-2 rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-7 bg-[#0D9488]'
                    : 'w-2 bg-white/60 hover:bg-white'
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
