'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  MessageSquare,
  Paperclip,
  Send,
  User,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { ChatMessageBubble } from '@/components/messages/chat-message-bubble';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import { formatFileSize } from '@/lib/message-attachments';
import { useAuth } from '@/providers/auth-provider';
import { useCall } from '@/providers/call-provider';
import {
  createStaffMessagesClient,
  type StaffMessageThread,
} from '@/services/staff-messages.service';
import type {
  ChatMessageAttachment,
  ChatMessageItem,
  ChatMessageReply,
} from '@/services/student.service';

interface StaffRealtimeNewEvent {
  id: string;
  senderUserId: string;
  body: string;
  createdAt: string;
  isDeletedForEveryone?: boolean;
  replyTo?: ChatMessageReply | null;
  attachment?: ChatMessageAttachment | null;
  adminUserId: string;
  counselorUserId: string;
}

interface StaffRealtimeDeletedEvent {
  id: string;
  scope: 'me' | 'everyone';
  adminUserId: string;
  counselorUserId: string;
}

interface StaffMessagesWorkspaceProps {
  title: string;
  subtitle: string;
  peerLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  mode: 'counselor-to-admin' | 'admin-to-counselor';
  basePath: string;
  unreadQueryKey: string;
}

export function StaffMessagesWorkspace({
  title,
  subtitle,
  peerLabel,
  emptyTitle,
  emptyDescription,
  mode,
  basePath,
  unreadQueryKey,
}: StaffMessagesWorkspaceProps) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { isSocketConnected, onlinePeers, seedPeerPresence } = useCall();
  const client = React.useMemo(
    () => createStaffMessagesClient(basePath),
    [basePath],
  );

  const threadsKey = React.useMemo(
    () => ['staff-message-threads', mode],
    [mode],
  );

  const [selectedPeerId, setSelectedPeerId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [replyingTo, setReplyingTo] = useState<ChatMessageItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const threadsQuery = useQuery({
    queryKey: threadsKey,
    queryFn: () => client.listThreads(),
    enabled: Boolean(user),
    refetchInterval: isSocketConnected ? 30000 : 10000,
  });

  const activePeerId =
    selectedPeerId ?? threadsQuery.data?.[0]?.peerUserId ?? null;

  const chatQuery = useQuery({
    queryKey: ['staff-messages', mode, activePeerId],
    queryFn: () => client.getMessages(activePeerId!),
    enabled: Boolean(user) && Boolean(activePeerId),
    refetchInterval: isSocketConnected ? 30000 : 10000,
  });

  useEffect(() => {
    for (const thread of threadsQuery.data ?? []) {
      seedPeerPresence(thread.peerUserId, thread.isOnline);
    }
  }, [threadsQuery.data, seedPeerPresence]);

  useEffect(() => {
    if (chatQuery.data?.peer) {
      seedPeerPresence(chatQuery.data.peer.userId, chatQuery.data.peer.isOnline);
      const loadedId = chatQuery.data.peer.userId;
      queryClient.setQueryData(
        threadsKey,
        (prev: StaffMessageThread[] | undefined) =>
          prev?.map((t) =>
            t.peerUserId === loadedId ? { ...t, unreadCount: 0 } : t,
          ),
      );
      void queryClient.invalidateQueries({ queryKey: [unreadQueryKey] });
    }
  }, [
    chatQuery.data?.peer,
    seedPeerPresence,
    queryClient,
    threadsKey,
    unreadQueryKey,
  ]);

  const handleRealtimeMessage = useCallback(
    (incoming: StaffRealtimeNewEvent) => {
      const targetPeerId =
        mode === 'admin-to-counselor'
          ? incoming.counselorUserId
          : incoming.adminUserId;
      const isViewingTarget =
        Boolean(targetPeerId) &&
        targetPeerId === activePeerId &&
        document.visibilityState === 'visible';
      const isIncomingFromPeer = incoming.senderUserId !== user?.id;

      if (targetPeerId) {
        queryClient.setQueryData(
          ['staff-messages', mode, targetPeerId],
          (
            prev:
              | Awaited<ReturnType<typeof client.getMessages>>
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

        queryClient.setQueryData(
          threadsKey,
          (prev: StaffMessageThread[] | undefined) => {
            if (!prev) return prev;
            const preview = incoming.isDeletedForEveryone
              ? 'This message was deleted'
              : incoming.body ||
                (incoming.attachment
                  ? `Attachment: ${incoming.attachment.name}`
                  : null);
            const updated = prev.map((t) => {
              if (t.peerUserId !== targetPeerId) return t;
              return {
                ...t,
                lastMessage: preview ?? t.lastMessage,
                lastMessageAt: incoming.createdAt,
                unreadCount:
                  isIncomingFromPeer && !isViewingTarget
                    ? (t.unreadCount ?? 0) + 1
                    : isViewingTarget
                      ? 0
                      : t.unreadCount,
              };
            });
            return [...updated].sort((a, b) => {
              const aTime = new Date(a.lastMessageAt ?? a.createdAt).getTime();
              const bTime = new Date(b.lastMessageAt ?? b.createdAt).getTime();
              return bTime - aTime;
            });
          },
        );

        if (isViewingTarget && isIncomingFromPeer) {
          void client
            .markRead(targetPeerId)
            .then(() => {
              void queryClient.invalidateQueries({ queryKey: [unreadQueryKey] });
            })
            .catch(() => {});
        } else if (isIncomingFromPeer) {
          void queryClient.invalidateQueries({ queryKey: [unreadQueryKey] });
        }

        void queryClient.invalidateQueries({
          queryKey: ['staff-messages', mode, targetPeerId],
        });
      }
      void queryClient.invalidateQueries({ queryKey: threadsKey });
    },
    [
      activePeerId,
      client,
      mode,
      queryClient,
      threadsKey,
      unreadQueryKey,
      user?.id,
    ],
  );

  const handleRealtimeDeleted = useCallback(
    (deleted: StaffRealtimeDeletedEvent) => {
      const targetPeerId =
        mode === 'admin-to-counselor'
          ? deleted.counselorUserId
          : deleted.adminUserId;
      if (!targetPeerId) return;

      queryClient.setQueryData(
        ['staff-messages', mode, targetPeerId],
        (
          prev:
            | Awaited<ReturnType<typeof client.getMessages>>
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
        queryKey: ['staff-messages', mode, targetPeerId],
      });
      void queryClient.invalidateQueries({ queryKey: threadsKey });
      void queryClient.invalidateQueries({ queryKey: [unreadQueryKey] });
    },
    [mode, queryClient, threadsKey, unreadQueryKey],
  );

  useEffect(() => {
    const onNew = (event: Event) => {
      const custom = event as CustomEvent<StaffRealtimeNewEvent>;
      if (custom.detail) handleRealtimeMessage(custom.detail);
    };
    const onDel = (event: Event) => {
      const custom = event as CustomEvent<StaffRealtimeDeletedEvent>;
      if (custom.detail) handleRealtimeDeleted(custom.detail);
    };
    window.addEventListener('educareus:admin-message', onNew);
    window.addEventListener('educareus:admin-message-deleted', onDel);
    return () => {
      window.removeEventListener('educareus:admin-message', onNew);
      window.removeEventListener('educareus:admin-message-deleted', onDel);
    };
  }, [handleRealtimeMessage, handleRealtimeDeleted]);

  const messages = chatQuery.data?.messages ?? [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activePeerId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeerId) return;
    const body = text.trim();
    if (!body && !selectedFile) return;

    setSending(true);
    setUploadProgress(selectedFile ? 0 : null);
    try {
      const created = selectedFile
        ? await client.uploadAttachment(activePeerId, selectedFile, {
            body,
            replyToMessageId: replyingTo?.id,
            onProgress: (pct) => setUploadProgress(pct),
          })
        : await client.sendMessage(activePeerId, body, replyingTo?.id);

      setText('');
      setSelectedFile(null);
      setReplyingTo(null);
      if (fileInputRef.current) fileInputRef.current.value = '';

      queryClient.setQueryData(
        ['staff-messages', mode, activePeerId],
        (
          prev:
            | Awaited<ReturnType<typeof client.getMessages>>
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
          queryKey: ['staff-messages', mode, activePeerId],
        }),
        queryClient.invalidateQueries({ queryKey: threadsKey }),
      ]);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to send message.',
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
    if (!activePeerId) return;
    try {
      await client.deleteMessage(activePeerId, message.id, scope);
      handleRealtimeDeleted({
        id: message.id,
        scope,
        adminUserId:
          mode === 'admin-to-counselor' ? (user?.id ?? '') : activePeerId,
        counselorUserId:
          mode === 'admin-to-counselor' ? activePeerId : (user?.id ?? ''),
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
  const activePeer = chatQuery.data?.peer ?? null;
  const isPeerOnline = activePeer
    ? (onlinePeers[activePeer.userId] ?? activePeer.isOnline)
    : false;

  return (
    <div className="w-full min-w-0 space-y-4 max-w-7xl">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 px-5 py-4 shadow-xs">
        <h1 className="text-xl font-extrabold tracking-tight text-[var(--color-text)]">{title}</h1>
        <p className="text-sm text-[var(--color-text-secondary)]">
          {subtitle}
        </p>
      </div>

      {threadsQuery.isLoading ? (
        <Skeleton className="h-[480px] w-full rounded-xl" />
      ) : threadsQuery.isError ? (
        <ErrorState
          message={`Unable to load ${peerLabel.toLowerCase()} conversations.`}
          onRetry={() => void threadsQuery.refetch()}
        />
      ) : threads.length === 0 ? (
        <Card className="p-6">
          <EmptyState title={emptyTitle} description={emptyDescription} />
        </Card>
      ) : (
        <Card className="overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[calc(100dvh-215px)] md:h-[calc(100dvh-220px)] min-h-[380px] md:min-h-[480px]">
          <div
            className={`${
              mobileView === 'chat' ? 'hidden md:block' : 'block'
            } md:col-span-4 border-b md:border-b-0 md:border-r border-[var(--color-border)] overflow-y-auto bg-white`}
          >
            <div className="px-4 py-3 border-b border-[var(--color-border)] text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
              {peerLabel} ({threads.length})
            </div>
            <div className="divide-y divide-[var(--color-border)]">
              {threads.map((thread) => {
                const active = thread.peerUserId === activePeerId;
                const online =
                  onlinePeers[thread.peerUserId] ?? thread.isOnline;
                return (
                  <button
                    key={thread.peerUserId}
                    type="button"
                    onClick={() => {
                      setSelectedPeerId(thread.peerUserId);
                      setMobileView('chat');
                    }}
                    className={`w-full text-left px-4 py-3 transition-colors cursor-pointer flex items-center gap-3 ${
                      active
                        ? 'bg-[var(--color-primary-soft)]'
                        : 'hover:bg-[var(--color-surface-secondary)]'
                    }`}
                  >
                    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)] text-xs font-semibold">
                      {thread.fullName.charAt(0).toUpperCase()}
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
                            {thread.unreadCount > 99
                              ? '99+'
                              : thread.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className={`${
              mobileView === 'list' ? 'hidden md:flex' : 'flex'
            } md:col-span-8 flex-col min-h-0`}
          >
            {!activePeerId || chatQuery.isLoading ? (
              <div className="flex-1 p-5 space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-64 w-full" />
              </div>
            ) : chatQuery.isError || !activePeer ? (
              <div className="flex-1 p-5">
                <ErrorState
                  message="Unable to load messages."
                  onRetry={() => void chatQuery.refetch()}
                />
              </div>
            ) : (
              <>
                <div className="px-3 sm:px-4 py-3 border-b border-[var(--color-border)] bg-white flex items-center justify-between gap-2 sm:gap-3">
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileView('list')}
                      aria-label="Back to list"
                      className="md:hidden p-1.5 -ml-1 rounded-md border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text)] cursor-pointer shrink-0"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                      <User className="h-4 w-4" />
                      <span
                        className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                          isPeerOnline ? 'bg-emerald-500' : 'bg-slate-400'
                        }`}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--color-text)] truncate">
                        {activePeer.fullName}
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)] truncate">
                        {isPeerOnline ? 'Online' : 'Offline'}
                        {activePeer.email ? ` • ${activePeer.email}` : ''}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[var(--color-bg)]">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[var(--color-text-muted)]">
                      <MessageSquare className="h-8 w-8 mb-2 opacity-40" />
                      <p>
                        No messages yet. Start a conversation with{' '}
                        {activePeer.fullName}.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => (
                      <ChatMessageBubble
                        key={msg.id}
                        message={msg}
                        peerName={activePeer.fullName}
                        attachmentPath={`${basePath}/${activePeer.userId}/attachments/${msg.id}`}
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
                    ))
                  )}
                  <div ref={bottomRef} />
                </div>

                {(replyingTo || selectedFile) && (
                  <div className="px-3 py-2 border-t border-[var(--color-border)] bg-slate-50 space-y-1.5 text-xs">
                    {replyingTo && (
                      <div className="flex items-center justify-between gap-2 rounded-md bg-white border border-[var(--color-border)] px-2.5 py-1.5">
                        <div className="min-w-0">
                          <span className="font-semibold text-[var(--color-primary)]">
                            Replying to{' '}
                            {replyingTo.isMine
                              ? 'yourself'
                              : activePeer.fullName}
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

                <form
                  onSubmit={(e) => void handleSend(e)}
                  className="p-2.5 sm:p-3 border-t border-[var(--color-border)] bg-white flex items-center gap-1.5 sm:gap-2 min-w-0"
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
                    disabled={sending}
                    onClick={() => fileInputRef.current?.click()}
                    className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-md border border-[var(--color-border-strong)] bg-[var(--color-bg)] text-[var(--color-text-secondary)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-60 cursor-pointer"
                  >
                    <Paperclip className="h-4 w-4" />
                  </button>
                  <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={`Message ${activePeer.fullName}...`}
                    className="flex-1 min-w-0 h-9 px-3 text-sm bg-[var(--color-bg)] border border-[var(--color-border-strong)] rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)]"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    loading={sending}
                    disabled={!text.trim() && !selectedFile}
                    className="shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Send</span>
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
