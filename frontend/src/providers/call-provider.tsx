'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import Image from 'next/image';
import { useQueryClient } from '@tanstack/react-query';
import {
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Phone,
  PhoneIncoming,
  PhoneOff,
  RefreshCw,
  Speaker,
  SwitchCamera,
  Video,
  VideoOff,
  WifiOff,
} from 'lucide-react';
import { io, type Socket } from 'socket.io-client';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  getAccessToken,
  refreshAccessToken,
  subscribeAccessToken,
} from '@/lib/api-client';
import { getApiOrigin, getSocketOrigin } from '@/lib/env';
import {
  startIncomingRingtone,
  startOutgoingRingback,
  stopRingtone,
} from '@/lib/ringtone';
import { SubscriptionModal } from '@/components/messages/subscription-modal';
import { useAuth } from '@/providers/auth-provider';
import { callsService } from '@/services/calls.service';
import type { CommunicationQuota } from '@/services/subscriptions.service';

export type CallType = 'VOICE' | 'VIDEO';

type CallPhase =
  | 'IDLE'
  | 'CALLING'
  | 'RINGING_OUTGOING'
  | 'RINGING_INCOMING'
  | 'CONNECTING'
  | 'CONNECTED'
  | 'RECONNECTING';

interface ServerCallState {
  callId: string;
  assignmentId: string;
  callerUserId: string;
  receiverUserId: string;
  callerName: string;
  callerRole: 'STUDENT' | 'COUNSELOR';
  callerAvatarUrl: string | null;
  receiverName: string;
  receiverRole: 'STUDENT' | 'COUNSELOR';
  receiverAvatarUrl: string | null;
  callType: CallType;
  status: string;
  ringExpiresAt?: string | null;
  connectedAt?: string | null;
  dismissOtherTabs?: boolean;
}

interface CallAckResponse {
  ok: boolean;
  callId?: string;
  status?: string;
  ringExpiresAt?: string;
  code?: string;
  message?: string;
}

interface CallState {
  phase: CallPhase;
  callId: string | null;
  callType: CallType;
  isOutgoing: boolean;
  peerUserId: string | null;
  peerName: string;
  peerRole: 'STUDENT' | 'COUNSELOR' | null;
  peerAvatarUrl: string | null;
  elapsedSeconds: number;
  ringSecondsLeft: number;
  remoteMuted: boolean;
  remoteCameraOff: boolean;
}

export interface PeerMessagesPresence {
  inMessagesPage: boolean;
  peerUserIds: string[];
}

interface CallContextValue {
  callPhase: CallPhase;
  isSocketConnected: boolean;
  onlinePeers: Record<string, boolean>;
  peerMessagesPresence: Record<string, PeerMessagesPresence>;
  studentQuota: CommunicationQuota | null;
  quotasByStudent: Record<string, CommunicationQuota>;
  seedPeerPresence: (userId: string, online: boolean) => void;
  seedQuota: (quota: CommunicationQuota | null | undefined) => void;
  enterMessagesPage: (peerUserId?: string | null) => void;
  leaveMessagesPage: () => void;
  openSubscriptionModal: () => void;
  startCall: (params: {
    targetUserId: string;
    callType: CallType;
    targetName: string;
    targetRole: 'STUDENT' | 'COUNSELOR';
    targetAvatarUrl?: string | null;
  }) => void;
}

const CallContext = createContext<CallContextValue | undefined>(undefined);

const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

function resolveAvatarSrc(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.includes('/students/me/profile-photo')) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/')) {
    return `${getApiOrigin()}${url}`;
  }
  return url;
}

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'U'
  );
}

