'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import CollegeDetailsPage from '@/app/(public)/colleges/[slug]/page';

export default function StudentCollegeDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="w-full min-w-0 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/student/colleges"
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-xs font-semibold text-[#14213D] hover:bg-[#EEEDFF] hover:text-[#4338CA] hover:border-[#4338CA]/30 transition-colors shadow-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Explore Colleges</span>
        </Link>
      </div>
      <CollegeDetailsPage params={params} />
    </div>
  );
}
