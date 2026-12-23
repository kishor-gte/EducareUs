'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Clock,
  MessageSquare,
  Paperclip,
  Phone,
  Send,
  Sparkles,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { CallHistoryEntry } from '@/components/messages/call-history-entry';
import { ChatMessageBubble } from '@/components/messages/chat-message-bubble';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import {
  type IncomingRealtimeMessage,
  type IncomingRealtimeMessageDeleted,
  useMessageSocket,
} from '@/hooks/use-message-socket';
import { ApiClientError } from '@/lib/api-client';
import { getApiOrigin } from '@/lib/env';
import { formatFileSize } from '@/lib/message-attachments';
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
    peerMessagesPresence,
    studentQuota,
    seedPeerPresence,
    seedQuota,
    enterMessagesPage,
    leaveMessagesPage,
    openSubscriptionModal,
  } = useCall();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [replyingTo, setReplyingTo] = useState<ChatMessageItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isPageVisible, setIsPageVisible] = useState(() =>
    typeof document === 'undefined'
      ? true
      : document.visibilityState === 'visible',
  );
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
  const isCounselorOnline = counselor
    ? (onlinePeers[counselor.counselorUserId] ?? counselor.isOnline ?? false)
    : false;
  const counselorMsgPresence = counselor
    ? peerMessagesPresence[counselor.counselorUserId]
    : undefined;
  const isCounselorInMessages = Boolean(
    counselorMsgPresence?.inMessagesPage &&
    (counselorMsgPresence.peerUserIds.length === 0 ||
      (user?.id ? counselorMsgPresence.peerUserIds.includes(user.id) : true)),
  );
  const activeQuota = studentQuota ?? messagesQuery.data?.quota ?? null;
  const currentUsed = activeQuota?.totalUsedSeconds ?? 0;
  const effectiveOffset =
    tickState.baseUsed === currentUsed ? tickState.offset : 0;
  const displayedRemaining = Math.max(
    0,
    (activeQuota?.remainingSeconds ?? 300) - effectiveOffset,
  );
  const isQuotaExhausted = activeQuota ? displayedRemaining <= 0 : false;
  const isCountdownActive = Boolean(
    counselor &&
    activeQuota &&
    !activeQuota.isExhausted &&
    callPhase === 'IDLE' &&
    isSocketConnected &&
    isPageVisible &&
    isCounselorOnline &&
    isCounselorInMessages,
  );

  useEffect(() => {
    const handleVisibility = () => {
      setIsPageVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  useEffect(() => {
    if (!counselor?.counselorUserId || !isSocketConnected || !isPageVisible) {
      leaveMessagesPage();
      return;
    }
    enterMessagesPage(counselor.counselorUserId);
    return () => {
      leaveMessagesPage();
    };
  }, [
    counselor?.counselorUserId,
    isSocketConnected,
    isPageVisible,
    enterMessagesPage,
    leaveMessagesPage,
  ]);

  useEffect(() => {
    if (messagesQuery.data?.quota) {
      seedQuota(messagesQuery.data.quota);
    }
    if (messagesQuery.data) {
      void queryClient.invalidateQueries({
        queryKey: ['student-unread-messages-count'],
      });
    }
  }, [messagesQuery.data, seedQuota, queryClient]);

  useEffect(() => {
    if (!messagesQuery.isSuccess || !activeQuota) return;
    if (!activeQuota.isExhausted || activeQuota.remainingSeconds > 0) {
      exhaustionPopupShownRef.current = false;
      return;
    }
    if (!activeQuota.activePlan && !exhaustionPopupShownRef.current) {
      exhaustionPopupShownRef.current = true;
      openSubscriptionModal();
    }
  }, [messagesQuery.isSuccess, activeQuota, openSubscriptionModal]);

  // Cumulative active chat metering: only ticks when BOTH student and counselor
  // are online and actively present on their messages pages.
  useEffect(() => {
    if (!isCountdownActive) return;

    const uiTimer = setInterval(() => {
      setTickState((prev) =>
        prev.baseUsed === currentUsed
          ? { baseUsed: currentUsed, offset: prev.offset + 1 }
          : { baseUsed: currentUsed, offset: 1 },
      );
    }, 1000);

    const syncTimer = setInterval(() => {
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
    }, 5000);

    return () => {
      clearInterval(uiTimer);
      clearInterval(syncTimer);
    };
  }, [isCountdownActive, currentUsed, seedQuota, openSubscriptionModal]);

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
                isDeletedForEveryone: incoming.isDeletedForEveryone,
                replyTo: incoming.replyTo ?? null,
                attachment: incoming.attachment ?? null,
              },
            ],
          };
        },
      );
      if (
        incoming.senderUserId !== user?.id &&
        document.visibilityState === 'visible'
      ) {
        void studentService
          .markMyMessagesRead()
          .then(() => {
            void queryClient.invalidateQueries({
              queryKey: ['student-unread-messages-count'],
            });
          })
          .catch(() => {});
      }
      void queryClient.invalidateQueries({ queryKey: ['student-messages'] });
    },
    [queryClient, user?.id],
  );

  const handleRealtimeMessageDeleted = useCallback(
    (deleted: IncomingRealtimeMessageDeleted) => {
      queryClient.setQueryData(
        ['student-messages'],
        (
          prev:
            | Awaited<ReturnType<typeof studentService.getMyMessages>>
            | undefined,
        ) => {
          if (!prev) return prev;
          if (deleted.scope === 'me') {
            return {
              ...prev,
              messages: prev.messages.filter((m) => m.id !== deleted.id),
            };
          }
          return {
            ...prev,
            messages: prev.messages.map((m) =>
              m.id === deleted.id
                ? {
                    ...m,
                    body: '',
                    attachment: null,
                    isDeletedForEveryone: true,
                  }
                : m,
            ),
          };
        },
      );
      void queryClient.invalidateQueries({ queryKey: ['student-messages'] });
      void queryClient.invalidateQueries({
        queryKey: ['student-unread-messages-count'],
      });
    },
    [queryClient],
  );

  useMessageSocket(handleRealtimeMessage, handleRealtimeMessageDeleted);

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
    if (!body && !selectedFile) return;

    setSending(true);
    setUploadProgress(selectedFile ? 0 : null);
    try {
      const created = selectedFile
        ? await studentService.uploadMyMessageAttachment(selectedFile, {
            body,
            replyToMessageId: replyingTo?.id,
            onProgress: (pct) => setUploadProgress(pct),
          })
        : await studentService.sendMyMessage(body, replyingTo?.id);

      setText('');
      setSelectedFile(null);
      setReplyingTo(null);
      if (fileInputRef.current) fileInputRef.current.value = '';

      queryClient.setQueryData(
        ['student-messages'],
        (
          prev:
            | Awaited<ReturnType<typeof studentService.getMyMessages>>
            | undefined,
        ) => {
          if (!prev || prev.messages.some((m) => m.id === created.id)) {
            return prev;
          }
          return { ...prev, messages: [...prev.messages, created] };
        },
      );
      void queryClient.invalidateQueries({ queryKey: ['student-messages'] });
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
      setUploadProgress(null);
    }
  };

  const handleDeleteMessage = async (
    message: ChatMessageItem,
    scope: 'me' | 'everyone',
  ) => {
    try {
      await studentService.deleteMyMessage(message.id, scope);
      handleRealtimeMessageDeleted({
        id: message.id,
        scope,
        studentUserId: user?.id ?? '',
      });
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to delete message.',
      );
    }
  };

  if (messagesQuery.isLoading) {
    return (
      <div className="w-full min-w-0 space-y-4">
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
    <div className="w-full min-w-0 space-y-4">
      <div className="rounded-2xl border border-[#D3DEF0] bg-gradient-to-r from-[#E8F0FF] via-[#F8FAFF] to-white px-5 py-4 shadow-xs">
        <h1 className="text-xl font-bold tracking-tight text-[#14254C]">
          Counselor <span className="text-[#2455D6]">Messages</span>
        </h1>
        <p className="text-sm text-[#475569]">
          Chat and connect directly with your permanently assigned counselor.
        </p>
      </div>

      {!counselor ? (
        <Card className="p-6 border-[#D3DEF0]">
          <EmptyState
            title="No counselor assigned yet"
            description="Once an active counselor is assigned to your account, you can message and call them here."
          />
        </Card>
      ) : (
        <Card className="overflow-hidden flex flex-col h-[calc(100dvh-210px)] min-h-[500px] border-[#D3DEF0] shadow-sm">
          {/* Conversation Header */}
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#1942B5] bg-[#2455D6] text-white flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white border border-white/25 overflow-hidden">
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
                  className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-[#2455D6] ${
                    isCounselorOnline ? 'bg-emerald-400' : 'bg-slate-300'
                  }`}
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-white truncate">
                    {counselor.fullName}
                  </p>
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-semibold">
                    Counselor
                  </span>
                </div>
                <p className="text-xs text-[#E8F0FF] flex items-center gap-1.5 truncate">
                  <span
                    className={`font-semibold ${
                      isCounselorOnline
                        ? 'text-emerald-300'
                        : 'text-white/75'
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
                className="bg-[#FFFBEB] text-[#92400E] border-[#FDE68A] hover:bg-[#FEF3C7] active:bg-[#FDE68A] focus-visible:ring-2 focus-visible:ring-[#D97706]/40 disabled:bg-[#FFFBEB]/60 disabled:text-[#92400E]/50"
              >
                <Phone className="h-3.5 w-3.5 text-[#D97706]" />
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
                className="bg-[#FFFBEB] text-[#92400E] border-[#FDE68A] hover:bg-[#FEF3C7] active:bg-[#FDE68A] focus-visible:ring-2 focus-visible:ring-[#D97706]/40 disabled:bg-[#FFFBEB]/60 disabled:text-[#92400E]/50"
              >
                <Video className="h-3.5 w-3.5 text-[#D97706]" />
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
                    <span
                      className={`ml-2 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        isCountdownActive
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {isCountdownActive
                        ? 'Active'
                        : 'Paused (waiting for counselor in messages)'}
                    </span>
                  </span>
                )}
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={openSubscriptionModal}
                className="h-7 px-2.5 text-xs bg-[#FFFBEB] text-[#92400E] border-[#FDE68A] hover:bg-[#FEF3C7] active:bg-[#FDE68A] focus-visible:ring-2 focus-visible:ring-[#D97706]/40"
              >
                <Sparkles className="h-3 w-3 text-[#D97706]" />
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
                  <ChatMessageBubble
                    key={msg.id}
                    message={msg}
                    peerName={counselor.fullName}
                    attachmentPath={`/students/me/messages/attachments/${msg.id}`}
                    onReply={(target) => setReplyingTo(target)}
                    onDelete={(target, scope) =>
                      void handleDeleteMessage(target, scope)
                    }
                    formatTime={(iso) =>
                      new Date(iso).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    }
                  />
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* Reply / Attachment Preview */}
          {(replyingTo || selectedFile) && (
            <div className="px-3 py-2 border-t border-[var(--color-border)] bg-slate-50 space-y-1.5 text-xs">
              {replyingTo && (
                <div className="flex items-center justify-between gap-2 rounded-md bg-white border border-[var(--color-border)] px-2.5 py-1.5">
                  <div className="min-w-0">
                    <span className="font-semibold text-[var(--color-primary)]">
                      Replying to{' '}
                      {replyingTo.isMine ? 'yourself' : counselor.fullName}
                    </span>
                    <p className="truncate text-[var(--color-text-secondary)]">
                      {replyingTo.body ||
                        (replyingTo.attachment
                          ? `Attachment: ${replyingTo.attachment.name}`
                          : 'Message')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyingTo(null)}
                    className="p-1 rounded hover:bg-slate-100 text-[var(--color-text-muted)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              {selectedFile && (
                <div className="flex items-center justify-between gap-2 rounded-md bg-white border border-[var(--color-border)] px-2.5 py-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <Paperclip className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" />
                    <span className="truncate font-medium text-[var(--color-text)]">
                      {selectedFile.name}
                    </span>
                    <span className="text-[var(--color-text-muted)] shrink-0">
                      ({formatFileSize(selectedFile.size)})
                    </span>
                    {uploadProgress !== null && (
                      <span className="text-[var(--color-primary)] font-semibold shrink-0">
                        {uploadProgress}%
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => {
                      setSelectedFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="p-1 rounded hover:bg-slate-100 text-[var(--color-text-muted)] cursor-pointer disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => void handleSend(e)}
            className="p-3 border-t border-[var(--color-border)] bg-white flex items-center gap-2"
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setSelectedFile(file);
              }}
            />
            <button
              type="button"
              title="Upload any file"
              disabled={isQuotaExhausted || sending}
              onClick={() => fileInputRef.current?.click()}
              className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-md border border-[#FDE68A] bg-[#FFFBEB] text-[#D97706] hover:bg-[#FEF3C7] active:bg-[#FDE68A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]/40 disabled:opacity-50 cursor-pointer"
            >
              <Paperclip className="h-4 w-4" />
            </button>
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
              variant="outline"
              loading={sending}
              disabled={isQuotaExhausted || (!text.trim() && !selectedFile)}
              className="bg-[#FEF3C7] text-[#92400E] border-[#FDE68A] hover:bg-[#FDE68A] active:bg-[#FCD34D] focus-visible:ring-2 focus-visible:ring-[#D97706]/40 disabled:bg-[#FFFBEB]/60 disabled:text-[#92400E]/50"
            >
              <Send className="h-3.5 w-3.5 text-[#D97706]" />
              Send
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