function CallProviderInner({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const userRole = user?.role ?? null;
  const queryClient = useQueryClient();

  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const [onlinePeers, setOnlinePeers] = useState<Record<string, boolean>>({});
  const [peerMessagesPresence, setPeerMessagesPresence] = useState<
    Record<string, PeerMessagesPresence>
  >({});
  const [studentQuota, setStudentQuota] = useState<CommunicationQuota | null>(
    null,
  );
  const [quotasByStudent, setQuotasByStudent] = useState<
    Record<string, CommunicationQuota>
  >({});
  const [subscriptionModalOpen, setSubscriptionModalOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [audioOutputs, setAudioOutputs] = useState<MediaDeviceInfo[]>([]);
  const [selectedSinkId, setSelectedSinkId] = useState<string>('');

  const [callState, setCallState] = useState<CallState>({
    phase: 'IDLE',
    callId: null,
    callType: 'VOICE',
    isOutgoing: false,
    peerUserId: null,
    peerName: '',
    peerRole: null,
    peerAvatarUrl: null,
    elapsedSeconds: 0,
    ringSecondsLeft: 30,
    remoteMuted: false,
    remoteCameraOff: false,
  });

  const socketRef = useRef<Socket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const pendingCandidatesRef = useRef<
    Array<{ callId: string; candidate: RTCIceCandidateInit }>
  >([]);
  const pendingOfferRef = useRef<{
    callId: string;
    sdp: RTCSessionDescriptionInit;
  } | null>(null);
  const cancelledBeforeRingRef = useRef(false);
  const iceRestartAttemptedRef = useRef(false);
  const isReconnectingRef = useRef(false);
  const lastAuthRefreshAtRef = useRef(0);
  const consecutiveAuthFailuresRef = useRef(0);
  const lastErrorToastRef = useRef<{ msg: string; at: number }>({
    msg: '',
    at: 0,
  });
  const facingModeRef = useRef(facingMode);
  const studentQuotaRef = useRef(studentQuota);
  const callStateRef = useRef(callState);
  const activeMessagesPageRef = useRef<{
    active: boolean;
    peerUserId: string | null;
  }>({ active: false, peerUserId: null });

  useEffect(() => {
    facingModeRef.current = facingMode;
  }, [facingMode]);

  useEffect(() => {
    studentQuotaRef.current = studentQuota;
  }, [studentQuota]);

  useEffect(() => {
    callStateRef.current = callState;
  }, [callState]);

  const showErrorOnce = useCallback((message: string) => {
    const now = Date.now();
    if (
      lastErrorToastRef.current.msg === message &&
      now - lastErrorToastRef.current.at < 1500
    ) {
      return;
    }
    lastErrorToastRef.current = { msg: message, at: now };
    toast.error(message);
  }, []);

  const videoContainerRef = useRef<HTMLDivElement | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

  const attachStreamsToElements = useCallback(() => {
    if (localVideoRef.current && localStreamRef.current) {
      if (localVideoRef.current.srcObject !== localStreamRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
      }
      void localVideoRef.current.play().catch(() => {});
    }
    if (remoteVideoRef.current && remoteStreamRef.current) {
      remoteVideoRef.current.muted = true;
      if (remoteVideoRef.current.srcObject !== remoteStreamRef.current) {
        remoteVideoRef.current.srcObject = remoteStreamRef.current;
      }
      void remoteVideoRef.current.play().catch(() => {});
    }
    if (remoteAudioRef.current && remoteStreamRef.current) {
      if (remoteAudioRef.current.srcObject !== remoteStreamRef.current) {
        remoteAudioRef.current.srcObject = remoteStreamRef.current;
      }
      void remoteAudioRef.current.play().catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (callState.phase !== 'IDLE') {
      attachStreamsToElements();
    }
  }, [
    callState.phase,
    callState.callType,
    minimized,
    attachStreamsToElements,
  ]);

  const cleanupMediaAndPeer = useCallback(() => {
    stopRingtone();
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.oniceconnectionstatechange = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    remoteStreamRef.current = null;
    pendingCandidatesRef.current = [];
    pendingOfferRef.current = null;
    iceRestartAttemptedRef.current = false;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
    setMuted(false);
    setCameraOff(false);
    setMinimized(false);
  }, []);

  const resetCall = useCallback(() => {
    cancelledBeforeRingRef.current = false;
    cleanupMediaAndPeer();
    setCallState({
      phase: 'IDLE',
      callId: null,
      callType: 'VOICE',
      isOutgoing: false,
      peerUserId: null,
      peerName: '',
      peerRole: null,
      peerAvatarUrl: null,
      elapsedSeconds: 0,
      ringSecondsLeft: 30,
      remoteMuted: false,
      remoteCameraOff: false,
    });
  }, [cleanupMediaAndPeer]);

  const invalidateChatQueries = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['student-messages'] });
    void queryClient.invalidateQueries({
      queryKey: ['counselor-student-messages'],
    });
    void queryClient.invalidateQueries({
      queryKey: ['counselor-message-threads'],
    });
  }, [queryClient]);

  const seedPeerPresence = useCallback((peerId: string, online: boolean) => {
    setOnlinePeers((prev) =>
      prev[peerId] !== undefined ? prev : { ...prev, [peerId]: online },
    );
  }, []);

  const seedQuota = useCallback(
    (quota: CommunicationQuota | null | undefined) => {
      if (!quota) return;
      setQuotasByStudent((prev) => ({ ...prev, [quota.studentUserId]: quota }));
      if (quota.studentUserId === userId) {
        setStudentQuota(quota);
      }
    },
    [userId],
  );

  const openSubscriptionModal = useCallback(() => {
    setSubscriptionModalOpen(true);
  }, []);

  const enterMessagesPage = useCallback((peerUserId?: string | null) => {
    const nextPeer = peerUserId ?? null;
    activeMessagesPageRef.current = { active: true, peerUserId: nextPeer };
    if (socketRef.current?.connected) {
      socketRef.current.emit('messages:enter', { peerUserId: nextPeer });
    }
  }, []);

  const leaveMessagesPage = useCallback(() => {
    activeMessagesPageRef.current = { active: false, peerUserId: null };
    if (socketRef.current?.connected) {
      socketRef.current.emit('messages:leave');
    }
  }, []);

  const refreshAudioOutputs = useCallback(async () => {
    if (!navigator?.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      setAudioOutputs(devices.filter((d) => d.kind === 'audiooutput'));
    } catch {
      // ignore unsupported device enumeration
    }
  }, []);

  const acquireLocalMedia = useCallback(
    async (callType: CallType, mode: 'user' | 'environment' = 'user') => {
      if (!navigator?.mediaDevices?.getUserMedia) {
        throw new Error('MEDIA_UNAVAILABLE');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video:
          callType === 'VIDEO'
            ? {
                facingMode: mode,
                width: { ideal: 1280 },
                height: { ideal: 720 },
              }
            : false,
      });
      void refreshAudioOutputs();
      return stream;
    },
    [refreshAudioOutputs],
  );

  const formatMediaError = useCallback(
    (err: unknown, callType: CallType): string => {
      if (err instanceof Error && err.message === 'MEDIA_UNAVAILABLE') {
        return 'Camera and microphone access requires HTTPS or localhost.';
      }
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        return callType === 'VIDEO'
          ? 'Camera or microphone access was denied.'
          : 'Microphone access was denied.';
      }
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        return callType === 'VIDEO'
          ? 'No microphone or camera detected.'
          : 'No microphone detected.';
      }
      if (name === 'NotReadableError' || name === 'TrackStartError') {
        return 'Microphone or camera is currently in use by another application.';
      }
      return 'Unable to access microphone/camera. Please check your browser permissions.';
    },
    [],
  );

  const flushPendingCandidates = useCallback(
    async (pc: RTCPeerConnection, callId: string) => {
      const matching = pendingCandidatesRef.current.filter(
        (item) => item.callId === callId,
      );
      pendingCandidatesRef.current = pendingCandidatesRef.current.filter(
        (item) => item.callId !== callId,
      );
      for (const item of matching) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(item.candidate));
        } catch {
          // ignore stale/invalid ICE candidate
        }
      }
    },
    [],
  );

  const setupPeerConnection = useCallback(
    async (
      callId: string,
      callType: CallType,
      isInitiator: boolean,
      existingStream?: MediaStream,
    ): Promise<boolean> => {
      try {
        const stream =
          existingStream ??
          (await acquireLocalMedia(callType, facingModeRef.current));
        localStreamRef.current = stream;

        let iceServers: RTCIceServer[] = DEFAULT_ICE_SERVERS;
        try {
          const cfg = await callsService.getIceServers();
          if (cfg.iceServers?.length) {
            iceServers = cfg.iceServers;
          }
        } catch {
          // fallback to default STUN servers
        }

        const pc = new RTCPeerConnection({ iceServers });
        pcRef.current = pc;

        const remoteStream = new MediaStream();
        remoteStreamRef.current = remoteStream;

        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });

        pc.ontrack = (event) => {
          const addUnique = (track: MediaStreamTrack) => {
            if (!remoteStream.getTracks().some((t) => t.id === track.id)) {
              remoteStream.addTrack(track);
            }
          };
          if (event.track) addUnique(event.track);
          event.streams[0]?.getTracks().forEach(addUnique);
          attachStreamsToElements();
        };

        pc.onicecandidate = (event) => {
          if (event.candidate && socketRef.current?.connected) {
            socketRef.current.emit('call:ice-candidate', {
              callId,
              candidate: event.candidate.toJSON(),
            });
          }
        };

        const handleStateChange = () => {
          const conn = pc.connectionState;
          const ice = pc.iceConnectionState;

          if (conn === 'connected' || ice === 'connected' || ice === 'completed') {
            setCallState((prev) =>
              prev.callId === callId && prev.phase !== 'CONNECTED'
                ? { ...prev, phase: 'CONNECTED' }
                : prev,
            );
            socketRef.current?.emit('call:connected', { callId });
          } else if (ice === 'disconnected' || conn === 'disconnected') {
            setCallState((prev) =>
              prev.callId === callId && prev.phase === 'CONNECTED'
                ? { ...prev, phase: 'RECONNECTING' }
                : prev,
            );
            socketRef.current?.emit('call:reconnecting', { callId });
          } else if (ice === 'failed' && !iceRestartAttemptedRef.current) {
            iceRestartAttemptedRef.current = true;
            if (isInitiator) {
              void (async () => {
                try {
                  pc.restartIce();
                  const offer = await pc.createOffer({ iceRestart: true });
                  await pc.setLocalDescription(offer);
                  socketRef.current?.emit('call:offer', {
                    callId,
                    sdp: offer,
                  });
                } catch {
                  // handled by failed state
                }
              })();
            }
          } else if (conn === 'failed') {
            showErrorOnce('Unable to establish a connection.');
            socketRef.current?.emit('call:failed', {
              callId,
              reason: 'WEBRTC_FAILED',
            });
            resetCall();
          }
        };

        pc.oniceconnectionstatechange = handleStateChange;
        pc.onconnectionstatechange = handleStateChange;

        if (typeof window !== 'undefined') {
          (
            window as unknown as {
              __EDUCAREUS_CALL_DIAGNOSTICS__?: Record<string, unknown>;
            }
          ).__EDUCAREUS_CALL_DIAGNOSTICS__ = {
            callId,
            iceServersCount: iceServers.length,
            getStates: () => ({
              signalingState: pc.signalingState,
              iceGatheringState: pc.iceGatheringState,
              iceConnectionState: pc.iceConnectionState,
              connectionState: pc.connectionState,
            }),
            getStatsSummary: async () => {
              const stats = await pc.getStats();
              const summary: Record<string, unknown> = {};
              stats.forEach((report) => {
                if (
                  report.type === 'outbound-rtp' ||
                  report.type === 'inbound-rtp'
                ) {
                  const key = `${report.type}:${report.kind ?? 'unknown'}`;
                  summary[key] = {
                    bytesSent: report.bytesSent,
                    bytesReceived: report.bytesReceived,
                    packetsSent: report.packetsSent,
                    packetsReceived: report.packetsReceived,
                  };
                } else if (
                  report.type === 'candidate-pair' &&
                  report.state === 'succeeded'
                ) {
                  summary.succeededCandidatePair = {
                    state: report.state,
                    currentRoundTripTime: report.currentRoundTripTime,
                  };
                }
              });
              return summary;
            },
          };
        }

        attachStreamsToElements();

        socketRef.current?.emit('call:connecting', { callId });

        if (isInitiator) {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socketRef.current?.emit('call:offer', {
            callId,
            sdp: offer,
          });
        } else if (
          pendingOfferRef.current &&
          pendingOfferRef.current.callId === callId
        ) {
          const buffered = pendingOfferRef.current;
          pendingOfferRef.current = null;
          await pc.setRemoteDescription(new RTCSessionDescription(buffered.sdp));
          await flushPendingCandidates(pc, callId);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socketRef.current?.emit('call:answer', {
            callId,
            sdp: answer,
          });
        }

        return true;
      } catch (err) {
        toast.error(formatMediaError(err, callType));
        if (callId) {
          socketRef.current?.emit('call:failed', {
            callId,
            reason: 'MEDIA_ACQUISITION_FAILED',
          });
        }
        resetCall();
        return false;
      }
    },
    [
      acquireLocalMedia,
      attachStreamsToElements,
      flushPendingCandidates,
      formatMediaError,
      resetCall,
      showErrorOnce,
    ],
  );

  // Global authenticated Socket.IO connection for STUDENT / COUNSELOR / ADMIN
  useEffect(() => {
    if (
      !userId ||
      (userRole !== 'STUDENT' &&
        userRole !== 'COUNSELOR' &&
        userRole !== 'ADMIN')
    ) {
      return;
    }

    let disposed = false;
    const socket = io(`${getSocketOrigin()}/messages`, {
      auth: (cb) => {
        cb({ token: getAccessToken() });
      },
      autoConnect: false,
      withCredentials: true,
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
      reconnectionDelayMax: 15000,
    });
    socketRef.current = socket;

    const connectWithValidToken = async () => {
      if (disposed || socketRef.current !== socket || socket.connected) return;
      let token = getAccessToken();
      if (!token) {
        token = await refreshAccessToken();
      }
      if (!disposed && token && socketRef.current === socket && !socket.connected) {
        socket.connect();
      }
    };

    const reconnectWithFreshToken = async () => {
      if (
        disposed ||
        isReconnectingRef.current ||
        socketRef.current !== socket
      ) {
        return;
      }
      const now = Date.now();
      if (now - lastAuthRefreshAtRef.current < 15_000) {
        return;
      }
      if (consecutiveAuthFailuresRef.current >= 2) {
        return;
      }
      isReconnectingRef.current = true;
      lastAuthRefreshAtRef.current = now;
      try {
        const fresh = await refreshAccessToken();
        if (!fresh) {
          consecutiveAuthFailuresRef.current += 1;
          if (consecutiveAuthFailuresRef.current >= 2) {
            showErrorOnce('Session expired. Please sign in again.');
          }
          return;
        }
        consecutiveAuthFailuresRef.current = 0;
        if (!disposed && socketRef.current === socket && !socket.connected) {
          socket.connect();
        }
      } finally {
        isReconnectingRef.current = false;
      }
    };

    socket.on('connect', () => {
      if (disposed) return;
      consecutiveAuthFailuresRef.current = 0;
      setIsSocketConnected(true);
      socket.emit('call:state-sync');
      if (activeMessagesPageRef.current.active) {
        socket.emit('messages:enter', {
          peerUserId: activeMessagesPageRef.current.peerUserId,
        });
      }
    });

    socket.on('disconnect', (reason) => {
      if (!disposed) setIsSocketConnected(false);
      if (reason === 'io server disconnect') {
        void reconnectWithFreshToken();
      }
    });

    socket.on('connect_error', (err) => {
      if (!disposed) setIsSocketConnected(false);
      const msg = err instanceof Error ? err.message : '';
      const isAuthFailure = /UNAUTHORIZED|jwt expired|invalid token/i.test(msg);
      if (isAuthFailure || !getAccessToken()) {
        void reconnectWithFreshToken();
      }
    });

    socket.on('presence:online', (data: { userId: string }) => {
      if (data?.userId) {
        setOnlinePeers((prev) => ({ ...prev, [data.userId]: true }));
      }
    });

    socket.on('presence:offline', (data: { userId: string }) => {
      if (data?.userId) {
        setOnlinePeers((prev) => ({ ...prev, [data.userId]: false }));
        setPeerMessagesPresence((prev) => ({
          ...prev,
          [data.userId]: { inMessagesPage: false, peerUserIds: [] },
        }));
      }
    });

    socket.on(
      'messages:peer-status',
      (data: {
        userId: string;
        inMessagesPage: boolean;
        peerUserIds?: string[];
      }) => {
        if (data?.userId) {
          setPeerMessagesPresence((prev) => ({
            ...prev,
            [data.userId]: {
              inMessagesPage: Boolean(data.inMessagesPage),
              peerUserIds: Array.isArray(data.peerUserIds)
                ? data.peerUserIds
                : [],
            },
          }));
        }
      },
    );

    socket.on('message:new', (payload: unknown) => {
      window.dispatchEvent(
        new CustomEvent('educareus:message', { detail: payload }),
      );
      invalidateChatQueries();
    });

    socket.on('message:deleted', (payload: unknown) => {
      window.dispatchEvent(
        new CustomEvent('educareus:message-deleted', { detail: payload }),
      );
      invalidateChatQueries();
    });

    socket.on('admin-message:new', (payload: unknown) => {
      window.dispatchEvent(
        new CustomEvent('educareus:admin-message', { detail: payload }),
      );
      void queryClient.invalidateQueries({
        queryKey: ['admin-unread-messages-count'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['counselor-admin-unread-messages-count'],
      });
    });

    socket.on('admin-message:deleted', (payload: unknown) => {
      window.dispatchEvent(
        new CustomEvent('educareus:admin-message-deleted', { detail: payload }),
      );
      void queryClient.invalidateQueries({
        queryKey: ['admin-unread-messages-count'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['counselor-admin-unread-messages-count'],
      });
    });

    socket.on('call:history-updated', () => {
      invalidateChatQueries();
    });

    socket.on('call:ringing', (data: ServerCallState) => {
      if (cancelledBeforeRingRef.current) {
        cancelledBeforeRingRef.current = false;
        socket.emit('call:cancel', { callId: data.callId });
        resetCall();
        return;
      }
      const secs = data.ringExpiresAt
        ? Math.max(
            1,
            Math.ceil(
              (new Date(data.ringExpiresAt).getTime() - Date.now()) / 1000,
            ),
          )
        : 30;
      setCallState((prev) => ({
        ...prev,
        phase: 'RINGING_OUTGOING',
        callId: data.callId,
        callType: data.callType,
        isOutgoing: true,
        peerUserId: data.receiverUserId,
        peerName: data.receiverName,
        peerRole: data.receiverRole,
        peerAvatarUrl: resolveAvatarSrc(data.receiverAvatarUrl),
        ringSecondsLeft: secs,
      }));
      startOutgoingRingback();
    });

    socket.on('call:incoming', (data: ServerCallState) => {
      if (userRole === 'STUDENT' && studentQuotaRef.current?.isExhausted) {
        setSubscriptionModalOpen(true);
        showErrorOnce(
          'Your 5-minute free time is up. Please take a subscription to continue.',
        );
        return;
      }
      if (callStateRef.current.phase !== 'IDLE') {
        socket.emit('call:reject', { callId: data.callId });
        return;
      }
      const secs = data.ringExpiresAt
        ? Math.max(
            1,
            Math.ceil(
              (new Date(data.ringExpiresAt).getTime() - Date.now()) / 1000,
            ),
          )
        : 30;
      setCallState({
        phase: 'RINGING_INCOMING',
        callId: data.callId,
        callType: data.callType,
        isOutgoing: false,
        peerUserId: data.callerUserId,
        peerName: data.callerName,
        peerRole: data.callerRole,
        peerAvatarUrl: resolveAvatarSrc(data.callerAvatarUrl),
        elapsedSeconds: 0,
        ringSecondsLeft: secs,
        remoteMuted: false,
        remoteCameraOff: false,
      });
      startIncomingRingtone();

      if (
        typeof document !== 'undefined' &&
        document.hidden &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(
            `Incoming ${data.callType === 'VIDEO' ? 'Video' : 'Voice'} Call`,
            { body: `${data.callerName} is calling you on EducareUs.` },
          );
        } catch {
          // ignore notification error
        }
      }
    });

    socket.on('call:accept', (data: ServerCallState) => {
      stopRingtone();
      const wasOutgoing = data.callerUserId === userId;
      setCallState((prev) => ({
        ...prev,
        phase: 'CONNECTING',
        callId: data.callId,
        callType: data.callType,
        isOutgoing: wasOutgoing,
        peerUserId: wasOutgoing ? data.receiverUserId : data.callerUserId,
        peerName: wasOutgoing ? data.receiverName : data.callerName,
        peerRole: wasOutgoing ? data.receiverRole : data.callerRole,
        peerAvatarUrl: resolveAvatarSrc(
          wasOutgoing ? data.receiverAvatarUrl : data.callerAvatarUrl,
        ),
        elapsedSeconds: 0,
      }));

      if (wasOutgoing) {
        void setupPeerConnection(
          data.callId,
          data.callType,
          true,
          localStreamRef.current ?? undefined,
        );
      }
    });

    socket.on('call:connecting', (data: ServerCallState) => {
      setCallState((prev) =>
        prev.callId === data.callId && prev.phase !== 'CONNECTED'
          ? { ...prev, phase: 'CONNECTING' }
          : prev,
      );
    });

    socket.on('call:connected', (data: ServerCallState) => {
      const elapsed = data.connectedAt
        ? Math.max(
            0,
            Math.floor(
              (Date.now() - new Date(data.connectedAt).getTime()) / 1000,
            ),
          )
        : 0;
      setCallState((prev) =>
        prev.callId === data.callId
          ? { ...prev, phase: 'CONNECTED', elapsedSeconds: elapsed }
          : prev,
      );
    });

    socket.on('call:reconnecting', (data: { callId?: string }) => {
      if (data?.callId && callStateRef.current.callId === data.callId) {
        setCallState((prev) => ({ ...prev, phase: 'RECONNECTING' }));
      }
    });

    socket.on(
      'call:offer',
      async (data: {
        callId: string;
        sdp: RTCSessionDescriptionInit;
      }) => {
        if (
          callStateRef.current.callId &&
          data.callId !== callStateRef.current.callId
        ) {
          return;
        }
        const pc = pcRef.current;
        if (!pc) {
          pendingOfferRef.current = { callId: data.callId, sdp: data.sdp };
          return;
        }
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
          await flushPendingCandidates(pc, data.callId);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('call:answer', { callId: data.callId, sdp: answer });
        } catch {
          // ignore transient signaling error
        }
      },
    );

    socket.on(
      'call:answer',
      async (data: {
        callId: string;
        sdp: RTCSessionDescriptionInit;
      }) => {
        if (
          callStateRef.current.callId &&
          data.callId !== callStateRef.current.callId
        ) {
          return;
        }
        const pc = pcRef.current;
        if (!pc) return;
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
          await flushPendingCandidates(pc, data.callId);
        } catch {
          // ignore transient signaling error
        }
      },
    );

    socket.on(
      'call:ice-candidate',
      async (data: {
        callId: string;
        candidate: RTCIceCandidateInit;
      }) => {
        if (
          callStateRef.current.callId &&
          data.callId !== callStateRef.current.callId
        ) {
          return;
        }
        const pc = pcRef.current;
        if (!pc || !pc.remoteDescription) {
          pendingCandidatesRef.current.push({
            callId: data.callId,
            candidate: data.candidate,
          });
          return;
        }
        try {
          await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
        } catch {
          // ignore stale ICE candidate
        }
      },
    );

    socket.on(
      'call:media-state',
      (data: { callId: string; muted?: boolean; cameraOff?: boolean }) => {
        if (callStateRef.current.callId !== data.callId) return;
        setCallState((prev) => ({
          ...prev,
          remoteMuted:
            data.muted !== undefined ? data.muted : prev.remoteMuted,
          remoteCameraOff:
            data.cameraOff !== undefined ? data.cameraOff : prev.remoteCameraOff,
        }));
      },
    );

    socket.on('call:state-sync', (data: ServerCallState | null) => {
      if (!data) return;
      if (data.dismissOtherTabs && callStateRef.current.callId === data.callId) {
        resetCall();
        return;
      }
      if (
        callStateRef.current.phase === 'IDLE' &&
        ['RINGING', 'ACCEPTED', 'CONNECTING', 'CONNECTED', 'RECONNECTING'].includes(
          data.status,
        )
      ) {
        const isOutgoing = data.callerUserId === userId;
        if (data.status === 'RINGING' && !isOutgoing) {
          const secs = data.ringExpiresAt
            ? Math.max(
                1,
                Math.ceil(
                  (new Date(data.ringExpiresAt).getTime() - Date.now()) / 1000,
                ),
              )
            : 30;
          setCallState({
            phase: 'RINGING_INCOMING',
            callId: data.callId,
            callType: data.callType,
            isOutgoing: false,
            peerUserId: data.callerUserId,
            peerName: data.callerName,
            peerRole: data.callerRole,
            peerAvatarUrl: resolveAvatarSrc(data.callerAvatarUrl),
            elapsedSeconds: 0,
            ringSecondsLeft: secs,
            remoteMuted: false,
            remoteCameraOff: false,
          });
        } else if (data.status !== 'RINGING') {
          // Browser reloaded during an active call — offer controlled reconnection
          setCallState({
            phase: 'RECONNECTING',
            callId: data.callId,
            callType: data.callType,
            isOutgoing,
            peerUserId: isOutgoing ? data.receiverUserId : data.callerUserId,
            peerName: isOutgoing ? data.receiverName : data.callerName,
            peerRole: isOutgoing ? data.receiverRole : data.callerRole,
            peerAvatarUrl: resolveAvatarSrc(
              isOutgoing ? data.receiverAvatarUrl : data.callerAvatarUrl,
            ),
            elapsedSeconds: data.connectedAt
              ? Math.max(
                  0,
                  Math.floor(
                    (Date.now() - new Date(data.connectedAt).getTime()) / 1000,
                  ),
                )
              : 0,
            ringSecondsLeft: 0,
            remoteMuted: false,
            remoteCameraOff: false,
          });
          void setupPeerConnection(data.callId, data.callType, isOutgoing);
        }
      }
    });

    const handleTerminal = (data: { callId?: string; message?: string }) => {
      if (
        data?.callId &&
        callStateRef.current.callId &&
        data.callId !== callStateRef.current.callId
      ) {
        return;
      }
      if (data?.message) {
        toast.info(data.message);
      }
      resetCall();
      invalidateChatQueries();
    };

    socket.on('call:timeout', handleTerminal);
    socket.on('call:ended', handleTerminal);
    socket.on('call:failed', (data: { callId?: string; message?: string }) => {
      if (
        data?.callId &&
        callStateRef.current.callId &&
        data.callId !== callStateRef.current.callId
      ) {
        return;
      }
      toast.error(data?.message || 'Unable to establish a connection.');
      resetCall();
      invalidateChatQueries();
    });

    socket.on('call:unavailable', (data: { message?: string }) => {
      showErrorOnce(
        data?.message ||
          'The user is currently offline. Please try again when they are available.',
      );
      resetCall();
      invalidateChatQueries();
    });

    socket.on('call:busy', (data: { message?: string }) => {
      showErrorOnce(data?.message || 'The user is currently on another call.');
      resetCall();
      invalidateChatQueries();
    });

    socket.on('quota:updated', (quota: CommunicationQuota) => {
      if (!quota?.studentUserId) return;
      setQuotasByStudent((prev) => ({ ...prev, [quota.studentUserId]: quota }));
      if (quota.studentUserId === userId) {
        setStudentQuota(quota);
      }
      invalidateChatQueries();
    });

    socket.on(
      'call:quota-exceeded',
      (data: { callId?: string; quota?: CommunicationQuota; message?: string }) => {
        if (data?.quota?.studentUserId) {
          setQuotasByStudent((prev) => ({
            ...prev,
            [data.quota!.studentUserId]: data.quota!,
          }));
          if (data.quota.studentUserId === userId) {
            setStudentQuota(data.quota);
          }
        }
        resetCall();
        invalidateChatQueries();
        if (userRole === 'STUDENT') {
          setSubscriptionModalOpen(true);
        }
        showErrorOnce(
          data?.message ||
            'Your free time is up. Please take a subscription to continue.',
        );
      },
    );

    // Heartbeat every 25 seconds to maintain Redis presence
    const heartbeatTimer = setInterval(() => {
      if (socket.connected) {
        socket.emit('presence:heartbeat');
      }
    }, 25_000);

    const unsubscribeToken = subscribeAccessToken((nextToken) => {
      if (disposed || socketRef.current !== socket) return;
      if (nextToken && !socket.connected) {
        socket.connect();
      } else if (!nextToken) {
        if (callStateRef.current.callId && socket.connected) {
          socket.emit('call:end', {
            callId: callStateRef.current.callId,
            reason: 'USER_LOGOUT',
          });
        }
        resetCall();
        if (socket.connected) {
          socket.disconnect();
        }
      }
    });

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' && !socket.connected) {
        void connectWithValidToken();
      }
    };

    const handleOnline = () => {
      if (!socket.connected) {
        void connectWithValidToken();
      }
    };

    const handleBeforeUnload = () => {
      socket.disconnect();
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('online', handleOnline);
    window.addEventListener('beforeunload', handleBeforeUnload);

    void connectWithValidToken();

    return () => {
      disposed = true;
      clearInterval(heartbeatTimer);
      unsubscribeToken();
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      stopRingtone();
      setIsSocketConnected(false);
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [
    userId,
    userRole,
    flushPendingCandidates,
    invalidateChatQueries,
    resetCall,
    setupPeerConnection,
    showErrorOnce,
  ]);

  // Title flash on incoming call
  useEffect(() => {
    if (
      callState.phase !== 'RINGING_INCOMING' ||
      typeof document === 'undefined'
    ) {
      return;
    }
    const originalTitle = document.title;
    let toggle = false;
    const interval = setInterval(() => {
      toggle = !toggle;
      document.title = toggle
        ? `Incoming ${callState.callType === 'VIDEO' ? 'Video' : 'Voice'} Call — ${callState.peerName}`
        : originalTitle;
    }, 1000);
    return () => {
      clearInterval(interval);
      document.title = originalTitle;
    };
  }, [callState.phase, callState.callType, callState.peerName]);

  // 1-second timer for active call duration or 30s ringing countdown
  useEffect(() => {
    if (callState.phase === 'IDLE') return;
    const timer = setInterval(() => {
      setCallState((prev) => {
        if (prev.phase === 'CONNECTED' || prev.phase === 'RECONNECTING') {
          return { ...prev, elapsedSeconds: prev.elapsedSeconds + 1 };
        }
        if (
          prev.phase === 'RINGING_INCOMING' ||
          prev.phase === 'RINGING_OUTGOING'
        ) {
          return {
            ...prev,
            ringSecondsLeft: Math.max(0, prev.ringSecondsLeft - 1),
          };
        }
        return prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [callState.phase]);

  const ensureSocketConnected = useCallback(async (): Promise<Socket | null> => {
    const socket = socketRef.current;
    if (!socket) return null;
    if (socket.connected) return socket;

    if (!getAccessToken()) {
      await refreshAccessToken();
    }
    socket.connect();

    return await new Promise<Socket | null>((resolve) => {
      if (socket.connected) {
        resolve(socket);
        return;
      }
      const timeout = setTimeout(() => {
        socket.off('connect', onConnect);
        resolve(socket.connected ? socket : null);
      }, 8000);
      const onConnect = () => {
        clearTimeout(timeout);
        resolve(socket);
      };
      socket.once('connect', onConnect);
    });
  }, []);

  const startCall = useCallback(
    ({
      targetUserId,
      callType,
      targetName,
      targetRole,
      targetAvatarUrl = null,
    }: {
      targetUserId: string;
      callType: CallType;
      targetName: string;
      targetRole: 'STUDENT' | 'COUNSELOR';
      targetAvatarUrl?: string | null;
    }) => {
      if (userRole === 'STUDENT' && studentQuotaRef.current?.isExhausted) {
        setSubscriptionModalOpen(true);
        showErrorOnce(
          'Your 5-minute free time is up. Please take a subscription to continue.',
        );
        return;
      }
      if (callStateRef.current.phase !== 'IDLE') {
        toast.info('You are already in a call.');
        return;
      }

      void (async () => {
        const socket = await ensureSocketConnected();
        if (!socket || !socket.connected) {
          toast.error('Network connection lost. Please try again.');
          return;
        }

        // Pre-check peer presence/busy status before requesting local media
        try {
          const presence = await callsService.getPeerPresence(targetUserId);
          setOnlinePeers((prev) => ({
            ...prev,
            [targetUserId]: presence.online,
          }));
          if (!presence.online) {
            toast.error(
              'The user is currently offline. Please try again when they are available.',
            );
            return;
          }
          if (presence.busy) {
            toast.error('The user is currently on another call.');
            return;
          }
        } catch {
          // proceed to authoritative server check
        }

        // Request caller microphone (and camera for video calls)
        let localStream: MediaStream;
        try {
          localStream = await acquireLocalMedia(callType, 'user');
          localStreamRef.current = localStream;
        } catch (err) {
          toast.error(formatMediaError(err, callType));
          return;
        }

        cancelledBeforeRingRef.current = false;
        setCallState({
          phase: 'CALLING',
          callId: null,
          callType,
          isOutgoing: true,
          peerUserId: targetUserId,
          peerName: targetName,
          peerRole: targetRole,
          peerAvatarUrl: resolveAvatarSrc(targetAvatarUrl),
          elapsedSeconds: 0,
          ringSecondsLeft: 30,
          remoteMuted: false,
          remoteCameraOff: false,
        });

        socket
          .timeout(6000)
          .emit(
            'call:initiate',
            { targetUserId, callType },
            (err: Error | null, ack?: CallAckResponse) => {
              if (err) {
                showErrorOnce(
                  'Call initialization timed out. Please check your connection and try again.',
                );
                resetCall();
                return;
              }
              if (ack && !ack.ok) {
                if (ack.code === 'QUOTA_EXCEEDED' && userRole === 'STUDENT') {
                  setSubscriptionModalOpen(true);
                }
                showErrorOnce(ack.message || 'Unable to start call.');
                resetCall();
                return;
              }
              if (ack?.ok && ack.callId) {
                if (cancelledBeforeRingRef.current) {
                  cancelledBeforeRingRef.current = false;
                  socket.emit('call:cancel', { callId: ack.callId });
                  resetCall();
                  return;
                }
                setCallState((prev) =>
                  prev.phase === 'CALLING' && !prev.callId
                    ? { ...prev, phase: 'RINGING_OUTGOING', callId: ack.callId! }
                    : prev,
                );
              }
            },
          );
      })();
    },
    [
      acquireLocalMedia,
      ensureSocketConnected,
      formatMediaError,
      resetCall,
      showErrorOnce,
      userRole,
    ],
  );

  const handleAccept = useCallback(async () => {
    const { callId, callType } = callStateRef.current;
    if (!callId) return;
    stopRingtone();

    const ok = await setupPeerConnection(callId, callType, false);
    if (!ok) return;

    const socket = socketRef.current;
    if (!socket || !socket.connected) {
      toast.error('Network connection lost.');
      resetCall();
      return;
    }

    socket.emit('call:accept', { callId }, (ack?: CallAckResponse) => {
      if (ack && !ack.ok) {
        toast.info(ack.message || 'Call is no longer active.');
        resetCall();
      }
    });
  }, [resetCall, setupPeerConnection]);

  const handleReject = useCallback(() => {
    const { callId } = callStateRef.current;
    if (callId && socketRef.current?.connected) {
      socketRef.current.emit('call:reject', { callId });
    }
    resetCall();
  }, [resetCall]);

  const handleCancelOrEnd = useCallback(() => {
    const { callId, phase } = callStateRef.current;
    if (!callId && phase === 'CALLING') {
      cancelledBeforeRingRef.current = true;
    } else if (callId && socketRef.current?.connected) {
      if (phase === 'RINGING_OUTGOING' || phase === 'CALLING') {
        socketRef.current.emit('call:cancel', { callId });
      } else {
        socketRef.current.emit('call:end', { callId });
      }
    }
    resetCall();
  }, [resetCall]);

  const toggleMute = () => {
    const next = !muted;
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
    setMuted(next);
    if (callState.callId && socketRef.current?.connected) {
      socketRef.current.emit('call:media-state', {
        callId: callState.callId,
        muted: next,
      });
    }
  };

  const toggleCamera = () => {
    const next = !cameraOff;
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = !next;
    });
    setCameraOff(next);
    if (callState.callId && socketRef.current?.connected) {
      socketRef.current.emit('call:media-state', {
        callId: callState.callId,
        cameraOff: next,
      });
    }
  };

  const switchCamera = async () => {
    if (callState.callType !== 'VIDEO' || !pcRef.current) return;
    const pc = pcRef.current;
    const nextMode = facingMode === 'user' ? 'environment' : 'user';

    const videoSender =
      pc
        .getTransceivers()
        .find(
          (t) =>
            t.sender.track?.kind === 'video' ||
            t.receiver.track?.kind === 'video',
        )?.sender ??
      pc.getSenders().find((s) => s.track?.kind === 'video');

    const currentVideoTracks = localStreamRef.current?.getVideoTracks() ?? [];
    const currentDeviceId = currentVideoTracks[0]?.getSettings?.().deviceId;

    // Mobile browsers lock camera hardware to one active stream; stop current video track first
    currentVideoTracks.forEach((t) => {
      t.stop();
      localStreamRef.current?.removeTrack(t);
    });

    const acquireCameraByMode = async (
      mode: 'user' | 'environment',
    ): Promise<MediaStream | null> => {
      try {
        return await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { exact: mode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch {
        // Fallback: enumerate videoinput devices and pick the other camera
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const cameras = devices.filter((d) => d.kind === 'videoinput');
          if (cameras.length > 1) {
            const preferred =
              cameras.find((d) =>
                mode === 'environment'
                  ? /back|rear|environment/i.test(d.label)
                  : /front|user|selfie/i.test(d.label),
              ) ?? cameras.find((d) => d.deviceId !== currentDeviceId);
            if (preferred) {
              return await navigator.mediaDevices.getUserMedia({
                video: {
                  deviceId: { exact: preferred.deviceId },
                  width: { ideal: 1280 },
                  height: { ideal: 720 },
                },
                audio: false,
              });
            }
          }
          return await navigator.mediaDevices.getUserMedia({
            video: { facingMode: mode },
            audio: false,
          });
        } catch {
          return null;
        }
      }
    };

    try {
      const newStream = await acquireCameraByMode(nextMode);
      const newTrack = newStream?.getVideoTracks()[0];
      if (!newTrack) {
        // Restore previous camera if switching failed
        const fallbackStream = await acquireCameraByMode(facingMode);
        const fallbackTrack = fallbackStream?.getVideoTracks()[0];
        if (fallbackTrack) {
          fallbackTrack.enabled = !cameraOff;
          if (videoSender) await videoSender.replaceTrack(fallbackTrack);
          localStreamRef.current?.addTrack(fallbackTrack);
          if (localVideoRef.current && localStreamRef.current) {
            localVideoRef.current.srcObject = null;
            localVideoRef.current.srcObject = localStreamRef.current;
            void localVideoRef.current.play().catch(() => {});
          }
        }
        toast.info('Camera switching is not supported on this device.');
        return;
      }

      newTrack.enabled = !cameraOff;
      if (videoSender) {
        await videoSender.replaceTrack(newTrack);
      } else if (localStreamRef.current) {
        pc.addTrack(newTrack, localStreamRef.current);
      }

      localStreamRef.current?.addTrack(newTrack);
      setFacingMode(nextMode);
      facingModeRef.current = nextMode;

      // Force local <video> element to re-bind the newly added track on iOS/Android
      if (localVideoRef.current && localStreamRef.current) {
        localVideoRef.current.srcObject = null;
        localVideoRef.current.srcObject = localStreamRef.current;
        void localVideoRef.current.play().catch(() => {});
      }
    } catch {
      toast.info('Camera switching is not supported on this device.');
    }
  };

  const handleAudioOutputChange = async (sinkId: string) => {
    setSelectedSinkId(sinkId);
    const audioEl = remoteAudioRef.current as
      | (HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> })
      | null;
    if (audioEl?.setSinkId) {
      try {
        await audioEl.setSinkId(sinkId);
      } catch {
        toast.info('Unable to switch audio output device.');
      }
    }
  };

  const toggleFullscreen = async () => {
    const el = videoContainerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      // ignore fullscreen restriction
    }
  };

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const effectiveSocketConnected =
    Boolean(
      userId &&
        (userRole === 'STUDENT' ||
          userRole === 'COUNSELOR' ||
          userRole === 'ADMIN'),
    ) && isSocketConnected;

  const isActiveMediaPhase =
    callState.phase === 'CONNECTING' ||
    callState.phase === 'CONNECTED' ||
    callState.phase === 'RECONNECTING';

  const statusLabel = (() => {
    switch (callState.phase) {
      case 'CALLING':
        return 'Calling...';
      case 'RINGING_OUTGOING':
        return `Ringing... (${callState.ringSecondsLeft}s)`;
      case 'RINGING_INCOMING':
        return `Incoming ${callState.callType === 'VIDEO' ? 'Video' : 'Voice'} Call • ${callState.ringSecondsLeft}s`;
      case 'CONNECTING':
        return 'Connecting...';
      case 'CONNECTED':
        return `Connected • ${formatTimer(callState.elapsedSeconds)}`;
      case 'RECONNECTING':
        return `Reconnecting... • ${formatTimer(callState.elapsedSeconds)}`;
      default:
        return '';
    }
  })();

  return (
    <CallContext.Provider
      value={{
        callPhase: callState.phase,
        isSocketConnected: effectiveSocketConnected,
        onlinePeers,
        peerMessagesPresence,
        studentQuota,
        quotasByStudent,
        seedPeerPresence,
        seedQuota,
        enterMessagesPage,
        leaveMessagesPage,
        openSubscriptionModal,
        startCall,
      }}
    >
      {children}

      {userRole === 'STUDENT' && (
        <SubscriptionModal
          open={subscriptionModalOpen}
          isExhausted={Boolean(studentQuota?.isExhausted)}
          activePlan={studentQuota?.activePlan ?? null}
          onClose={() => setSubscriptionModalOpen(false)}
          onSubscribed={(nextQuota) => {
            setStudentQuota(nextQuota);
            setQuotasByStudent((prev) => ({
              ...prev,
              [nextQuota.studentUserId]: nextQuota,
            }));
          }}
        />
      )}

      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      {/* Minimized Floating Call Bar */}
      {callState.phase !== 'IDLE' && minimized && (
        <div className="fixed bottom-4 right-4 z-[100] flex items-center gap-3 rounded-2xl bg-slate-950 text-white px-4 py-3 shadow-2xl border border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold shrink-0">
            {callState.peerAvatarUrl ? (
              <Image
                src={callState.peerAvatarUrl}
                alt={callState.peerName}
                width={36}
                height={36}
                unoptimized
                className="h-9 w-9 rounded-full object-cover"
              />
            ) : (
              getInitials(callState.peerName)
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate max-w-[140px]">
              {callState.peerName}
            </p>
            <p className="text-[11px] text-emerald-400">{statusLabel}</p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setMinimized(false)}
            aria-label="Restore call window"
            className="border-slate-700 bg-slate-900 text-white hover:bg-slate-800 h-8 w-8 p-0"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="danger"
            onClick={handleCancelOrEnd}
            aria-label="End call"
            className="h-8 w-8 p-0"
          >
            <PhoneOff className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {/* Full Call Modal / Overlay */}
      {callState.phase !== 'IDLE' && !minimized && (
        <div
          ref={videoContainerRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${callState.callType === 'VIDEO' ? 'Video' : 'Voice'} call with ${callState.peerName}`}
          className="edu-enhanced edu-modal-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-3 sm:p-4"
        >
          <div className="edu-modal-panel w-full max-w-xl rounded-2xl bg-slate-950 text-white border border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[95vh]">
            {/* Top Bar for Minimize / Fullscreen */}
            {isActiveMediaPhase && (
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800/80 bg-slate-900/60">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  {callState.phase === 'RECONNECTING' ? (
                    <RefreshCw className="h-3.5 w-3.5 text-amber-400 animate-spin" />
                  ) : (
                    <span
                      className={`h-2 w-2 rounded-full ${
                        callState.phase === 'CONNECTED'
                          ? 'bg-emerald-400'
                          : 'bg-amber-400 animate-pulse'
                      }`}
                    />
                  )}
                  <span className="font-medium">{statusLabel}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {callState.callType === 'VIDEO' && (
                    <button
                      type="button"
                      onClick={() => void toggleFullscreen()}
                      title="Toggle fullscreen"
                      aria-label="Toggle fullscreen"
                      className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Maximize2 className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMinimized(true)}
                    title="Minimize call"
                    aria-label="Minimize call"
                    className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Minimize2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Video Area (Outgoing Preview or Active Video) */}
            {callState.callType === 'VIDEO' &&
              (callState.phase === 'CALLING' ||
                callState.phase === 'RINGING_OUTGOING' ||
                isActiveMediaPhase) && (
                <div className="relative bg-slate-900 aspect-video w-full overflow-hidden flex items-center justify-center">
                  {isActiveMediaPhase && !callState.remoteCameraOff ? (
                    <video
                      ref={remoteVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 text-center p-4">
                      <div className="h-20 w-20 rounded-full bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center text-2xl font-bold text-indigo-200 overflow-hidden">
                        {callState.peerAvatarUrl ? (
                          <Image
                            src={callState.peerAvatarUrl}
                            alt={callState.peerName}
                            width={80}
                            height={80}
                            unoptimized
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          getInitials(callState.peerName)
                        )}
                      </div>
                      {isActiveMediaPhase && callState.remoteCameraOff && (
                        <span className="text-xs text-slate-400">
                          {callState.peerName} turned off camera
                        </span>
                      )}
                    </div>
                  )}

                  {/* Local Video Preview */}
                  {!cameraOff && (
                    <video
                      ref={localVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className="absolute bottom-3 right-3 w-28 sm:w-36 aspect-video rounded-xl object-cover border border-white/30 bg-slate-950 shadow-lg"
                    />
                  )}
                </div>
              )}

            {/* Avatar & Call Info (Voice or Incoming Video) */}
            <div className="p-5 sm:p-6 text-center space-y-4">
              {(callState.callType === 'VOICE' ||
                callState.phase === 'RINGING_INCOMING') && (
                <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-indigo-600/20 text-indigo-300 border-2 border-indigo-500/40 overflow-hidden">
                  {callState.peerAvatarUrl ? (
                    <Image
                      src={callState.peerAvatarUrl}
                      alt={callState.peerName}
                      width={80}
                      height={80}
                      unoptimized
                      className="h-full w-full object-cover"
                    />
                  ) : callState.phase === 'RINGING_INCOMING' ? (
                    <PhoneIncoming className="h-8 w-8 animate-bounce" />
                  ) : (
                    <span className="text-xl font-bold">
                      {getInitials(callState.peerName)}
                    </span>
                  )}
                </div>
              )}

              <div>
                <div className="flex items-center justify-center gap-2">
                  <p className="text-[11px] uppercase tracking-wider text-indigo-300 font-semibold">
                    {callState.phase === 'RINGING_INCOMING'
                      ? `Incoming ${callState.callType === 'VIDEO' ? 'Video' : 'Voice'} Call`
                      : callState.callType === 'VIDEO'
                        ? 'Video Call'
                        : 'Voice Call'}
                  </p>
                  {callState.peerRole && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                      {callState.peerRole === 'COUNSELOR'
                        ? 'Counselor'
                        : 'Student'}
                    </span>
                  )}
                </div>
                <h2 className="mt-1 text-lg font-bold truncate">
                  {callState.peerName}
                </h2>
                <p className="mt-1 text-sm text-slate-300 flex items-center justify-center gap-1.5">
                  {callState.phase === 'RECONNECTING' && (
                    <WifiOff className="h-3.5 w-3.5 text-amber-400" />
                  )}
                  <span>{statusLabel}</span>
                </p>
                {callState.remoteMuted && isActiveMediaPhase && (
                  <p className="mt-1 text-xs text-amber-300 flex items-center justify-center gap-1">
                    <MicOff className="h-3 w-3" />
                    {callState.peerName} is muted
                  </p>
                )}
              </div>

              {/* Audio Output Device Selector (when supported) */}
              {isActiveMediaPhase && audioOutputs.length > 1 && (
                <div className="flex items-center justify-center gap-2 text-xs">
                  <Speaker className="h-3.5 w-3.5 text-slate-400" />
                  <select
                    aria-label="Audio output device"
                    value={selectedSinkId}
                    onChange={(e) =>
                      void handleAudioOutputChange(e.target.value)
                    }
                    className="bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-xs text-slate-200 max-w-[220px]"
                  >
                    {audioOutputs.map((dev, i) => (
                      <option key={dev.deviceId || i} value={dev.deviceId}>
                        {dev.label || `Speaker ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Circular Call Controls */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {callState.phase === 'RINGING_INCOMING' ? (
                  <>
                    <Button
                      type="button"
                      variant="danger"
                      onClick={handleReject}
                      className="rounded-full px-5 h-11"
                    >
                      <PhoneOff className="h-4 w-4" />
                      Decline
                    </Button>
                    <Button
                      type="button"
                      onClick={() => void handleAccept()}
                      className="rounded-full px-5 h-11 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <Phone className="h-4 w-4" />
                      Accept
                    </Button>
                  </>
                ) : (
                  <>
                    {isActiveMediaPhase && (
                      <button
                        type="button"
                        onClick={toggleMute}
                        title={muted ? 'Unmute microphone' : 'Mute microphone'}
                        aria-label={
                          muted ? 'Unmute microphone' : 'Mute microphone'
                        }
                        className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                          muted
                            ? 'bg-red-600/20 border-red-500/60 text-red-400 hover:bg-red-600/30'
                            : 'bg-slate-900 border-slate-700 text-white hover:bg-slate-800'
                        }`}
                      >
                        {muted ? (
                          <MicOff className="h-4 w-4" />
                        ) : (
                          <Mic className="h-4 w-4" />
                        )}
                      </button>
                    )}

                    {isActiveMediaPhase && callState.callType === 'VIDEO' && (
                      <>
                        <button
                          type="button"
                          onClick={toggleCamera}
                          title={cameraOff ? 'Turn camera on' : 'Turn camera off'}
                          aria-label={
                            cameraOff ? 'Turn camera on' : 'Turn camera off'
                          }
                          className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                            cameraOff
                              ? 'bg-red-600/20 border-red-500/60 text-red-400 hover:bg-red-600/30'
                              : 'bg-slate-900 border-slate-700 text-white hover:bg-slate-800'
                          }`}
                        >
                          {cameraOff ? (
                            <VideoOff className="h-4 w-4" />
                          ) : (
                            <Video className="h-4 w-4" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => void switchCamera()}
                          title="Switch camera"
                          aria-label="Switch camera"
                          className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <SwitchCamera className="h-4 w-4" />
                        </button>
                      </>
                    )}

                    <Button
                      type="button"
                      variant="danger"
                      onClick={handleCancelOrEnd}
                      className="rounded-full px-5 h-11"
                    >
                      <PhoneOff className="h-4 w-4" />
                      {callState.phase === 'CALLING' ||
                      callState.phase === 'RINGING_OUTGOING'
                        ? 'Cancel Call'
                        : 'End Call'}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </CallContext.Provider>
  );
}

export function CallProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  return (
    <CallProviderInner key={user?.id ?? 'anon'}>{children}</CallProviderInner>
  );
}

export function useCall(): CallContextValue {
  const ctx = useContext(CallContext);
  if (!ctx) {
    throw new Error('useCall must be used within CallProvider');
  }
  return ctx;
}
