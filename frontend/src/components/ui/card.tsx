import React from 'react';

export function Card({
  className = '',
  interactive = false,
  children,
}: {
  className?: string;
  interactive?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`${interactive ? 'edu-card-interactive' : 'edu-card'} bg-white border border-[var(--color-border)] rounded-2xl ${className}`}
    >
      {children}
    </div>
  );
}

export type BadgeVariant =
  'neutral' | 'primary' | 'teal' | 'success' | 'warning' | 'error' | 'info';

const BADGE_STYLES: Record<BadgeVariant, string> = {
  neutral:
    'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] border-[var(--color-border)]',
  primary:
    'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-indigo-200/80',
  teal: 'bg-[var(--color-secondary-soft)] text-[var(--color-secondary)] border-teal-200/80',
  success:
    'bg-[var(--color-success-soft)] text-[var(--color-success)] border-green-200/80',
  warning:
    'bg-[var(--color-warning-soft)] text-[var(--color-warning)] border-amber-200/80',
  error:
    'bg-[var(--color-error-soft)] text-[var(--color-error)] border-red-200/80',
  info: 'bg-[var(--color-info-soft)] text-[var(--color-info)] border-blue-200/80',
};

export function Badge({
  variant = 'neutral',
  className = '',
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`edu-badge inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide rounded-full border transition-colors ${BADGE_STYLES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
