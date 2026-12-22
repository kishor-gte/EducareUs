'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Clock,
  MessageSquare,
  Package,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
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
  const subscriptions = myQuotaQuery.data?.subscriptions ?? [];
  const hasAssignedCounselor = Boolean(activeQuota);

  if (myQuotaQuery.isLoading) {
    return (
      <div className="max-w-4xl space-y-4">
        <Skeleton className="h-14 w-64 rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-52 w-full rounded-xl" />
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
          View your current counseling communication package, browse available
          packages, or check your purchase history.
        </p>
      </div>

      {/* BUG-057: Validate counselor assignment before checkout */}
      {!hasAssignedCounselor && (
        <Card className="p-5 border-amber-200 bg-amber-50/70">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <p className="text-sm font-semibold text-amber-900">
                No counselor assigned yet
              </p>
              <p className="text-xs text-amber-800 leading-relaxed">
                A counselor must be assigned to your account before you can
                activate a free plan or purchase a paid subscription package.
                Please wait for assignment or visit your messages page for
                updates.
              </p>
              <Link
                href="/student/messages"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 underline pt-0.5"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Go to Messages
              </Link>
            </div>
          </div>
        </Card>
      )}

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
            disabled={!hasAssignedCounselor}
            onClick={() => {
              if (!hasAssignedCounselor) return;
              if (activeQuota) seedQuota(activeQuota);
              openSubscriptionModal();
            }}
          >
            <Sparkles className="h-4 w-4" />
            Show All Packages
          </Button>
        </div>
      </Card>

      {/* BUG-058: Purchase & Subscription History */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Receipt className="h-4 w-4 text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">
            Purchase &amp; Subscription History
          </h2>
        </div>

        {subscriptions.length === 0 ? (
          <p className="text-sm text-[var(--color-text-secondary)] rounded-xl border border-dashed border-[var(--color-border)] p-5 text-center">
            You have not activated or purchased any packages yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] text-xs uppercase border-b border-[var(--color-border)]">
                <tr>
                  <th className="text-left px-3 py-2.5 font-semibold">
                    Package
                  </th>
                  <th className="text-left px-3 py-2.5 font-semibold">
                    Duration
                  </th>
                  <th className="text-left px-3 py-2.5 font-semibold">
                    Amount
                  </th>
                  <th className="text-left px-3 py-2.5 font-semibold">
                    Purchased On
                  </th>
                  <th className="text-left px-3 py-2.5 font-semibold">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {subscriptions.map((sub) => (
                  <tr key={sub.id}>
                    <td className="px-3 py-2.5 font-medium text-[var(--color-text)] capitalize">
                      {sub.packageName}
                    </td>
                    <td className="px-3 py-2.5 text-[var(--color-text-secondary)]">
                      {Math.round(sub.grantedSeconds / 60)} min
                    </td>
                    <td className="px-3 py-2.5 font-medium text-[var(--color-text)]">
                      {sub.priceInRupees <= 0
                        ? 'Free'
                        : `₹${sub.priceInRupees.toLocaleString('en-IN')}`}
                    </td>
                    <td className="px-3 py-2.5 text-[var(--color-text-secondary)]">
                      {new Date(sub.purchasedAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge
                        variant={
                          sub.status === 'ACTIVE'
                            ? 'success'
                            : sub.status === 'EXHAUSTED'
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {sub.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
