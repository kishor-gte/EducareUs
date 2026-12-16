'use client';

import React, { Suspense, useEffect, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Bookmark, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useShortlistSummary, useToggleShortlist } from '@/hooks/use-shortlist';
import { useAuth } from '@/providers/auth-provider';
import type { ShortlistEntityType } from '@/services/shortlist.service';

interface SaveBookmarkButtonProps {
  entityType: ShortlistEntityType;
  entityId: string;
  label?: string;
  variant?: 'icon' | 'button' | 'pill';
  className?: string;
  stopPropagation?: boolean;
}

function SaveBookmarkButtonInner({
  entityType,
  entityId,
  label,
  variant = 'icon',
  className = '',
  stopPropagation = true,
}: SaveBookmarkButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isLoading } = useAuth();
  const { isSaved, isStudent } = useShortlistSummary();
  const toggleMutation = useToggleShortlist();
  const handledPendingRef = useRef<string | null>(null);

  const key = `${entityType}:${entityId}`;
  const saved = isSaved(entityType, entityId);
  const pendingSaveParam = searchParams.get('pendingSave');

  useEffect(() => {
    if (
      !isLoading &&
      isStudent &&
      pendingSaveParam === key &&
      handledPendingRef.current !== key &&
      !toggleMutation.isPending
    ) {
      handledPendingRef.current = key;
      const nextParams = new URLSearchParams(searchParams.toString());
      nextParams.delete('pendingSave');
      const qs = nextParams.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      toggleMutation.mutate({
        entityType,
        entityId,
        currentlySaved: false,
        label,
      });
    }
  }, [
    entityId,
    entityType,
    isLoading,
    isStudent,
    key,
    label,
    pathname,
    pendingSaveParam,
    router,
    searchParams,
    toggleMutation,
  ]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (stopPropagation) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (toggleMutation.isPending) return;

    if (!isAuthenticated || !user) {
      const nextParams = new URLSearchParams(searchParams.toString());
      nextParams.set('pendingSave', key);
      const returnUrl = `${pathname}?${nextParams.toString()}`;
      router.push(`/login?redirect=${encodeURIComponent(returnUrl)}`);
      return;
    }

    if (user.role !== 'STUDENT') {
      toast.info('Switch to a student account to maintain a personal shortlist.');
      return;
    }

    toggleMutation.mutate({
      entityType,
      entityId,
      currentlySaved: saved,
      label,
    });
  };

  const titleText = !isAuthenticated
    ? 'Sign in as student to save'
    : !isStudent
      ? 'Student account required to save'
      : saved
        ? `Remove ${label ?? 'item'} from shortlist`
        : `Save ${label ?? 'item'} to shortlist`;

  if (variant === 'button') {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={toggleMutation.isPending}
        aria-pressed={saved}
        aria-label={titleText}
        title={titleText}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
          saved
            ? 'border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700'
            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700'
        } ${className}`}
      >
        {toggleMutation.isPending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
        )}
        <span>{saved ? 'Saved' : 'Save'}</span>
      </button>
    );
  }

  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={toggleMutation.isPending}
        aria-pressed={saved}
        aria-label={titleText}
        title={titleText}
        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
          saved
            ? 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
            : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700'
        } ${className}`}
      >
        {toggleMutation.isPending ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <Bookmark className={`h-3 w-3 ${saved ? 'fill-current' : ''}`} />
        )}
        <span>{saved ? 'Saved' : 'Save'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={toggleMutation.isPending}
      aria-pressed={saved}
      aria-label={titleText}
      title={titleText}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer disabled:opacity-60 ${
        saved
          ? 'border-indigo-300 bg-indigo-50 text-indigo-600 hover:bg-indigo-100'
          : 'border-slate-200 text-slate-500 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600'
      } ${className}`}
    >
      {toggleMutation.isPending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
      )}
    </button>
  );
}

export function SaveBookmarkButton(props: SaveBookmarkButtonProps) {
  return (
    <Suspense fallback={<span className="inline-block h-8 w-8" />}>
      <SaveBookmarkButtonInner {...props} />
    </Suspense>
  );
}
