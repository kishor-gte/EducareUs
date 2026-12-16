'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Clock,
  MessageSquare,
  Phone,
  Send,
  Sparkles,
  UserCheck,
  Video,
} from 'lucide-react';
import { toast } from 'sonner';
import { CallHistoryEntry } from '@/components/messages/call-history-entry';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import {
  type IncomingRealtimeMessage,
  useMessageSocket,
} from '@/hooks/use-message-socket';
import { ApiClientError } from '@/lib/api-client';
import { getApiOrigin } from '@/lib/env';
import { useAuth } from '@/providers/auth-provider';
import { useCall } from '@/providers/call-provider';
import type { CallSessionRecord } from '@/services/calls.service';
import { type ChatMessageItem, studentService } from '@/services/student.service';
import { subscriptionsService } from '@/services/subscriptions.service';

function formatQuotaTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

type TimelineEntry =
  | { kind: 'message'; at: number; item: ChatMessageItem }
  | { kind: 'call'; at: number; item: CallSessionRecord };

function resolveAvatar(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.includes('/students/me/profile-photo')) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/')) {
    return `${getApiOrigin()}${url}`;
  }
  return url;
}

export default function StudentMessagesPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const {
    startCall,
    callPhase,
    isSocketConnected,
    onlinePeers,
    studentQuota,
    seedPeerPresence,
    seedQuota,
    openSubscriptionModal,
  } = useCall();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [tickState, setTickState] = useState<{
    baseUsed: number;
    offset: number;
  }>({ baseUsed: -1, offset: 0 });
  const exhaustionPopupShownRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const messagesQuery = useQuery({
    queryKey: ['student-messages'],
    queryFn: () => studentService.getMyMessages(),
    enabled: Boolean(user),
    refetchInterval: isSocketConnected ? 30000 : 10000,
  });

  const counselor = messagesQuery.data?.counselor ?? null;
  const activeQuota = studentQuota ?? messagesQuery.data?.quota ?? null;
  const currentUsed = activeQuota?.totalUsedSeconds ?? 0;
  const effectiveOffset =
    tickState.baseUsed === currentUsed ? tickState.offset : 0;
  const displayedRemaining = Math.max(
    0,
    (activeQuota?.remainingSeconds ?? 300) - effectiveOffset,
  );
  const isQuotaExhausted = activeQuota ? displayedRemaining <= 0 : false;

  useEffect(() => {
    if (messagesQuery.data?.quota) {
      seedQuota(messagesQuery.data.quota);
    }
  }, [messagesQuery.data?.quota, seedQuota]);

  useEffect(() => {
    if (activeQuota && !activeQuota.isExhausted) {
      exhaustionPopupShownRef.current = false;
    } else if (activeQuota?.isExhausted && !exhaustionPopupShownRef.current) {
      exhaustionPopupShownRef.current = true;
      openSubscriptionModal();
    }
  }, [activeQuota, openSubscriptionModal]);

  // Cumulative active chat metering (5s backend sync + 1s UI countdown)
  useEffect(() => {
    if (!counselor || !activeQuota || activeQuota.isExhausted) return;
    if (callPhase !== 'IDLE') return;

    const uiTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        setTickState((prev) =>
          prev.baseUsed === currentUsed
            ? { baseUsed: currentUsed, offset: prev.offset + 1 }
            : { baseUsed: currentUsed, offset: 1 },
        );
      }
    }, 1000);

    const syncTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void subscriptionsService
          .recordChatTick(5)
          .then((res) => {
            if (res.quota) {
              seedQuota(res.quota);
              setTickState({
                baseUsed: res.quota.totalUsedSeconds,
                offset: 0,
              });
              if (res.quota.isExhausted && !exhaustionPopupShownRef.current) {
                exhaustionPopupShownRef.current = true;
                openSubscriptionModal();
              }
            }
          })
          .catch(() => {});
      }
    }, 5000);

    return () => {
      clearInterval(uiTimer);
      clearInterval(syncTimer);
    };
  }, [
    counselor,
    activeQuota,
    currentUsed,
    callPhase,
    seedQuota,
    openSubscriptionModal,
  ]);

  useEffect(() => {
    if (counselor && counselor.isOnline !== undefined) {
      seedPeerPresence(counselor.counselorUserId, counselor.isOnline);
    }
  }, [counselor, seedPeerPresence]);

  const handleRealtimeMessage = useCallback(
    (incoming: IncomingRealtimeMessage) => {
      queryClient.setQueryData(
        ['student-messages'],
        (
          prev:
            | Awaited<ReturnType<typeof studentService.getMyMessages>>
            | undefined,
        ) => {
          if (!prev) return prev;
          if (prev.messages.some((m) => m.id === incoming.id)) return prev;
          return {
            ...prev,
            messages: [
              ...prev.messages,
              {
                id: incoming.id,
                senderUserId: incoming.senderUserId,
                isMine: incoming.senderUserId === user?.id,
                body: incoming.body,
                createdAt: incoming.createdAt,
              },
            ],
          };
        },
      );
      void queryClient.invalidateQueries({ queryKey: ['student-messages'] });
    },
    [queryClient, user?.id],
  );

  useMessageSocket(handleRealtimeMessage);

  const timeline = useMemo<TimelineEntry[]>(() => {
    const msgs = (messagesQuery.data?.messages ?? [])
      .filter((m) => !m.body.startsWith('[CALL_LOG:'))
      .map((m) => ({
        kind: 'message' as const,
        at: new Date(m.createdAt).getTime(),
        item: m,
      }));
    const calls = (messagesQuery.data?.callSessions ?? []).map((c) => ({
      kind: 'call' as const,
      at: new Date(c.initiatedAt).getTime(),
      item: c,
    }));
    return [...msgs, ...calls].sort((a, b) => a.at - b.at);
  }, [messagesQuery.data?.messages, messagesQuery.data?.callSessions]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [timeline.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isQuotaExhausted) {
      openSubscriptionModal();
      return;
    }
    const body = text.trim();
    if (!body) return;

    setSending(true);
    try {
      await studentService.sendMyMessage(body);
      setText('');
      await queryClient.invalidateQueries({ queryKey: ['student-messages'] });
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'QUOTA_EXCEEDED') {
        openSubscriptionModal();
      }
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to send message.',
      );
    } finally {
      setSending(false);
    }
  };

  if (messagesQuery.isLoading) {
    return (
      <div className="max-w-4xl space-y-4">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (messagesQuery.isError) {
    return (
      <ErrorState
        message="Unable to load messages."
        onRetry={() => void messagesQuery.refetch()}
      />
    );
  }

  const isCounselorOnline = counselor
    ? (onlinePeers[counselor.counselorUserId] ?? counselor.isOnline ?? false)
    : false;
  const avatarUrl = resolveAvatar(counselor?.profileImageUrl);
  const canCall = Boolean(counselor) && callPhase === 'IDLE';

  const triggerCall = (callType: 'VOICE' | 'VIDEO') => {
    if (!counselor) return;
    startCall({
      targetUserId: counselor.counselorUserId,
      callType,
      targetName: counselor.fullName,
      targetRole: 'COUNSELOR',
      targetAvatarUrl: counselor.profileImageUrl,
    });
  };

  return (
    <div className="max-w-4xl space-y-4">
      <div>
        <h1 className="text-xl font-bold text-[var(--color-text)]">Messages</h1>
        <p className="text-sm text-[var(--color-text-secondary)]">
          Chat and connect directly with your permanently assigned counselor.
        </p>
      </div>

      {!counselor ? (
        <Card className="p-6">
          <EmptyState
            title="No counselor assigned yet"
            description="Once an active counselor is assigned to your account, you can message and call them here."
          />
        </Card>
      ) : (
        <Card className="overflow-hidden flex flex-col h-[calc(100vh-220px)] min-h-[460px]">
          {/* Conversation Header */}
          <div className="px-4 py-3 border-b border-[var(--color-border)] bg-white flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] overflow-hidden">
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt={counselor.fullName}
                    width={40}
                    height={40}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserCheck className="h-4 w-4" />
                )}
                <span
                  aria-label={isCounselorOnline ? 'Online' : 'Offline'}
                  className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                    isCounselorOnline ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-[var(--color-text)] truncate">
                    {counselor.fullName}
                  </p>
                  <Badge variant="primary">Counselor</Badge>
                </div>
                <p className="text-xs text-[var(--color-text-secondary)] flex items-center gap-1.5 truncate">
                  <span
                    className={`font-medium ${
                      isCounselorOnline
                        ? 'text-emerald-600'
                        : 'text-slate-500'
                    }`}
                  >
                    {isCounselorOnline ? 'Online' : 'Offline'}
                  </span>
                  <span>•</span>
                  <span className="truncate">
                    {counselor.email || counselor.mobileNumber || 'Assigned Counselor'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!canCall}
                title={
                  callPhase !== 'IDLE'
                    ? 'A call is already in progress'
                    : isCounselorOnline
                      ? 'Start voice call'
                      : 'Counselor is currently offline'
                }
                aria-label="Start voice call"
                onClick={() => triggerCall('VOICE')}
              >
                <Phone className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Voice Call</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!canCall}
                title={
                  callPhase !== 'IDLE'
                    ? 'A call is already in progress'
                    : isCounselorOnline
                      ? 'Start video call'
                      : 'Counselor is currently offline'
                }
                aria-label="Start video call"
                onClick={() => triggerCall('VIDEO')}
              >
                <Video className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Video Call</span>
              </Button>
            </div>
          </div>

          {/* Messages & Call Timeline */}
          {activeQuota && (
            <div
              className={`px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-xs ${
                isQuotaExhausted
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-slate-50 border-[var(--color-border)] text-[var(--color-text-secondary)]'
              }`}
            >
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                {isQuotaExhausted ? (
                  <span className="font-medium">
                    Your 5-minute free time is up. Take a subscription to
                    continue chatting and calling.
                  </span>
                ) : (
                  <span>
                    {activeQuota.activePlan ? (
                      <>
                        <span className="inline-flex items-center rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[11px] font-semibold mr-2 capitalize">
                          Current Plan: {activeQuota.activePlan.packageName}
                        </span>
                        Balance Remaining:{' '}
                      </>
                    ) : activeQuota.hasPaidPlan ? (
                      'Plan Balance Remaining: '
                    ) : (
                      'Free Time Remaining (Chat, Voice & Video): '
                    )}
                    <strong className="font-semibold text-[var(--color-text)] tabular-nums">
                      {formatQuotaTimer(displayedRemaining)}
                    </strong>
                  </span>
                )}
              </div>
              <Button
                type="button"
                size="sm"
                variant={isQuotaExhausted ? 'primary' : 'outline'}
                onClick={openSubscriptionModal}
                className="h-7 px-2.5 text-xs"
              >
                <Sparkles className="h-3 w-3" />
                {isQuotaExhausted ? 'Take Subscription' : 'Plans'}
              </Button>
            </div>
          )}

          {/* Messages & Call Timeline */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[var(--color-bg)]">
            {timeline.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[var(--color-text-muted)]">
                <MessageSquare className="h-8 w-8 mb-2 opacity-40" />
                <p>No messages yet. Say hello to {counselor.fullName}!</p>
              </div>
            ) : (
              timeline.map((entry) => {
                if (entry.kind === 'call') {
                  return (
                    <CallHistoryEntry
                      key={`call-${entry.item.id}`}
                      call={entry.item}
                      canCallBack={canCall}
                      onCallBack={triggerCall}
                    />
                  );
                }

                const msg = entry.item;
                return (
                  <div
                    key={msg.id}
                    className={`flex ${msg.isMine ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm shadow-2xs ${
                        msg.isMine
                          ? 'bg-[var(--color-primary)] text-white rounded-br-sm'
                          : 'bg-white border border-[var(--color-border)] text-[var(--color-text)] rounded-bl-sm'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">
                        {msg.body}
                      </p>
                      <p
                        className={`mt-1 text-[10px] ${
                          msg.isMine
                            ? 'text-white/75 text-right'
                            : 'text-[var(--color-text-muted)]'
                        }`}
                      >
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => void handleSend(e)}
            className="p-3 border-t border-[var(--color-border)] bg-white flex items-center gap-2"
          >
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={isQuotaExhausted}
              placeholder={
                isQuotaExhausted
                  ? 'Free time is up — take a subscription to continue...'
                  : `Message ${counselor.fullName}...`
              }
              className="flex-1 h-9 px-3 text-sm bg-[var(--color-bg)] border border-[var(--color-border-strong)] rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] disabled:opacity-60"
            />
            <Button
              type="submit"
              size="sm"
              loading={sending}
              disabled={isQuotaExhausted || !text.trim()}
            >
              <Send className="h-3.5 w-3.5" />
              Send
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
