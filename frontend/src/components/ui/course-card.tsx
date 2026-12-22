'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, BookOpen } from 'lucide-react';

export interface CourseCardProps {
  title: string;
  stream?: string | null;
  level?: string | null;
  duration?: string | null;
  href: string;
}

export function CourseCard({
  title,
  stream,
  level,
  duration,
  href,
}: CourseCardProps) {
  return (
    <Link
      href={href}
      className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2563EB]/40 hover:shadow-[0_12px_28px_-10px_rgba(20,43,74,0.14)]"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
            <BookOpen className="h-5 w-5" />
          </span>
          <ArrowUpRight className="h-4 w-4 text-[#64748B] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#2563EB]" />
        </div>
        <h3 className="mt-4 font-[family-name:var(--font-heading)] text-base font-bold text-[#172033] group-hover:text-[#2563EB] transition-colors">
          {title}
        </h3>
        {stream && (
          <p className="mt-1 text-xs font-medium text-[#0D9488]">{stream}</p>
        )}
      </div>

      {(level || duration) && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs text-[#64748B]">
          {level && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-[#172033]">
              {level}
            </span>
          )}
          {duration && <span>{duration}</span>}
        </div>
      )}
    </Link>
  );
}
