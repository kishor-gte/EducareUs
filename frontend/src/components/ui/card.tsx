import React from 'react';

export function Card({
  className = '',
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`bg-white border border-[var(--color-border)] rounded-lg ${className}`}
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
    'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-indigo-200',
  teal: 'bg-[var(--color-secondary-soft)] text-[var(--color-secondary)] border-teal-200',
  success:
    'bg-[var(--color-success-soft)] text-[var(--color-success)] border-green-200',
  warning:
    'bg-[var(--color-warning-soft)] text-[var(--color-warning)] border-amber-200',
  error:
    'bg-[var(--color-error-soft)] text-[var(--color-error)] border-red-200',
  info: 'bg-[var(--color-info-soft)] text-[var(--color-info)] border-blue-200',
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
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border ${BADGE_STYLES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
