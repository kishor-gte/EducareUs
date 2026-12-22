import React, { Suspense } from 'react';
import { PublicLayoutShell } from '@/components/layout/public-layout-shell';

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--color-bg)]" />}>
      <PublicLayoutShell>{children}</PublicLayoutShell>
    </Suspense>
  );
}
