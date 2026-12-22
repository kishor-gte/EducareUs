import { apiData } from '@/lib/api-client';

export interface ActiveSubscriptionPlanInfo {
  subscriptionId: string;
  packageId: string;
  packageName: string;
  grantedSeconds: number;
  purchasedAt: string;
}

export interface CommunicationQuota {
  assignmentId: string;
  studentUserId: string;
  counselorUserId: string;
  freeQuotaSeconds: number;
  freeUsedSeconds: number;
  paidQuotaSeconds: number;
  paidUsedSeconds: number;
  totalQuotaSeconds: number;
  totalUsedSeconds: number;
  remainingSeconds: number;
  isExhausted: boolean;
  hasPaidPlan: boolean;
  activePlan: ActiveSubscriptionPlanInfo | null;
}

export interface SubscriptionPackageItem {
  id: string;
  name: string;
  durationMinutes: number;
  priceInRupees: number;
  descriptionPoints: string[];
  isPopular: boolean;
}

export interface StudentSubscriptionItem {
  id: string;
  packageId: string;
  packageName: string;
  grantedSeconds: number;
  priceInRupees: number;
  status: 'ACTIVE' | 'EXHAUSTED' | 'CANCELLED';
  purchasedAt: string;
}

export interface RazorpayOrderResponse {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  package: {
    id: string;
    name: string;
    durationMinutes: number;
    priceInRupees: number;
  };
  prefill: {
    name?: string;
    email?: string;
    contact?: string;
  };
}

export const subscriptionsService = {
  listPackages() {
    return apiData<SubscriptionPackageItem[]>('/subscriptions/packages');
  },

  getMyQuota() {
    return apiData<{
      quota: CommunicationQuota | null;
      subscriptions: StudentSubscriptionItem[];
    }>('/subscriptions/my-quota');
  },

  recordChatTick(seconds = 5) {
    return apiData<{ quota: CommunicationQuota | null }>(
      '/subscriptions/quota/chat-tick',
      {
        method: 'POST',
        body: JSON.stringify({ seconds }),
      },
    );
  },

  createRazorpayOrder(packageId: string) {
    return apiData<RazorpayOrderResponse>('/subscriptions/razorpay/order', {
      method: 'POST',
      body: JSON.stringify({ packageId }),
    });
  },

  verifyRazorpayPayment(payload: {
    packageId?: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }) {
    return apiData<{
      subscription: StudentSubscriptionItem;
      quota: CommunicationQuota;
      alreadyProcessed?: boolean;
    }>('/subscriptions/razorpay/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateRazorpayOrderStatus(payload: {
    razorpayOrderId: string;
    status: 'FAILED' | 'CANCELLED';
    reason?: string;
  }) {
    return apiData<{
      orderId: string;
      status: 'CREATED' | 'VERIFIED' | 'FAILED' | 'CANCELLED';
    }>('/subscriptions/razorpay/status', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /** Free packages only (priceInRupees === 0). Paid packages require Razorpay verification. */
  subscribe(packageId: string) {
    return apiData<{
      subscription: StudentSubscriptionItem;
      quota: CommunicationQuota;
    }>('/subscriptions/subscribe', {
      method: 'POST',
      body: JSON.stringify({ packageId }),
    });
  },
};
