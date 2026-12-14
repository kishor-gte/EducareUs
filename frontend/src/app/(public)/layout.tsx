import React, { Suspense } from 'react';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-bg)]">
      <Suspense fallback={<div className="h-14 bg-white border-b border-[var(--color-border)]" />}>
        <Navbar />
      </Suspense>
      <main className="flex-1">
        <Suspense fallback={<div className="p-8 text-sm text-[var(--color-text-secondary)]">Loading...</div>}>
          {children}
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
