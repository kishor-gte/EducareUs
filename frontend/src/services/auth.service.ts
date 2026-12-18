import {
  apiData,
  refreshAccessToken,
  setAccessToken,
} from '@/lib/api-client';
import type {
  AuthSessionResponse,
  AuthUserSummary,
  OtpPurpose,
  UserSessionItem,
} from '@/types/api';

export interface RegisterStudentPayload {
  fullName: string;
  mobileNumber: string;
  email?: string;
  password: string;
  confirmPassword: string;
  termsAccepted: boolean;
  privacyAccepted: boolean;
  marketingOptIn?: boolean;
}

export interface RegisterStudentResult {
  userId: string;
  accountStatus: string;
  verificationRequired: boolean;
  maskedMobileNumber: string;
  otpExpiresInSeconds: number;
  resendCooldownSeconds: number;
}

export const authService = {
  registerStudent(payload: RegisterStudentPayload) {
    return apiData<RegisterStudentResult>('/auth/register/student', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  sendOtp(mobileNumber: string, purpose: OtpPurpose) {
    return apiData<{
      dispatched: boolean;
      expiresInSeconds: number;
      cooldownSeconds: number;
    }>('/auth/otp/send', {
      method: 'POST',
      body: JSON.stringify({ mobileNumber, purpose }),
    });
  },

  resendOtp(mobileNumber: string, purpose: OtpPurpose) {
    return apiData<{
      dispatched: boolean;
      expiresInSeconds: number;
      cooldownSeconds: number;
    }>('/auth/otp/resend', {
      method: 'POST',
      body: JSON.stringify({ mobileNumber, purpose }),
    });
  },

  async verifyOtp(payload: {
    mobileNumber: string;
    otp: string;
    purpose: OtpPurpose;
    deviceName?: string;
  }): Promise<{ verified: boolean; accountActivated: boolean }> {
    return apiData<{ verified: boolean; accountActivated: boolean }>(
      '/auth/otp/verify',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  async loginStudent(payload: {
    email?: string;
    mobileNumber?: string;
    password: string;
    deviceName?: string;
  }): Promise<AuthSessionResponse> {
    const data = await apiData<AuthSessionResponse>('/auth/student/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAccessToken(data.accessToken);
    return data;
  },

  async loginCounselor(payload: {
    email: string;
    password: string;
    deviceName?: string;
  }): Promise<AuthSessionResponse> {
    const data = await apiData<AuthSessionResponse>('/auth/counselor/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAccessToken(data.accessToken);
    return data;
  },

  async loginStudentOtp(payload: {
    mobileNumber: string;
    otp: string;
    deviceName?: string;
  }): Promise<AuthSessionResponse> {
    const data = await apiData<AuthSessionResponse>('/auth/student/login/otp', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAccessToken(data.accessToken);
    return data;
  },

  async loginAdmin(payload: {
    email: string;
    password: string;
    deviceName?: string;
  }): Promise<
    | {
        mfaRequired: true;
        challengeToken: string;
        expiresInSeconds: number;
      }
    | ({
        mfaRequired: false;
        mfaEnrolmentRequired: boolean;
      } & AuthSessionResponse)
  > {
    const data = await apiData<
      | {
          mfaRequired: true;
          challengeToken: string;
          expiresInSeconds: number;
        }
      | ({
          mfaRequired: false;
          mfaEnrolmentRequired: boolean;
        } & AuthSessionResponse)
    >('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!data.mfaRequired && data.accessToken) {
      setAccessToken(data.accessToken);
    }
    return data;
  },

  async verifyAdminMfa(payload: {
    challengeToken: string;
    totpCode?: string;
    recoveryCode?: string;
    deviceName?: string;
  }): Promise<AuthSessionResponse> {
    const data = await apiData<AuthSessionResponse>('/auth/admin/mfa/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAccessToken(data.accessToken);
    return data;
  },

  enrollAdminMfa() {
    return apiData<{
      method: string;
      otpauthUri: string;
      manualEntryKey: string;
      expiresInSeconds: number;
    }>('/auth/admin/mfa/enroll', {
      method: 'POST',
    });
  },

  async confirmAdminMfa(totpCode: string) {
    const data = await apiData<{
      mfaEnabled: boolean;
      recoveryCodes: string[];
      accessToken: string;
    }>('/auth/admin/mfa/confirm', {
      method: 'POST',
      body: JSON.stringify({ totpCode }),
    });
    setAccessToken(data.accessToken);
    return data;
  },

  async refresh(): Promise<{ accessToken: string } | null> {
    const token = await refreshAccessToken();
    return token ? { accessToken: token } : null;
  },

  async logout(): Promise<void> {
    try {
      await apiData<{ loggedOut: boolean }>('/auth/logout', {
        method: 'POST',
        skipAuthRefresh: true,
      });
    } finally {
      setAccessToken(null);
    }
  },

  async logoutAll(): Promise<{ revokedSessions: number }> {
    const data = await apiData<{ revokedSessions: number }>(
      '/auth/logout-all',
      { method: 'POST' },
    );
    setAccessToken(null);
    return data;
  },

  getMe() {
    return apiData<AuthUserSummary>('/auth/me');
  },

  listSessions() {
    return apiData<UserSessionItem[]>('/auth/sessions');
  },

  revokeSession(sessionId: string) {
    return apiData<{ revoked: boolean; sessionId: string }>(
      `/auth/sessions/${sessionId}`,
      { method: 'DELETE' },
    );
  },

  sendEmailVerification() {
    return apiData<{ sent?: boolean; alreadyVerified?: boolean }>(
      '/auth/email/send-verification',
      { method: 'POST' },
    );
  },

  verifyEmail(token: string) {
    return apiData<{ verified: boolean }>('/auth/email/verify', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  },

  forgotPassword(email: string) {
    return apiData<{ accepted: boolean }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  resetPassword(payload: {
    token: string;
    newPassword: string;
    confirmPassword: string;
  }) {
    return apiData<{ reset: boolean }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  changePassword(payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
    revokeOtherSessions?: boolean;
  }) {
    return apiData<{ changed: boolean }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
