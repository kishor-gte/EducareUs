'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Building2, MapPin } from 'lucide-react';

export interface InstitutionCardProps {
  name: string;
  location?: string | null;
  type?: string | null;
  href: string;
}

export function InstitutionCard({
  name,
  location,
  type,
  href,
}: InstitutionCardProps) {
  return (
    <Link
      href={href}
      className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2563EB]/40 hover:shadow-[0_12px_28px_-10px_rgba(20,43,74,0.14)]"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#142B4A]/5 text-[#142B4A]">
            <Building2 className="h-5 w-5" />
          </span>
          <ArrowUpRight className="h-4 w-4 text-[#64748B] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#2563EB]" />
        </div>
        <h3 className="mt-4 font-[family-name:var(--font-heading)] text-base font-bold text-[#172033] group-hover:text-[#2563EB] transition-colors line-clamp-2">
          {name}
        </h3>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-[#64748B]">
        {location ? (
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0D9488]" />
            <span className="truncate">{location}</span>
          </span>
        ) : (
          <span>Verified Institution</span>
        )}
        {type && (
          <span className="shrink-0 rounded-md bg-[#EFF6FF] px-2 py-0.5 font-medium text-[#2563EB]">
            {type}
          </span>
        )}
      </div>
    </Link>
  );
}
