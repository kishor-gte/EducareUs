'use client';

import React, { Suspense } from 'react';
import { usePathname } from 'next/navigation';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { HomeFooter } from '@/components/home/redesign/home-footer';
import { HomeHeader } from '@/components/home/redesign/home-header';

export function PublicLayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === '/';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-bg)]">
      <Suspense fallback={<div className="h-16 bg-white border-b border-[var(--color-border)]" />}>
        {isHome ? <HomeHeader /> : <Navbar />}
      </Suspense>
      <main className="flex-1">
        <Suspense fallback={<div className="p-8 text-sm text-[var(--color-text-secondary)]">Loading...</div>}>
          {children}
        </Suspense>
      </main>
      {isHome ? <HomeFooter /> : <Footer />}
    </div>
  );
}
