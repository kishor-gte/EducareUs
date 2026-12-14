export type EmailTemplateKind =
  | 'EMAIL_VERIFICATION'
  | 'PASSWORD_RESET'
  | 'SECURITY_ALERT'
  | 'REGISTRATION_OTP'
  | 'REGISTRATION_WELCOME';

export interface EmailDispatchPayload {
  to: string;
  subject: string;
  template: EmailTemplateKind;
  textBody: string;
  htmlBody?: string;
  /** Test-only metadata for automated test verification; never logged in production */
  testToken?: string;
}

export interface EmailDeliveryResult {
  provider: string;
  delivered: boolean;
  messageId?: string;
}
