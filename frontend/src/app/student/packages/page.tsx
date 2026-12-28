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
  const activeSub = subscriptions.find((s) => s.status === 'ACTIVE') ?? null;
  const hasAssignedCounselor = Boolean(activeQuota);

  const handleShowAllPackages = () => {
    if (!hasAssignedCounselor) return;
    if (activeQuota) seedQuota(activeQuota);
    openSubscriptionModal();
  };

  const trialFormatted =
    activeQuota && activeQuota.remainingSeconds > 0
      ? `${String(Math.floor(activeQuota.remainingSeconds / 60)).padStart(2, '0')}:${String(
          activeQuota.remainingSeconds % 60,
        ).padStart(2, '0')}`
      : '00:00';

  if (myQuotaQuery.isLoading) {
    return (
      <div className="w-full space-y-5">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Skeleton className="h-44 lg:col-span-8 rounded-2xl" />
          <Skeleton className="h-44 lg:col-span-4 rounded-2xl" />
        </div>
        <Skeleton className="h-56 w-full rounded-2xl" />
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
    <div className="w-full space-y-6">
      {/* 1. Premium Dark Navy Guidance Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#102445] p-6 sm:p-7 text-white shadow-sm border border-[#102445]">
        <svg
          aria-hidden="true"
          viewBox="0 0 220 120"
          className="pointer-events-none absolute right-6 bottom-0 h-28 w-auto opacity-10 text-[#E8EEFC]"
          fill="currentColor"
        >
          <path d="M110 10L20 50L110 90L200 50L110 10Z" />
          <path d="M50 68V96C50 108 77 118 110 118C143 118 170 108 170 96V68L110 95L50 68Z" />
        </svg>

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold text-[#E8EEFC]">
              <Package className="h-3.5 w-3.5 text-[#B98B42]" />
              <span>My Guidance Package</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Invest in Your Academic Future.
            </h1>
            <p className="text-sm text-[#E8EEFC]/85 leading-relaxed">
              Discover guidance packages designed to support your education journey,
              counseling chat, voice, and video sessions.
            </p>
          </div>

          <Button
            type="button"
            disabled={!hasAssignedCounselor}
            onClick={handleShowAllPackages}
            className="bg-[#2851BD] hover:bg-[#173A83] text-white shrink-0 h-11 px-5 rounded-xl shadow-sm"
          >
            <Sparkles className="h-4 w-4" />
            Show All Packages
          </Button>
        </div>
      </section>

      {/* BUG-057: Validate counselor assignment before checkout */}
      {!hasAssignedCounselor && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-[#FFF4DC] p-4 flex items-start gap-3 text-sm text-amber-900"
        >
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-[#D97706]" />
          <div className="space-y-1">
            <p className="font-semibold">No counselor assigned yet</p>
            <p className="text-xs text-amber-800">
              Complete your student profile or contact support so a counselor can
              be assigned before purchasing a guidance package.
            </p>
          </div>
        </div>
      )}

      {/* 2. Structured Package Overview: Current Package + Free Trial Balance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Current Package Card */}
        <Card className="lg:col-span-8 p-6 flex flex-col justify-between gap-5 border-[#E7D5B3] bg-white rounded-2xl">
          {activeSub ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8EEFC] text-[#2851BD]">
                    <Package className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#526174]">
                      Active Package
                    </p>
                    <h2 className="text-lg sm:text-xl font-bold text-[#102445] capitalize">
                      {activeSub.packageName}
                    </h2>
                  </div>
                </div>
                <Badge variant="success">ACTIVE</Badge>
              </div>

              <div className="flex flex-wrap items-center gap-4 rounded-xl bg-[#F4F6FC] border border-[#E7D5B3] p-4 text-sm">
                <div className="flex items-center gap-2 text-[#102445] font-semibold">
                  <Clock className="h-4 w-4 text-[#B98B42]" />
                  <span>Remaining balance: {trialFormatted}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/student/messages">
                  <Button size="sm" className="bg-[#2851BD] hover:bg-[#173A83] text-white gap-1.5">
                    <MessageSquare className="h-4 w-4" />
                    Open Messages
                  </Button>
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!hasAssignedCounselor}
                  onClick={handleShowAllPackages}
                >
                  <Sparkles className="h-4 w-4 text-[#2851BD]" />
                  Show All Packages
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 my-auto">
              <div className="flex items-start gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8EEFC] text-[#2851BD]">
                  <Package className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-[#102445]">
                    No active package
                  </h2>
                  <p className="text-sm text-[#526174] mt-1">
                    Explore available counselling packages to find the right guidance
                    for your goals.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                disabled={!hasAssignedCounselor}
                onClick={handleShowAllPackages}
                className="bg-[#2851BD] hover:bg-[#173A83] text-white shrink-0"
              >
                <Sparkles className="h-4 w-4" />
                Show All Packages
              </Button>
            </div>
          )}
        </Card>

        {/* Dedicated Free Trial Balance Card */}
        <Card className="lg:col-span-4 p-6 border-[#B98B42]/25 bg-[#E6F7F2] rounded-2xl flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#B98B42]">
              Free Trial Balance
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#B98B42] shadow-2xs">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div>
            <p className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#102445]">
              {trialFormatted}
            </p>
            <p className="mt-1 text-xs text-[#B98B42] font-medium">
              {activeQuota && activeQuota.remainingSeconds > 0
                ? 'Remaining communication minutes'
                : 'Browse packages to unlock sessions'}
            </p>
          </div>
        </Card>
      </div>

      {/* 3. Purchase & Subscription History */}
      <Card className="p-6 space-y-5 rounded-2xl border-[#E7D5B3] bg-white">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF4DC] text-[#D97706]">
              <Receipt className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#102445]">
                Purchase &amp; Subscription History
              </h2>
              <p className="text-xs text-[#526174]">
                Your activated and purchased guidance packages.
              </p>
            </div>
          </div>
        </div>

        {subscriptions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E7D5B3] bg-[#F4F6FC]/70 p-8 text-center space-y-3">
            <svg
              aria-hidden="true"
              viewBox="0 0 80 64"
              className="mx-auto h-14 w-auto"
              fill="none"
            >
              <rect x="16" y="8" width="48" height="48" rx="8" fill="#E8EEFC" />
              <rect x="24" y="18" width="32" height="6" rx="3" fill="#2851BD" opacity="0.7" />
              <rect x="24" y="29" width="24" height="5" rx="2.5" fill="#B98B42" opacity="0.6" />
              <rect x="24" y="39" width="28" height="5" rx="2.5" fill="#94A3B8" opacity="0.5" />
            </svg>
            <div>
              <p className="text-sm font-bold text-[#102445]">
                Your purchase history is empty
              </p>
              <p className="text-xs text-[#526174] mt-1">
                Your activated and purchased guidance packages will appear here.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              disabled={!hasAssignedCounselor}
              onClick={handleShowAllPackages}
              className="bg-[#2851BD] hover:bg-[#173A83] text-white"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Show All Packages
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto min-w-0 -mx-2 px-2 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[540px] text-sm">
              <thead className="bg-[#F4F6FC] text-[#526174] text-xs uppercase border-b border-[#E7D5B3]">
                <tr>
                  <th className="text-left px-3 py-2.5 font-semibold">Package</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Duration</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Amount</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Purchased On</th>
                  <th className="text-left px-3 py-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7D5B3]">
                {subscriptions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-[#F4F6FC]/50">
                    <td className="px-3 py-3 font-semibold text-[#102445] capitalize">
                      {sub.packageName}
                    </td>
                    <td className="px-3 py-3 text-[#526174]">
                      {Math.round(sub.grantedSeconds / 60)} min
                    </td>
                    <td className="px-3 py-3 font-semibold text-[#102445]">
                      {sub.priceInRupees <= 0
                        ? 'Free'
                        : `₹${sub.priceInRupees.toLocaleString('en-IN')}`}
                    </td>
                    <td className="px-3 py-3 text-[#526174]">
                      {new Date(sub.purchasedAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-3 py-3">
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
