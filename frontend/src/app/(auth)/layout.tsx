'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft, GraduationCap, ShieldCheck } from 'lucide-react';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isSplitAuth = pathname === '/login' || pathname === '/register';

  if (isSplitAuth) {
    return <>{children}</>;
  }

  return (
    <div className="edu-enhanced min-h-screen flex flex-col bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/70">
      <header className="sticky top-0 z-20 h-15 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-8 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
            <GraduationCap className="h-4 w-4" />
          </span>
          <span className="text-base font-bold tracking-tight text-slate-900">
            Educarr<span className="text-[var(--color-primary)]">Us</span>
          </span>
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-100 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified Portal Access
          </span>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:border-indigo-300 hover:text-[var(--color-primary)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="edu-page-enter w-full flex items-center justify-center">
          {children}
        </div>
      </main>
    </div>
  );
}
