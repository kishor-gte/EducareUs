import type { OtpPurpose } from '../../common/enums/error-code.enum';

export interface SmsDeliveryResult {
  provider: string;
  delivered: boolean;
  messageId?: string;
}

export interface SmsOtpPayload {
  mobileNumber: string;
  otp: string;
  purpose: OtpPurpose;
  expirySeconds: number;
}

export interface ISmsProvider {
  sendOtp(payload: SmsOtpPayload): Promise<SmsDeliveryResult>;
}
