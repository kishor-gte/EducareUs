import React from 'react';
import { AlertCircle, Clock, Inbox, RefreshCw } from 'lucide-react';
import { Button } from './button';

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`edu-skeleton animate-pulse rounded-md bg-[var(--color-surface-secondary)] ${className}`}
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="edu-card bg-white border border-slate-200/90 rounded-2xl p-7 text-center">
      <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-[var(--color-primary)] border border-indigo-100">
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="text-[15px] font-semibold text-[var(--color-text)]">
        {title}
      </h3>
      <p className="mt-1 text-sm text-[var(--color-text-secondary)] max-w-md mx-auto">
        {description}
      </p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="bg-[var(--color-error-soft)] border border-red-200 rounded-lg p-5 flex items-start gap-3"
    >
      <AlertCircle className="h-5 w-5 text-[var(--color-error)] shrink-0 mt-0.5" />
      <div className="flex-1">
        <h3 className="text-sm font-semibold text-[var(--color-text)]">
          {title}
        </h3>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          {message}
        </p>
        {onRetry && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="mt-3"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try Again
          </Button>
        )}
      </div>
    </div>
  );
}

export function UnavailableFeatureBanner({
  title,
  description,
  moduleLabel = 'Upcoming Backend API',
}: {
  title: string;
  description: string;
  moduleLabel?: string;
}) {
  return (
    <div className="edu-card bg-gradient-to-br from-white via-white to-indigo-50/40 border border-slate-200/90 rounded-2xl p-5 flex items-start gap-3.5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 border border-indigo-100 text-[var(--color-primary)]">
        <Clock className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-[15px] font-semibold text-[var(--color-text)]">
            {title}
          </h3>
          <span className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] border border-[var(--color-border)]">
            {moduleLabel}
          </span>
        </div>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          {description}
        </p>
      </div>
    </div>
  );
}
