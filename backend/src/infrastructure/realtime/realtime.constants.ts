export const CALL_LIFECYCLE_QUEUE = 'call-lifecycle';

export type CallLifecycleJobName =
  | 'ring-timeout'
  | 'media-connect-timeout'
  | 'disconnect-grace'
  | 'quota-exhausted';

export interface CallLifecycleJobPayload {
  callId: string;
  userId?: string;
}
