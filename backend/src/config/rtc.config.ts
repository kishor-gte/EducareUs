import { registerAs } from '@nestjs/config';

export const rtcConfig = registerAs('rtc', () => ({
  stunUrls: (
    process.env.STUN_URLS ??
    'stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302'
  )
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean),
  turnUrls: (process.env.TURN_URLS ?? '')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean),
  turnStaticSecret: process.env.TURN_STATIC_SECRET ?? '',
  turnCredentialTtlSeconds: Number(
    process.env.TURN_CREDENTIAL_TTL_SECONDS ?? 3600,
  ),
  callRingTimeoutSeconds: Number(process.env.CALL_RING_TIMEOUT_SECONDS ?? 30),
  callMediaConnectTimeoutSeconds: Number(
    process.env.CALL_MEDIA_CONNECT_TIMEOUT_SECONDS ?? 25,
  ),
  callReconnectGraceSeconds: Number(
    process.env.CALL_RECONNECT_GRACE_SECONDS ?? 15,
  ),
}));
