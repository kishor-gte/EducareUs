'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, MapPin } from 'lucide-react';
import { CompareToggleButton } from '@/components/compare/compare-toggle-button';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';

export function HomeFeaturedInstitutions() {
  const institutionsQuery = useQuery({
    queryKey: ['home-redesign-institutions'],
    queryFn: () => discoveryService.listInstitutions({ limit: 6, sort: 'name_asc' }),
    staleTime: 2 * 60 * 1000,
  });

  const institutions = institutionsQuery.data?.items ?? [];

  return (
    <section className="py-12 bg-white border-y border-[#E2E8F0]">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="font-[family-name:var(--font-home-heading)] text-2xl sm:text-3xl font-bold tracking-tight text-[#17213C]">
              Featured Colleges &amp; Universities
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Explore verified institutions, compare programmes, and shortlist your top choices.
            </p>
          </div>
          <Link
            href="/colleges"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4338CA] hover:text-[#3730A3] shrink-0"
          >
            <span>View All</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {institutionsQuery.isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-72 rounded-2xl" />
            ))}
          </div>
        ) : institutionsQuery.isError ? (
          <ErrorState
            message="Unable to load featured institutions."
            onRetry={() => institutionsQuery.refetch()}
          />
        ) : institutions.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F5F7FC] p-8 text-center text-sm text-[#64748B]">
            No institutions found.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {institutions.map((inst) => {
              const location = inst.state?.name || '';
              return (
                <div
                  key={inst.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#4338CA]/40 hover:shadow-[0_14px_30px_-12px_rgba(23,33,60,0.14)]"
                >
                  <div>
                    <div className="relative h-40 w-full overflow-hidden bg-slate-100">
                      <Image
                        src="/images/campus-india.jpg"
                        alt={inst.canonicalName}
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      />
                      <div className="absolute top-3 right-3 z-10">
                        <SaveBookmarkButton
                          entityType="INSTITUTION"
                          entityId={inst.id}
                        />
                      </div>
                    </div>

                    <div className="p-5">
                      <h3 className="font-[family-name:var(--font-home-heading)] text-base font-bold text-[#17213C] line-clamp-2 group-hover:text-[#4338CA] transition-colors">
                        {inst.canonicalName}
                      </h3>

                      {location && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#64748B]">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0D9488]" />
                          <span className="truncate">{location}</span>
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {inst.ownership?.name && (
                          <span className="rounded-md bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#4338CA]">
                            {inst.ownership.name}
                          </span>
                        )}
                        {inst.institutionType?.name && (
                          <span className="rounded-md bg-[#F0FDFA] px-2.5 py-0.5 text-[11px] font-semibold text-[#0D9488]">
                            {inst.institutionType.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[#E2E8F0] px-5 py-3 bg-[#F5F7FC]/60">
                    <CompareToggleButton
                      mode="INSTITUTION"
                      item={{
                        id: inst.id,
                        label: inst.canonicalName,
                        sublabel: location || undefined,
                      }}
                    />
                    <Link
                      href={`/colleges/${inst.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#4338CA] hover:text-[#3730A3]"
                    >
                      <span>View Details</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
