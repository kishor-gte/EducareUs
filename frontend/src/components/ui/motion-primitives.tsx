import React from 'react';
import Link from 'next/link';
import { ChevronRight, type LucideIcon } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function PageTransitionShell({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`edu-enhanced edu-page-enter ${className}`}>{children}</div>;
}

export function StaggerGrid({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`edu-stagger ${className}`}>{children}</div>;
}

export function PageBreadcrumbs({
  items,
  className = '',
}: {
  items: BreadcrumbItem[];
  className?: string;
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={`flex flex-wrap items-center gap-1.5 text-xs text-slate-500 ${className}`}
    >
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={`${item.label}-${idx}`}>
            {idx > 0 && (
              <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            )}
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="font-medium hover:text-[var(--color-primary)] transition-colors"
              >
                {item.label}
              </Link>
            ) : (
              <span
                className={
                  isLast
                    ? 'font-semibold text-slate-800 truncate max-w-[260px] sm:max-w-none'
                    : 'font-medium text-slate-600'
                }
              >
                {item.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

export function PremiumHeroBanner({
  eyebrow,
  eyebrowIcon: EyebrowIcon,
  title,
  highlight,
  description,
  breadcrumbs,
  actions,
  meta,
  children,
}: {
  eyebrow?: string;
  eyebrowIcon?: LucideIcon;
  title: string;
  highlight?: string;
  description: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  meta?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className="edu-hero-band">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-4">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <PageBreadcrumbs items={breadcrumbs} />
        )}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2.5 max-w-3xl">
            {eyebrow && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50/90 px-3 py-1 text-[11px] font-semibold text-indigo-700 shadow-2xs">
                {EyebrowIcon && <EyebrowIcon className="h-3.5 w-3.5 shrink-0" />}
                <span>{eyebrow}</span>
              </div>
            )}
            <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold tracking-tight leading-[1.15] text-slate-900">
              {title}
              {highlight && (
                <>
                  {' '}
                  <span className="text-[var(--color-primary)]">{highlight}</span>
                </>
              )}
            </h1>
            <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-2xl">
              {description}
            </p>
            {meta && <div className="pt-1 flex flex-wrap items-center gap-2">{meta}</div>}
          </div>
          {actions && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {actions}
            </div>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}
