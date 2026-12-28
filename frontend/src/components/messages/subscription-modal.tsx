'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, CheckCircle2, Clock, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  type ActiveSubscriptionPlanInfo,
  type CommunicationQuota,
  subscriptionsService,
} from '@/services/subscriptions.service';

interface RazorpayCheckoutInstance {
  open: () => void;
  on: (
    event: string,
    cb: (response: { error?: { description?: string } }) => void,
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayCheckoutInstance;
  }
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

interface SubscriptionModalProps {
  open: boolean;
  isExhausted: boolean;
  activePlan: ActiveSubscriptionPlanInfo | null;
  onClose: () => void;
  onSubscribed?: (quota: CommunicationQuota) => void;
}

export function SubscriptionModal({
  open,
  isExhausted,
  activePlan,
  onClose,
  onSubscribed,
}: SubscriptionModalProps) {
  const queryClient = useQueryClient();
  const [subscribingId, setSubscribingId] = useState<string | null>(null);

  const packagesQuery = useQuery({
    queryKey: ['subscription-packages'],
    queryFn: () => subscriptionsService.listPackages(),
    enabled: open,
  });

  if (!open) return null;

  const handleTakeSubscription = async (pkg: {
    id: string;
    priceInRupees: number;
  }) => {
    const packageId = pkg.id;
    setSubscribingId(packageId);

    // Free packages follow the dedicated server-validated free activation path
    if (pkg.priceInRupees <= 0) {
      try {
        const activated = await subscriptionsService.subscribe(packageId);
        toast.success(
          `${activated.subscription.packageName} activated! +${Math.round(activated.subscription.grantedSeconds / 60)} minutes added.`,
        );
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['student-messages'] }),
          queryClient.invalidateQueries({ queryKey: ['my-quota'] }),
        ]);
        onSubscribed?.(activated.quota);
        onClose();
      } catch (err) {
        toast.error(
          err instanceof ApiClientError
            ? err.message
            : 'Unable to activate free package. Please try again.',
        );
      } finally {
        setSubscribingId(null);
      }
      return;
    }

    try {
      const [loaded, order] = await Promise.all([
        loadRazorpayCheckoutScript(),
        subscriptionsService.createRazorpayOrder(packageId),
      ]);

      if (!loaded || !window.Razorpay) {
        void subscriptionsService
          .updateRazorpayOrderStatus({
            razorpayOrderId: order.orderId,
            status: 'FAILED',
            reason: 'Unable to load Razorpay checkout script',
          })
          .catch(() => undefined);
        toast.error(
          'Unable to load Razorpay payment gateway. Please check your connection and try again.',
        );
        setSubscribingId(null);
        return;
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'EducarrUs',
        description: `${order.package.name} (${order.package.durationMinutes} min)`,
        order_id: order.orderId,
        prefill: order.prefill,
        theme: { color: '#4f46e5' },
        modal: {
          ondismiss: () => {
            void subscriptionsService
              .updateRazorpayOrderStatus({
                razorpayOrderId: order.orderId,
                status: 'CANCELLED',
                reason: 'Checkout dismissed by student',
              })
              .catch(() => undefined);
            setSubscribingId(null);
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verified = await subscriptionsService.verifyRazorpayPayment({
              packageId: order.package.id,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            toast.success(
              `${verified.subscription.packageName} is now your Current Plan! +${Math.round(verified.subscription.grantedSeconds / 60)} minutes added.`,
            );
            await Promise.all([
              queryClient.invalidateQueries({ queryKey: ['student-messages'] }),
              queryClient.invalidateQueries({ queryKey: ['my-quota'] }),
            ]);
            onSubscribed?.(verified.quota);
            onClose();
          } catch (err) {
            toast.error(
              err instanceof ApiClientError
                ? err.message
                : 'Payment verification failed. Please contact support.',
            );
          } finally {
            setSubscribingId(null);
          }
        },
      });

      rzp.on('payment.failed', (resp) => {
        const failureDesc =
          resp?.error?.description ||
          'Payment was not completed. Please try again.';
        void subscriptionsService
          .updateRazorpayOrderStatus({
            razorpayOrderId: order.orderId,
            status: 'FAILED',
            reason: failureDesc,
          })
          .catch(() => undefined);
        toast.error(failureDesc);
        setSubscribingId(null);
      });

      rzp.open();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to start Razorpay checkout. Please try again.',
      );
      setSubscribingId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Communication Subscription Plans"
      className="edu-modal-backdrop fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/70 p-3 sm:p-4"
    >
      <div className="edu-modal-panel w-full max-w-2xl rounded-2xl bg-white border border-[var(--color-border)] overflow-hidden flex flex-col max-h-[90dvh]">
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--color-border)] bg-[var(--color-bg)]">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--color-text)]">
                {isExhausted
                  ? 'Your Free Time Is Up'
                  : 'Communication Subscription Plans'}
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                {isExhausted
                  ? 'You have used all available minutes across chat, voice, and video calls. Complete payment via Razorpay to activate a subscription plan.'
                  : activePlan
                    ? `Current Plan: ${activePlan.packageName}. It stays active until its minutes are used up.`
                    : 'Choose a plan and pay securely with Razorpay for chat, voice calls, and video calls.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close subscription modal"
            className="p-1.5 rounded-lg text-[var(--color-text-secondary)] hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {packagesQuery.isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Skeleton className="h-48 w-full rounded-xl" />
              <Skeleton className="h-48 w-full rounded-xl" />
            </div>
          ) : packagesQuery.isError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 flex items-center justify-between gap-3">
              <span>Unable to load subscription plans right now.</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void packagesQuery.refetch()}
              >
                Retry
              </Button>
            </div>
          ) : (packagesQuery.data?.length ?? 0) === 0 ? (
            <div className="rounded-xl border border-[var(--color-border)] p-6 text-center text-sm text-[var(--color-text-secondary)]">
              No active subscription packages are available yet. Please contact
              support.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {packagesQuery.data!.map((pkg) => {
                const isCurrentPlan = activePlan?.packageId === pkg.id;
                return (
                  <div
                    key={pkg.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition-all ${
                      isCurrentPlan
                        ? 'border-emerald-500 bg-emerald-50/40 shadow-xs'
                        : pkg.isPopular
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]/30 shadow-xs'
                          : 'border-[var(--color-border)] bg-white'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-[var(--color-text)] capitalize">
                            {pkg.name}
                          </h3>
                          <p className="text-xs text-[var(--color-text-secondary)]">
                            {pkg.durationMinutes} minutes (chat, voice & video)
                          </p>
                        </div>
                        {isCurrentPlan ? (
                          <Badge variant="success">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Current Plan
                          </Badge>
                        ) : (
                          pkg.isPopular && (
                            <Badge variant="primary">
                              <Sparkles className="h-3 w-3 mr-1" />
                              Popular
                            </Badge>
                          )
                        )}
                      </div>

                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-bold text-[var(--color-text)]">
                          ₹{pkg.priceInRupees}
                        </span>
                        <span className="text-xs text-[var(--color-text-secondary)]">
                          / {pkg.durationMinutes} min
                        </span>
                      </div>

                      {pkg.descriptionPoints.length > 0 && (
                        <ul className="space-y-1.5">
                          {pkg.descriptionPoints.map((pt, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2 text-xs text-[var(--color-text-secondary)]"
                            >
                              <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <Button
                      type="button"
                      size="md"
                      variant={
                        isCurrentPlan
                          ? 'outline'
                          : pkg.isPopular
                            ? 'primary'
                            : 'outline'
                      }
                      loading={subscribingId === pkg.id}
                      disabled={subscribingId !== null || isCurrentPlan}
                      onClick={() => void handleTakeSubscription(pkg)}
                      className="w-full"
                    >
                      {isCurrentPlan
                        ? 'Current Plan'
                        : pkg.priceInRupees <= 0
                          ? 'Activate Free Plan'
                          : 'Take Subscription'}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
