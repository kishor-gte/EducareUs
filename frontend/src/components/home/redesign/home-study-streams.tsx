'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Briefcase,
  Cpu,
  GraduationCap,
  HeartPulse,
  Palette,
  Scale,
} from 'lucide-react';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';

const STREAM_IMAGES = [
  '/images/stream-engineering.jpg',
  '/images/stream-medicine.jpg',
  '/images/stream-management.jpg',
  '/images/stream-ayush-dental.jpg',
  '/images/campus-india.jpg',
  '/images/classroom-library.jpg',
];

function getStreamIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes('eng') || lower.includes('tech')) return Cpu;
  if (lower.includes('med') || lower.includes('dent') || lower.includes('ayush')) return HeartPulse;
  if (lower.includes('manage') || lower.includes('comm')) return Briefcase;
  if (lower.includes('law')) return Scale;
  if (lower.includes('design') || lower.includes('arch')) return Palette;
  return GraduationCap;
}

export function HomeStudyStreams() {
  const streamsQuery = useQuery({
    queryKey: ['home-redesign-streams'],
    queryFn: () => discoveryService.listStreams(),
    staleTime: 5 * 60 * 1000,
  });

  const streams = (streamsQuery.data ?? []).slice(0, 6);

  return (
    <section className="py-12 bg-[#F5F7FC]">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="font-[family-name:var(--font-home-heading)] text-2xl sm:text-3xl font-bold tracking-tight text-[#17213C]">
              Explore by Study Stream
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Find the right academic stream that matches your interests and career goals.
            </p>
          </div>
          <Link
            href="/streams"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4338CA] hover:text-[#3730A3] shrink-0"
          >
            <span>View All Streams</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {streamsQuery.isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-44 rounded-2xl" />
            ))}
          </div>
        ) : streamsQuery.isError ? (
          <ErrorState
            message="Unable to load study streams right now."
            onRetry={() => streamsQuery.refetch()}
          />
        ) : streams.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
            No study streams available yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {streams.map((stream, index) => {
              const Icon = getStreamIcon(stream.name);
              const imgSrc = STREAM_IMAGES[index % STREAM_IMAGES.length];
              return (
                <Link
                  key={stream.id}
                  href={`/streams/${stream.slug}`}
                  className="group relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <div className="relative h-36 w-full overflow-hidden">
                    <Image
                      src={imgSrc}
                      alt={stream.name}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#17213C]/85 via-[#17213C]/30 to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2 text-white">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/20 backdrop-blur-xs">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="font-[family-name:var(--font-home-heading)] text-sm font-bold leading-tight line-clamp-1">
                        {stream.name}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
