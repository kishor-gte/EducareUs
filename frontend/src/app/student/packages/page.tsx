'use client';

import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clock, Package, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { useAuth } from '@/providers/auth-provider';
import { useCall } from '@/providers/call-provider';
import { subscriptionsService } from '@/services/subscriptions.service';

export default function StudentPackagesPage() {
  const { user } = useAuth();
  const { studentQuota, seedQuota, openSubscriptionModal } = useCall();

  const myQuotaQuery = useQuery({
    queryKey: ['my-quota'],
    queryFn: () => subscriptionsService.getMyQuota(),
    enabled: Boolean(user),
  });

  useEffect(() => {
    if (myQuotaQuery.data?.quota) {
      seedQuota(myQuotaQuery.data.quota);
    }
  }, [myQuotaQuery.data?.quota, seedQuota]);

  const activeQuota = studentQuota ?? myQuotaQuery.data?.quota ?? null;

  if (myQuotaQuery.isLoading) {
    return (
      <div className="max-w-3xl space-y-4">
        <Skeleton className="h-14 w-64 rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
      </div>
    );
  }

  if (myQuotaQuery.isError) {
    return (
      <ErrorState
        message="Unable to load your package details."
        onRetry={() => void myQuotaQuery.refetch()}
      />
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6 shadow-xs">
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <Package className="h-4.5 w-4.5" />
          </span>
          My Guidance Package
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1.5">
          View your current counseling communication package or browse all
          available packages.
        </p>
      </div>

      <Card className="p-6 space-y-4">
        {activeQuota?.activePlan ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Current Active Package
              </span>
              <span className="inline-flex items-center rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                Active
              </span>
            </div>
            <p className="text-lg font-bold text-slate-900">
              {activeQuota.activePlan.packageName}
            </p>
            <div className="flex flex-wrap items-center gap-5 text-sm text-slate-700 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-emerald-700" />
                Balance Remaining:{' '}
                <strong className="tabular-nums">
                  {String(
                    Math.floor(activeQuota.remainingSeconds / 60),
                  ).padStart(2, '0')}
                  :{String(activeQuota.remainingSeconds % 60).padStart(2, '0')}
                </strong>
              </span>
              <span>
                Total Duration:{' '}
                <strong>
                  {Math.round(activeQuota.activePlan.grantedSeconds / 60)} min
                </strong>
              </span>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-5 space-y-1.5">
            <p className="text-base font-semibold text-[var(--color-text)]">
              You have no active package
            </p>
            <p className="text-sm text-[var(--color-text-secondary)]">
              {activeQuota && activeQuota.remainingSeconds > 0
                ? `Free trial balance remaining: ${String(
                    Math.floor(activeQuota.remainingSeconds / 60),
                  ).padStart(2, '0')}:${String(
                    activeQuota.remainingSeconds % 60,
                  ).padStart(2, '0')}.`
                : 'Browse all available packages to unlock counseling chat, voice, and video sessions.'}
            </p>
          </div>
        )}

        <div className="flex items-center justify-end">
          <Button
            type="button"
            onClick={() => {
              if (activeQuota) seedQuota(activeQuota);
              openSubscriptionModal();
            }}
          >
            <Sparkles className="h-4 w-4" />
            Show All Packages
          </Button>
        </div>
      </Card>
    </div>
  );
}
