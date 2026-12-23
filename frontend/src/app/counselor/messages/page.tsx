'use client';

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  BookOpen,
  Clock,
  MessageSquare,
  Paperclip,
  Phone,
  Search,
  Send,
  Video,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { AuthenticatedAvatar } from '@/components/messages/authenticated-avatar';
import { CallHistoryEntry } from '@/components/messages/call-history-entry';
import { ChatMessageBubble } from '@/components/messages/chat-message-bubble';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Modal } from '@/components/ui/modal';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import {
  type IncomingRealtimeMessage,
  type IncomingRealtimeMessageDeleted,
  useMessageSocket,
} from '@/hooks/use-message-socket';
import { ApiClientError } from '@/lib/api-client';
import { formatFileSize } from '@/lib/message-attachments';
import { useAuth } from '@/providers/auth-provider';
import { useCall } from '@/providers/call-provider';
import type { CallSessionRecord } from '@/services/calls.service';
import {
  type CounselorChatMessage,
  type CounselorMessageThread,
  counselorService,
} from '@/services/counselor.service';

type TimelineEntry =
  | { kind: 'message'; at: number; item: CounselorChatMessage }
  | { kind: 'call'; at: number; item: CallSessionRecord };

function CounselorMessagesInner() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const {
    startCall,
    callPhase,
    isSocketConnected,
    onlinePeers,
    peerMessagesPresence,
    quotasByStudent,
    seedPeerPresence,
    seedQuota,
    enterMessagesPage,
    leaveMessagesPage,
  } = useCall();
  const initialStudentId = searchParams.get('studentId');

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    initialStudentId,
  );
  const [mobileView, setMobileView] = useState<'list' | 'chat'>(
    initialStudentId ? 'chat' : 'list',
  );
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [replyingTo, setReplyingTo] = useState<CounselorChatMessage | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState<'institutions' | 'programmes' | 'examinations'>('institutions');
  const [pickerSearch, setPickerSearch] = useState('');

  const pickerInstQuery = useQuery({
    queryKey: ['counselor-chat-picker-institutions', pickerSearch],
    queryFn: () =>
      counselorService.listCatalogInstitutions({
        search: pickerSearch.trim() || undefined,
        page: 1,
        limit: 12,
      }),
    enabled: pickerOpen && pickerTab === 'institutions',
  });

  const pickerProgQuery = useQuery({
    queryKey: ['counselor-chat-picker-programmes', pickerSearch],
    queryFn: () =>
      counselorService.listCatalogProgrammes({
        search: pickerSearch.trim() || undefined,
        page: 1,
        limit: 12,
      }),
    enabled: pickerOpen && pickerTab === 'programmes',
  });

  const pickerExamQuery = useQuery({
    queryKey: ['counselor-chat-picker-examinations', pickerSearch],
    queryFn: () =>
      counselorService.listCatalogExaminations({
        search: pickerSearch.trim() || undefined,
        page: 1,
        limit: 12,
      }),
    enabled: pickerOpen && pickerTab === 'examinations',
  });

  const insertCardText = (summary: string) => {
    setText((prev) => (prev.trim() ? `${prev.trim()}\n\n${summary}` : summary));
    setPickerOpen(false);
    toast.success('Card inserted — review and click Send.');
  };
  const [isPageVisible, setIsPageVisible] = useState(() =>
    typeof document === 'undefined'
      ? true
      : document.visibilityState === 'visible',
  );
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
    if (!activeStudentId || !isSocketConnected || !isPageVisible) {
      leaveMessagesPage();
      return;
    }
    enterMessagesPage(activeStudentId);
    return () => {
      leaveMessagesPage();
    };
  }, [
    activeStudentId,
    isSocketConnected,
    isPageVisible,
    enterMessagesPage,
    leaveMessagesPage,
  ]);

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
      const loadedId = chatQuery.data.student.studentUserId;
      queryClient.setQueryData(
        ['counselor-message-threads'],
        (prev: CounselorMessageThread[] | undefined) =>
          prev?.map((t) =>
            t.studentUserId === loadedId ? { ...t, unreadCount: 0 } : t,
          ),
      );
      void queryClient.invalidateQueries({
        queryKey: ['counselor-unread-messages-count'],
      });
    }
    if (chatQuery.data?.quota) {
      seedQuota(chatQuery.data.quota);
    }
  }, [
    chatQuery.data?.student,
    chatQuery.data?.quota,
    seedPeerPresence,
    seedQuota,
    queryClient,
  ]);

  const handleRealtimeMessage = useCallback(
    (incoming: IncomingRealtimeMessage) => {
      const targetStudentId = incoming.studentUserId ?? activeStudentId;
      const isViewingTarget =
        Boolean(targetStudentId) &&
        targetStudentId === activeStudentId &&
        document.visibilityState === 'visible';
      const isIncomingFromStudent = incoming.senderUserId !== user?.id;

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
                  isDeletedForEveryone: incoming.isDeletedForEveryone,
                  replyTo: incoming.replyTo ?? null,
                  attachment: incoming.attachment ?? null,
                },
              ],
            };
          },
        );

        // WhatsApp-style: bump recently messaged thread to the top and update unread count
        queryClient.setQueryData(
          ['counselor-message-threads'],
          (prev: CounselorMessageThread[] | undefined) => {
            if (!prev) return prev;
            const preview = incoming.isDeletedForEveryone
              ? 'This message was deleted'
              : incoming.body ||
                (incoming.attachment
                  ? `Attachment: ${incoming.attachment.name}`
                  : null);
            const updated = prev.map((t) => {
              if (t.studentUserId !== targetStudentId) return t;
              return {
                ...t,
                lastMessage: preview ?? t.lastMessage,
                lastMessageAt: incoming.createdAt,
                unreadCount:
                  isIncomingFromStudent && !isViewingTarget
                    ? (t.unreadCount ?? 0) + 1
                    : isViewingTarget
                      ? 0
                      : t.unreadCount,
              };
            });
            return [...updated].sort((a, b) => {
              const aTime = new Date(a.lastMessageAt ?? a.assignedAt).getTime();
              const bTime = new Date(b.lastMessageAt ?? b.assignedAt).getTime();
              return bTime - aTime;
            });
          },
        );

        if (isViewingTarget && isIncomingFromStudent) {
          void counselorService
            .markStudentMessagesRead(targetStudentId)
            .then(() => {
              void queryClient.invalidateQueries({
                queryKey: ['counselor-unread-messages-count'],
              });
            })
            .catch(() => {});
        } else if (isIncomingFromStudent) {
          void queryClient.invalidateQueries({
            queryKey: ['counselor-unread-messages-count'],
          });
        }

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

  const handleRealtimeMessageDeleted = useCallback(
    (deleted: IncomingRealtimeMessageDeleted) => {
      const targetStudentId = deleted.studentUserId ?? activeStudentId;
      if (targetStudentId) {
        queryClient.setQueryData(
          ['counselor-student-messages', targetStudentId],
          (
            prev:
              | Awaited<ReturnType<typeof counselorService.getStudentMessages>>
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
        void queryClient.invalidateQueries({
          queryKey: ['counselor-student-messages', targetStudentId],
        });
      }
    },
    [queryClient, activeStudentId],
  );

  useMessageSocket(handleRealtimeMessage, handleRealtimeMessageDeleted);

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
    if (!body && !selectedFile) return;

    setSending(true);
    setUploadProgress(selectedFile ? 0 : null);
    try {
      const created = selectedFile
        ? await counselorService.uploadStudentMessageAttachment(
            activeStudentId,
            selectedFile,
            {
              body,
              replyToMessageId: replyingTo?.id,
              onProgress: (pct) => setUploadProgress(pct),
            },
          )
        : await counselorService.sendStudentMessage(
            activeStudentId,
            body,
            replyingTo?.id,
          );

      setText('');
      setSelectedFile(null);
      setReplyingTo(null);
      if (fileInputRef.current) fileInputRef.current.value = '';

      queryClient.setQueryData(
        ['counselor-student-messages', activeStudentId],
        (
          prev:
            | Awaited<ReturnType<typeof counselorService.getStudentMessages>>
            | undefined,
        ) => {
          if (!prev || prev.messages.some((m) => m.id === created.id)) {
            return prev;
          }
          return { ...prev, messages: [...prev.messages, created] };
        },
      );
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
      setUploadProgress(null);
    }
  };

  const handleDeleteMessage = async (
    message: CounselorChatMessage,
    scope: 'me' | 'everyone',
  ) => {
    if (!activeStudentId) return;
    try {
      await counselorService.deleteStudentMessage(
        activeStudentId,
        message.id,
        scope,
      );
      handleRealtimeMessageDeleted({
        id: message.id,
        scope,
        studentUserId: activeStudentId,
      });
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to delete message.',
      );
    }
  };

  const threads = threadsQuery.data ?? [];
  const activeStudent = chatQuery.data?.student ?? null;
  const isStudentOnline = activeStudent
    ? (onlinePeers[activeStudent.studentUserId] ?? activeStudent.isOnline)
    : false;
  const studentMsgPresence = activeStudent
    ? peerMessagesPresence[activeStudent.studentUserId]
    : undefined;
  const isStudentInMessages = Boolean(
    studentMsgPresence?.inMessagesPage &&
    (studentMsgPresence.peerUserIds.length === 0 ||
      (user?.id ? studentMsgPresence.peerUserIds.includes(user.id) : true)),
  );
  const activeStudentQuota = activeStudent
    ? (quotasByStudent[activeStudent.studentUserId] ??
      chatQuery.data?.quota ??
      null)
    : null;
  const isStudentQuotaExhausted = activeStudentQuota
    ? activeStudentQuota.isExhausted
    : false;
  const isCountdownActive = Boolean(
    activeStudent &&
    activeStudentQuota &&
    !isStudentQuotaExhausted &&
    callPhase === 'IDLE' &&
    isSocketConnected &&
    isPageVisible &&
    isStudentOnline &&
    isStudentInMessages,
  );
  const canCall =
    Boolean(activeStudent) && callPhase === 'IDLE' && !isStudentQuotaExhausted;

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
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 px-5 py-4 shadow-xs">
        <h1 className="text-xl font-extrabold tracking-tight text-[var(--color-text)]">Messages</h1>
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
        <Card className="overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[calc(100dvh-165px)] md:h-[calc(100vh-220px)] min-h-[460px]">
          {/* Left: Matched Students List */}
          <div
            className={`${
              mobileView === 'chat' ? 'hidden md:block' : 'block'
            } md:col-span-4 border-b md:border-b-0 md:border-r border-[var(--color-border)] overflow-y-auto bg-white`}
          >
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
                    onClick={() => {
                      setSelectedStudentId(thread.studentUserId);
                      setMobileView('chat');
                    }}
                    className={`w-full text-left px-4 py-3 transition-colors cursor-pointer flex items-center gap-3 ${
                      active
                        ? 'bg-[var(--color-primary-soft)]'
                        : 'hover:bg-[var(--color-surface-secondary)]'
                    }`}
                  >
                    <span className="relative shrink-0">
                      <AuthenticatedAvatar
                        src={thread.profileImageUrl}
                        alt={thread.fullName}
                        sizeClass="h-9 w-9"
                        iconClass="h-4 w-4 text-[var(--color-primary)]"
                      />
                      <span
                        className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                          online ? 'bg-emerald-500' : 'bg-slate-400'
                        }`}
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[var(--color-text)] truncate">
                          {thread.fullName}
                        </p>
                        {thread.lastMessageAt && (
                          <span className="text-[10px] text-[var(--color-text-muted)] shrink-0">
                            {new Date(thread.lastMessageAt).toLocaleTimeString(
                              [],
                              { hour: '2-digit', minute: '2-digit' },
                            )}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p
                          className={`text-xs truncate ${
                            thread.unreadCount > 0
                              ? 'font-semibold text-[var(--color-text)]'
                              : 'text-[var(--color-text-secondary)]'
                          }`}
                        >
                          {thread.lastMessage ||
                            thread.email ||
                            thread.mobileNumber ||
                            'No messages yet'}
                        </p>
                        {thread.unreadCount > 0 && (
                          <span className="min-w-5 h-5 px-1.5 inline-flex items-center justify-center rounded-full bg-emerald-600 text-white text-[11px] font-semibold tabular-nums shrink-0">
                            {thread.unreadCount > 99 ? '99+' : thread.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Active Chat */}
          <div
            className={`${
              mobileView === 'list' ? 'hidden md:flex' : 'flex'
            } md:col-span-8 flex-col min-h-0`}
          >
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
                <div className="px-3 sm:px-4 py-3 border-b border-[var(--color-border)] bg-white flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => setMobileView('list')}
                      aria-label="Back to students list"
                      className="md:hidden p-1.5 -ml-1 rounded-md border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text)] cursor-pointer shrink-0"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div className="relative shrink-0">
                      <AuthenticatedAvatar
                        src={activeStudent.profileImageUrl}
                        alt={activeStudent.fullName}
                        sizeClass="h-10 w-10"
                        iconClass="h-4 w-4 text-[var(--color-primary)]"
                      />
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
                          <span
                            className={`ml-2 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              isCountdownActive
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {isCountdownActive
                              ? 'Active'
                              : 'Paused (waiting for student in messages)'}
                          </span>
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
                        <ChatMessageBubble
                          key={msg.id}
                          message={msg}
                          peerName={activeStudent.fullName}
                          attachmentPath={`/counselor/messages/${activeStudent.studentUserId}/attachments/${msg.id}`}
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
                            {replyingTo.isMine
                              ? 'yourself'
                              : activeStudent.fullName}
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
                            if (fileInputRef.current)
                              fileInputRef.current.value = '';
                          }}
                          className="p-1 rounded hover:bg-slate-100 text-[var(--color-text-muted)] cursor-pointer disabled:opacity-50"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Input */}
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
                    disabled={isStudentQuotaExhausted || sending}
                    onClick={() => fileInputRef.current?.click()}
                    className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-60 cursor-pointer"
                  >
                    <Paperclip className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    title="Insert College / Course / Exam card"
                    disabled={isStudentQuotaExhausted || sending}
                    onClick={() => setPickerOpen(true)}
                    className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-[var(--color-primary)] hover:bg-indigo-50 disabled:opacity-60 cursor-pointer"
                  >
                    <BookOpen className="h-4 w-4" />
                  </button>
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
                    disabled={
                      isStudentQuotaExhausted || (!text.trim() && !selectedFile)
                    }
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

      {/* Quick Insert College / Course / Exam Card Modal */}
      <Modal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Insert College / Course / Exam Card"
        description="Search and click any record to insert its summary straight into your message."
      >
        <div className="space-y-3">
          <div className="flex gap-1.5">
            {(
              [
                { key: 'institutions', label: 'Colleges' },
                { key: 'programmes', label: 'Courses' },
                { key: 'examinations', label: 'Exams' },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setPickerTab(t.key)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  pickerTab === t.key
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="search"
              value={pickerSearch}
              onChange={(e) => setPickerSearch(e.target.value)}
              placeholder={`Search ${pickerTab}...`}
              className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="max-h-64 overflow-y-auto space-y-1.5">
            {pickerTab === 'institutions' &&
              (pickerInstQuery.isLoading ? (
                <Skeleton className="h-14 w-full" />
              ) : (pickerInstQuery.data?.data ?? []).length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No colleges found.
                </p>
              ) : (
                (pickerInstQuery.data?.data ?? []).map((inst) => (
                  <button
                    key={inst.id}
                    type="button"
                    onClick={() => {
                      const loc = [inst.district?.name, inst.state?.name]
                        .filter(Boolean)
                        .join(', ');
                      const lines = [
                        `College: ${inst.canonicalName}`,
                        loc ? `Location: ${loc}` : null,
                        `Type: ${inst.institutionType.name} | ${inst.ownership.name}`,
                        `Courses Offered: ${inst._count.programmeOfferings}`,
                        inst.websites[0]?.url
                          ? `Website: ${inst.websites[0].url}`
                          : null,
                        inst.contacts[0]?.phone
                          ? `Phone: ${inst.contacts[0].phone}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join('\n');
                      insertCardText(lines);
                    }}
                    className="w-full text-left p-2.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-slate-900">
                      {inst.canonicalName}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {[inst.district?.name, inst.state?.name]
                        .filter(Boolean)
                        .join(', ') || 'India'}{' '}
                      • {inst.institutionType.name}
                    </p>
                  </button>
                ))
              ))}

            {pickerTab === 'programmes' &&
              (pickerProgQuery.isLoading ? (
                <Skeleton className="h-14 w-full" />
              ) : (pickerProgQuery.data?.data ?? []).length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No courses found.
                </p>
              ) : (
                (pickerProgQuery.data?.data ?? []).map((prog) => (
                  <button
                    key={prog.id}
                    type="button"
                    onClick={() => {
                      const lines = [
                        `Course: ${prog.name}`,
                        `Level: ${prog.educationLevel.name} | ${prog.qualification.name}`,
                        prog.stream?.name ? `Stream: ${prog.stream.name}` : null,
                        prog.defaultDuration?.displayLabel
                          ? `Duration: ${prog.defaultDuration.displayLabel}`
                          : null,
                        `Offered at: ${prog._count.offerings} college(s)`,
                      ]
                        .filter(Boolean)
                        .join('\n');
                      insertCardText(lines);
                    }}
                    className="w-full text-left p-2.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-slate-900">
                      {prog.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {prog.educationLevel.name} • {prog.qualification.name}
                    </p>
                  </button>
                ))
              ))}

            {pickerTab === 'examinations' &&
              (pickerExamQuery.isLoading ? (
                <Skeleton className="h-14 w-full" />
              ) : (pickerExamQuery.data?.data ?? []).length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No examinations found.
                </p>
              ) : (
                (pickerExamQuery.data?.data ?? []).map((exam) => (
                  <button
                    key={exam.id}
                    type="button"
                    onClick={() => {
                      const lines = [
                        `Exam: ${exam.name}${exam.shortName ? ` (${exam.shortName})` : ''}`,
                        `Category: ${exam.category.name} | Authority: ${exam.authority.shortName ?? exam.authority.name}`,
                        `Scope: ${exam.scopeLevel}${exam.state?.name ? ` (${exam.state.name})` : ''}`,
                        exam.officialUrl ? `Website: ${exam.officialUrl}` : null,
                      ]
                        .filter(Boolean)
                        .join('\n');
                      insertCardText(lines);
                    }}
                    className="w-full text-left p-2.5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-slate-900">
                      {exam.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {exam.category.name} •{' '}
                      {exam.authority.shortName ?? exam.authority.name}
                    </p>
                  </button>
                ))
              ))}
          </div>
        </div>
      </Modal>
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
