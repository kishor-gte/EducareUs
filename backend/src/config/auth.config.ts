import { registerAs } from '@nestjs/config';

export const authConfig = registerAs('auth', () => ({
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET ?? '',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET ?? '',
  jwtAccessExpiry: process.env.JWT_ACCESS_EXPIRY ?? '15m',
  jwtRefreshExpiry: process.env.JWT_REFRESH_EXPIRY ?? '7d',
  jwtIssuer: process.env.JWT_ISSUER ?? 'educareus',
  jwtAudience: process.env.JWT_AUDIENCE ?? 'educareus-api',
  otpProvider: process.env.OTP_PROVIDER ?? 'test',
  otpExpirySeconds: Number(process.env.OTP_EXPIRY_SECONDS ?? 300),
  otpResendCooldownSeconds: Number(
    process.env.OTP_RESEND_COOLDOWN_SECONDS ?? 60,
  ),
  otpMaxAttempts: Number(process.env.OTP_MAX_ATTEMPTS ?? 5),
  otpMaxSendsPerWindow: Number(process.env.OTP_MAX_SENDS_PER_WINDOW ?? 5),
  otpSendWindowSeconds: Number(process.env.OTP_SEND_WINDOW_SECONDS ?? 3600),
  otpHashSecret: process.env.OTP_HASH_SECRET ?? '',
  smsProvider: process.env.SMS_PROVIDER ?? 'test',
  smsApiKey: process.env.SMS_API_KEY ?? '',
  smsSenderId: process.env.SMS_SENDER_ID ?? '',
  smsTemplateId: process.env.SMS_TEMPLATE_ID ?? '',
  emailProvider: process.env.EMAIL_PROVIDER ?? 'test',
  smtpHost: process.env.SMTP_HOST ?? '',
  smtpPort: Number(process.env.SMTP_PORT ?? 587),
  smtpUser: process.env.SMTP_USER ?? '',
  smtpPassword: process.env.SMTP_PASSWORD ?? process.env.SMTP_PASS ?? '',
  smtpFrom: process.env.SMTP_FROM ?? 'no-reply@educareus.local',
  emailVerificationExpiry: process.env.EMAIL_VERIFICATION_EXPIRY ?? '24h',
  passwordResetExpiry: process.env.PASSWORD_RESET_EXPIRY ?? '30m',
  authCookieSecure:
    (process.env.AUTH_COOKIE_SECURE ?? 'false').toLowerCase() === 'true',
  authCookieSameSite: (process.env.AUTH_COOKIE_SAME_SITE ?? 'lax') as
    'lax' | 'strict' | 'none',
  mfaEncryptionKey: process.env.MFA_ENCRYPTION_KEY ?? '',
}));
