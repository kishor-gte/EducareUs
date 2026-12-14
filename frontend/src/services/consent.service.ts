import { apiData } from '@/lib/api-client';
import type { ConsentPolicyItem, ConsentType } from '@/types/api';

export interface UserConsentItem {
  consentType: ConsentType;
  version: string;
  title: string;
  isMandatory: boolean;
  isGranted: boolean;
  acceptedAt: string;
  withdrawnAt: string | null;
}

export const consentService = {
  listPolicies() {
    return apiData<ConsentPolicyItem[]>('/consent/policies', {
      skipAuthRefresh: true,
    });
  },

  getMyConsents() {
    return apiData<UserConsentItem[]>('/consent/me');
  },

  updateOptionalConsent(consentType: ConsentType, isGranted: boolean) {
    return apiData<UserConsentItem>('/consent/me', {
      method: 'PATCH',
      body: JSON.stringify({ consentType, isGranted }),
    });
  },

  requestAccountDeletion(payload: { reason?: string; password?: string }) {
    return apiData<{
      id: string;
      status: string;
      requestedAt: string;
      retentionUntil: string;
    }>('/consent/deletion-request', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
