import React from 'react';
import Link from 'next/link';
import { GraduationCap } from 'lucide-react';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-bg)]">
      <header className="h-14 bg-white border-b border-[var(--color-border)] px-4 lg:px-8 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--color-primary)] text-white">
            <GraduationCap className="h-4 w-4" />
          </span>
          <span className="text-base font-bold text-[var(--color-text)]">
            Educare<span className="text-[var(--color-primary)]">Us</span>
          </span>
        </Link>
        <Link
          href="/"
          className="text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
        >
          Back to Home
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        {children}
      </main>
    </div>
  );
}
