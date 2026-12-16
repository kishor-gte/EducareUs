import { apiData } from '@/lib/api-client';

export interface IceServerConfig {
  iceServers: RTCIceServer[];
  ringTimeoutSeconds: number;
  mediaConnectTimeoutSeconds: number;
  reconnectGraceSeconds: number;
}

export interface PeerPresenceResponse {
  userId: string;
  online: boolean;
  busy: boolean;
}

export interface CallSessionRecord {
  id: string;
  callerUserId: string;
  receiverUserId: string;
  isOutgoing: boolean;
  callType: 'VOICE' | 'VIDEO';
  status:
    | 'INITIATED'
    | 'RINGING'
    | 'ACCEPTED'
    | 'CONNECTING'
    | 'CONNECTED'
    | 'RECONNECTING'
    | 'DECLINED'
    | 'CANCELLED'
    | 'MISSED'
    | 'ENDED'
    | 'FAILED'
    | 'DISCONNECTED';
  initiatedAt: string;
  connectedAt: string | null;
  endedAt: string | null;
  durationSeconds: number;
  terminationReason: string | null;
}

export const callsService = {
  getIceServers() {
    return apiData<IceServerConfig>('/calls/ice-servers');
  },

  getPeerPresence(peerUserId: string) {
    return apiData<PeerPresenceResponse>(`/calls/presence/${peerUserId}`);
  },

  getActiveCall() {
    return apiData<Record<string, unknown> | null>('/calls/active');
  },
};
