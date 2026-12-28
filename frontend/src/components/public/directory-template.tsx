import React from 'react';
import { Card } from '@/components/ui/card';
import {
  PageTransitionShell,
  PremiumHeroBanner,
} from '@/components/ui/motion-primitives';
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
    <PageTransitionShell className="space-y-6 pb-10">
      <PremiumHeroBanner
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: breadcrumb },
        ]}
        title={title}
        description={description}
      />

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {filters && filters.length > 0 && (
          <Card className="lg:col-span-3 p-4 sm:p-5 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
              Planned Filters
            </p>
            <ul className="space-y-1.5 text-xs text-[var(--color-text-secondary)]">
              {filters.map((f) => (
                <li
                  key={f}
                  className="px-3 py-2 rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] font-medium"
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
            description="This directory is backed by EducarrUs's 149-model PostgreSQL schema and will populate dynamically once verified official datasets and public discovery APIs are activated. No synthetic or fabricated records are displayed."
          />
          {children}
        </div>
      </div>
    </PageTransitionShell>
  );
}
