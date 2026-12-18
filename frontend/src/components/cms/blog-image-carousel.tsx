'use client';

import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageIcon } from 'lucide-react';
import { resolveCmsMediaUrl } from '@/services/cms.service';

interface BlogImageCarouselProps {
  images: string[];
  alt: string;
  aspectClass?: string;
  roundedClass?: string;
  autoPlayMs?: number;
}

export function BlogImageCarousel({
  images,
  alt,
  aspectClass = 'aspect-[16/9]',
  roundedClass = '',
  autoPlayMs = 5000,
}: BlogImageCarouselProps) {
  const validImages = images.filter(Boolean);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIndex = validImages.length > 0 ? index % validImages.length : 0;

  useEffect(() => {
    if (validImages.length <= 1 || paused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % validImages.length);
    }, autoPlayMs);
    return () => window.clearInterval(timer);
  }, [validImages.length, paused, autoPlayMs]);

  if (validImages.length === 0) return null;

  const goPrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIndex((prev) => (prev - 1 + validImages.length) % validImages.length);
  };

  const goNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIndex((prev) => (prev + 1) % validImages.length);
  };

  return (
    <div
      className={`group/carousel relative w-full overflow-hidden bg-slate-100 ${aspectClass} ${roundedClass}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="flex h-full w-full transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${safeIndex * 100}%)` }}
      >
        {validImages.map((imgUrl, i) => (
          <div key={`${imgUrl}-${i}`} className="h-full w-full shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolveCmsMediaUrl(imgUrl)}
              alt={`${alt} (${i + 1})`}
              loading={i === 0 ? 'eager' : 'lazy'}
              className="h-full w-full object-cover"
            />
          </div>
        ))}
      </div>

      {validImages.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous image"
            className="absolute left-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/60 text-white opacity-0 transition-opacity group-hover/carousel:opacity-100 hover:bg-slate-900/85 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next image"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/60 text-white opacity-0 transition-opacity group-hover/carousel:opacity-100 hover:bg-slate-900/85 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-slate-900/65 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
            <ImageIcon className="h-3 w-3" />
            {safeIndex + 1}/{validImages.length}
          </div>

          <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-slate-900/45 px-2 py-1 backdrop-blur-xs">
            {validImages.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Go to image ${i + 1}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIndex(i);
                }}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  i === safeIndex
                    ? 'w-4 bg-white'
                    : 'w-1.5 bg-white/55 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
