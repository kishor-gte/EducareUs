'use client';

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, MessageSquare, Phone, Send, User, Video } from 'lucide-react';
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
import {
  type CounselorChatMessage,
  counselorService,
} from '@/services/counselor.service';

type TimelineEntry =
  | { kind: 'message'; at: number; item: CounselorChatMessage }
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

function CounselorMessagesInner() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const {
    startCall,
    callPhase,
    isSocketConnected,
    onlinePeers,
    quotasByStudent,
    seedPeerPresence,
    seedQuota,
  } = useCall();
  const initialStudentId = searchParams.get('studentId');

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    initialStudentId,
  );
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const threadsQuery = useQuery({
    queryKey: ['counselor-message-threads'],
    queryFn: () => counselorService.listMessageThreads(),
    enabled: Boolean(user),
    refetchInterval: isSocketConnected ? 30000 : 10000,
  });

  const activeStudentId =
    selectedStudentId ??
    initialStudentId ??
    threadsQuery.data?.[0]?.studentUserId ??
    null;

  const chatQuery = useQuery({
    queryKey: ['counselor-student-messages', activeStudentId],
    queryFn: () => counselorService.getStudentMessages(activeStudentId!),
    enabled: Boolean(user) && Boolean(activeStudentId),
    refetchInterval: isSocketConnected ? 30000 : 10000,
  });

  useEffect(() => {
    for (const thread of threadsQuery.data ?? []) {
      seedPeerPresence(thread.studentUserId, thread.isOnline);
    }
  }, [threadsQuery.data, seedPeerPresence]);

  useEffect(() => {
    if (chatQuery.data?.student) {
      seedPeerPresence(
        chatQuery.data.student.studentUserId,
        chatQuery.data.student.isOnline,
      );
    }
    if (chatQuery.data?.quota) {
      seedQuota(chatQuery.data.quota);
    }
  }, [chatQuery.data?.student, chatQuery.data?.quota, seedPeerPresence, seedQuota]);

  const handleRealtimeMessage = useCallback(
    (incoming: IncomingRealtimeMessage) => {
      const targetStudentId = incoming.studentUserId ?? activeStudentId;
      if (targetStudentId) {
        queryClient.setQueryData(
          ['counselor-student-messages', targetStudentId],
          (
            prev:
              | Awaited<ReturnType<typeof counselorService.getStudentMessages>>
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
        void queryClient.invalidateQueries({
          queryKey: ['counselor-student-messages', targetStudentId],
        });
      }
      void queryClient.invalidateQueries({
        queryKey: ['counselor-message-threads'],
      });
    },
    [queryClient, activeStudentId, user?.id],
  );

  useMessageSocket(handleRealtimeMessage);

  const timeline = useMemo<TimelineEntry[]>(() => {
    const msgs = (chatQuery.data?.messages ?? [])
      .filter((m) => !m.body.startsWith('[CALL_LOG:'))
      .map((m) => ({
        kind: 'message' as const,
        at: new Date(m.createdAt).getTime(),
        item: m,
      }));
    const calls = (chatQuery.data?.callSessions ?? []).map((c) => ({
      kind: 'call' as const,
      at: new Date(c.initiatedAt).getTime(),
      item: c,
    }));
    return [...msgs, ...calls].sort((a, b) => a.at - b.at);
  }, [chatQuery.data?.messages, chatQuery.data?.callSessions]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [timeline.length, activeStudentId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudentId) return;
    const body = text.trim();
    if (!body) return;

    setSending(true);
    try {
      await counselorService.sendStudentMessage(activeStudentId, body);
      setText('');
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['counselor-student-messages', activeStudentId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['counselor-message-threads'],
        }),
      ]);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to send message.',
      );
    } finally {
      setSending(false);
    }
  };

  const threads = threadsQuery.data ?? [];
  const activeStudent = chatQuery.data?.student ?? null;
  const isStudentOnline = activeStudent
    ? (onlinePeers[activeStudent.studentUserId] ?? activeStudent.isOnline)
    : false;
  const activeStudentQuota = activeStudent
    ? (quotasByStudent[activeStudent.studentUserId] ??
      chatQuery.data?.quota ??
      null)
    : null;
  const isStudentQuotaExhausted = activeStudentQuota
    ? activeStudentQuota.isExhausted
    : false;
  const canCall =
    Boolean(activeStudent) && callPhase === 'IDLE' && !isStudentQuotaExhausted;
  const studentAvatarUrl = resolveAvatar(activeStudent?.profileImageUrl);

  const triggerCall = (callType: 'VOICE' | 'VIDEO') => {
    if (!activeStudent) return;
    startCall({
      targetUserId: activeStudent.studentUserId,
      callType,
      targetName: activeStudent.fullName,
      targetRole: 'STUDENT',
      targetAvatarUrl: activeStudent.profileImageUrl,
    });
  };

  return (
    <div className="space-y-4 max-w-7xl">
      <div>
        <h1 className="text-xl font-bold text-[var(--color-text)]">Messages</h1>
        <p className="text-sm text-[var(--color-text-secondary)]">
          Communicate and hold real-time calls with students matched to your account.
        </p>
      </div>

      {threadsQuery.isLoading ? (
        <Skeleton className="h-[480px] w-full rounded-xl" />
      ) : threadsQuery.isError ? (
        <ErrorState
          message="Unable to load assigned student conversations."
          onRetry={() => void threadsQuery.refetch()}
        />
      ) : threads.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            title="No assigned students yet"
            description="When students are matched to you, their message threads will appear here."
          />
        </Card>
      ) : (
        <Card className="overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[calc(100vh-220px)] min-h-[480px]">
          {/* Left: Matched Students List */}
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-[var(--color-border)] overflow-y-auto bg-white">
            <div className="px-4 py-3 border-b border-[var(--color-border)] text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
              Assigned Students ({threads.length})
            </div>
            <div className="divide-y divide-[var(--color-border)]">
              {threads.map((thread) => {
                const active = thread.studentUserId === activeStudentId;
                const online =
                  onlinePeers[thread.studentUserId] ?? thread.isOnline;
                return (
                  <button
                    key={thread.studentUserId}
                    type="button"
                    onClick={() => setSelectedStudentId(thread.studentUserId)}
                    className={`w-full text-left px-4 py-3 transition-colors cursor-pointer flex items-center gap-3 ${
                      active
                        ? 'bg-[var(--color-primary-soft)]'
                        : 'hover:bg-[var(--color-surface-secondary)]'
                    }`}
                  >
                    <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
                      {thread.fullName.charAt(0).toUpperCase()}
                      <span
                        className={`absolute bottom-0 right-0 h-2 w-2 rounded-full ring-2 ring-white ${
                          online ? 'bg-emerald-500' : 'bg-slate-400'
                        }`}
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--color-text)] truncate">
                        {thread.fullName}
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)] truncate">
                        {thread.lastMessage ||
                          thread.email ||
                          thread.mobileNumber ||
                          'No messages yet'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Active Chat */}
          <div className="md:col-span-8 flex flex-col min-h-0">
            {!activeStudentId || chatQuery.isLoading ? (
              <div className="flex-1 p-5 space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-64 w-full" />
              </div>
            ) : chatQuery.isError || !activeStudent ? (
              <div className="flex-1 p-5">
                <ErrorState
                  message="Unable to load messages for this student."
                  onRetry={() => void chatQuery.refetch()}
                />
              </div>
            ) : (
              <>
                {/* Conversation Header */}
                <div className="px-4 py-3 border-b border-[var(--color-border)] bg-white flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] overflow-hidden">
                      {studentAvatarUrl ? (
                        <Image
                          src={studentAvatarUrl}
                          alt={activeStudent.fullName}
                          width={40}
                          height={40}
                          unoptimized
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                      <span
                        aria-label={isStudentOnline ? 'Online' : 'Offline'}
                        className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                          isStudentOnline ? 'bg-emerald-500' : 'bg-slate-400'
                        }`}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-[var(--color-text)] truncate">
                          {activeStudent.fullName}
                        </p>
                        <Badge variant="neutral">Student</Badge>
                      </div>
                      <p className="text-xs text-[var(--color-text-secondary)] flex items-center gap-1.5 truncate">
                        <span
                          className={`font-medium ${
                            isStudentOnline
                              ? 'text-emerald-600'
                              : 'text-slate-500'
                          }`}
                        >
                          {isStudentOnline ? 'Online' : 'Offline'}
                        </span>
                        <span>•</span>
                        <span className="truncate">
                          {activeStudent.email ||
                            activeStudent.mobileNumber ||
                            'Assigned Student'}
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
                          : isStudentOnline
                            ? 'Start voice call'
                            : 'Student is currently offline'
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
                          : isStudentOnline
                            ? 'Start video call'
                            : 'Student is currently offline'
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
                {activeStudentQuota && (
                  <div
                    className={`px-4 py-2 border-b flex items-center justify-between gap-2 text-xs ${
                      isStudentQuotaExhausted
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : 'bg-slate-50 border-[var(--color-border)] text-[var(--color-text-secondary)]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      {isStudentQuotaExhausted ? (
                        <span className="font-medium">
                          Student&apos;s 5-minute free time is up. Waiting for
                          student subscription.
                        </span>
                      ) : (
                        <span>
                          Student Remaining Balance:{' '}
                          <strong className="font-semibold text-[var(--color-text)] tabular-nums">
                            {String(
                              Math.floor(activeStudentQuota.remainingSeconds / 60),
                            ).padStart(2, '0')}
                            :
                            {String(
                              activeStudentQuota.remainingSeconds % 60,
                            ).padStart(2, '0')}
                          </strong>
                        </span>
                      )}
                    </div>
                    <Badge
                      variant={
                        isStudentQuotaExhausted
                          ? 'neutral'
                          : activeStudentQuota.activePlan
                            ? 'success'
                            : 'primary'
                      }
                    >
                      {activeStudentQuota.activePlan
                        ? `Current Plan: ${activeStudentQuota.activePlan.packageName}`
                        : activeStudentQuota.hasPaidPlan
                          ? 'Subscribed'
                          : 'Free Trial'}
                    </Badge>
                  </div>
                )}

                {/* Messages & Call Timeline */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[var(--color-bg)]">
                  {timeline.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[var(--color-text-muted)]">
                      <MessageSquare className="h-8 w-8 mb-2 opacity-40" />
                      <p>
                        No messages yet. Start a conversation with{' '}
                        {activeStudent.fullName}.
                      </p>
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

                {/* Input */}
                <form
                  onSubmit={(e) => void handleSend(e)}
                  className="p-3 border-t border-[var(--color-border)] bg-white flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    disabled={isStudentQuotaExhausted}
                    placeholder={
                      isStudentQuotaExhausted
                        ? 'Student free time is up — waiting for subscription...'
                        : `Message ${activeStudent.fullName}...`
                    }
                    className="flex-1 h-9 px-3 text-sm bg-[var(--color-bg)] border border-[var(--color-border-strong)] rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] disabled:opacity-60"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    loading={sending}
                    disabled={isStudentQuotaExhausted || !text.trim()}
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send
                  </Button>
                </form>
              </>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

export default function CounselorMessagesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[480px] w-full rounded-xl" />}>
      <CounselorMessagesInner />
    </Suspense>
  );
}
