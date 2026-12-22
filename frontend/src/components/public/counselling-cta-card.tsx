'use client';

import React from 'react';
import Link from 'next/link';
import { CalendarCheck2, Sparkles } from 'lucide-react';
import { useAuth } from '@/providers/auth-provider';

interface CounsellingCtaCardProps {
  collegeId: string;
  collegeName: string;
}

export function CounsellingCtaCard({
  collegeId,
  collegeName,
}: CounsellingCtaCardProps) {
  const { user } = useAuth();

  const bookingTarget = `/student/messages?collegeId=${encodeURIComponent(
    collegeId,
  )}&collegeName=${encodeURIComponent(collegeName)}`;
  const packagesTarget = '/student/packages';

  const isStudent = user?.role === 'STUDENT';
  const bookingHref = isStudent
    ? bookingTarget
    : `/login?redirect=${encodeURIComponent(bookingTarget)}`;
  const packagesHref = isStudent
    ? packagesTarget
    : `/login?redirect=${encodeURIComponent(packagesTarget)}`;

  return (
    <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/90 via-white to-violet-50/80 p-6 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100/80 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            Personalised Admission Guidance
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            Want to Know More About This College?
          </h3>
          <p className="text-sm leading-relaxed text-slate-600">
            Connect with an EducareUs counsellor for detailed information and
            personalised admission guidance to help you make the right decision.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center shrink-0">
          <Link
            href={bookingHref}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-indigo-700 hover:shadow"
          >
            <CalendarCheck2 className="h-4 w-4" />
            Book a Counselling Appointment
          </Link>
        </div>
      </div>
    </div>
  );
}
