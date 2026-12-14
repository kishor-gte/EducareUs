import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { UnavailableFeatureBanner } from '@/components/ui/states';

export function PublicDirectoryTemplate({
  title,
  description,
  breadcrumb,
  filters,
  moduleLabel = 'Phase 5 Backend API Pending',
  children,
}: {
  title: string;
  description: string;
  breadcrumb: string;
  filters?: string[];
  moduleLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-[1440px] px-4 lg:px-8 py-8 space-y-6">
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)]"
      >
        <Link href="/" className="hover:text-[var(--color-primary)]">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-[var(--color-text)]">
          {breadcrumb}
        </span>
      </nav>

      <div className="space-y-1">
        <h1 className="text-2xl sm:text-[28px] font-bold text-[var(--color-text)]">
          {title}
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] max-w-2xl">
          {description}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {filters && filters.length > 0 && (
          <Card className="lg:col-span-3 p-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
              Planned Filters
            </p>
            <ul className="space-y-1.5 text-xs text-[var(--color-text-secondary)]">
              {filters.map((f) => (
                <li
                  key={f}
                  className="px-2.5 py-1.5 rounded bg-[var(--color-bg)] border border-[var(--color-border)]"
                >
                  {f}
                </li>
              ))}
            </ul>
          </Card>
        )}

        <div
          className={
            filters && filters.length > 0
              ? 'lg:col-span-9 space-y-4'
              : 'lg:col-span-12 space-y-4'
          }
        >
          <UnavailableFeatureBanner
            title={`${title} Directory`}
            moduleLabel={moduleLabel}
            description="This directory is backed by EducareUs's 149-model PostgreSQL schema and will populate dynamically once verified official datasets and public discovery APIs are activated. No synthetic or fabricated records are displayed."
          />
          {children}
        </div>
      </div>
    </div>
  );
}
