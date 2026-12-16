'use client';

import React, { useEffect, useState } from 'react';
import {
  Ban,
  Download,
  FileText,
  Paperclip,
  Reply,
  Trash2,
  Users,
} from 'lucide-react';
import {
  downloadAttachmentFile,
  fetchAttachmentBlobUrl,
  formatFileSize,
} from '@/lib/message-attachments';
import type { ChatMessageItem } from '@/services/student.service';

interface ChatMessageBubbleProps {
  message: ChatMessageItem;
  peerName: string;
  attachmentPath: string;
  onReply: (message: ChatMessageItem) => void;
  onDelete: (message: ChatMessageItem, scope: 'me' | 'everyone') => void;
  formatTime: (iso: string) => string;
}

export function ChatMessageBubble({
  message,
  peerName,
  attachmentPath,
  onReply,
  onDelete,
  formatTime,
}: ChatMessageBubbleProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  const isImage =
    !message.isDeletedForEveryone &&
    Boolean(message.attachment?.mimeType?.startsWith('image/'));

  useEffect(() => {
    if (!isImage) return;
    let cancelled = false;
    let objectUrl: string | null = null;

    void fetchAttachmentBlobUrl(attachmentPath)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        objectUrl = url;
        setImagePreviewUrl(url);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [isImage, attachmentPath]);

  const handleDownload = async () => {
    if (!message.attachment) return;
    setDownloading(true);
    try {
      await downloadAttachmentFile(attachmentPath, message.attachment.name);
    } finally {
      setDownloading(false);
    }
  };

  if (message.isDeletedForEveryone) {
    return (
      <div
        className={`flex ${message.isMine ? 'justify-end' : 'justify-start'}`}
      >
        <div
          className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-xs italic flex items-center gap-1.5 border ${
            message.isMine
              ? 'bg-slate-100 text-[var(--color-text-muted)] border-[var(--color-border)] rounded-br-sm'
              : 'bg-white text-[var(--color-text-muted)] border-[var(--color-border)] rounded-bl-sm'
          }`}
        >
          <Ban className="h-3.5 w-3.5 shrink-0" />
          <span>This message was deleted</span>
          <span className="ml-1 text-[10px] not-italic opacity-75">
            {formatTime(message.createdAt)}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`group flex items-end gap-1.5 ${
        message.isMine ? 'justify-end' : 'justify-start'
      }`}
    >
      {message.isMine && (
        <div className="relative flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity">
          <button
            type="button"
            title="Reply"
            onClick={() => onReply(message)}
            className="p-1.5 rounded-full text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)] cursor-pointer"
          >
            <Reply className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Delete options"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="p-1.5 rounded-full text-[var(--color-text-muted)] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 bottom-8 z-20 w-44 rounded-lg border border-[var(--color-border)] bg-white shadow-lg py-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete(message, 'me');
                }}
                className="w-full px-3 py-1.5 text-left text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)] flex items-center gap-2 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                Delete for me
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete(message, 'everyone');
                }}
                className="w-full px-3 py-1.5 text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
              >
                <Users className="h-3.5 w-3.5" />
                Delete for everyone
              </button>
            </div>
          )}
        </div>
      )}

      <div
        className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 py-2.5 text-sm shadow-xs ${
          message.isMine
            ? 'bg-[var(--color-primary)] text-white rounded-br-sm'
            : 'bg-white text-[var(--color-text)] border border-[var(--color-border)] rounded-bl-sm'
        }`}
      >
        {message.replyTo && (
          <div
            className={`mb-2 rounded-lg px-2.5 py-1.5 text-xs border-l-2 ${
              message.isMine
                ? 'bg-white/15 border-white/70 text-white/90'
                : 'bg-[var(--color-surface-secondary)] border-[var(--color-primary)] text-[var(--color-text-secondary)]'
            }`}
          >
            <p className="font-semibold text-[11px]">
              {message.replyTo.senderUserId === message.senderUserId &&
              message.isMine
                ? 'You'
                : peerName}
            </p>
            <p className="truncate">
              {message.replyTo.isDeletedForEveryone
                ? 'This message was deleted'
                : message.replyTo.body ||
                  (message.replyTo.attachmentName
                    ? `Attachment: ${message.replyTo.attachmentName}`
                    : 'Message')}
            </p>
          </div>
        )}

        {message.attachment && (
          <div className="mb-1.5 space-y-1.5">
            {isImage && imagePreviewUrl && (
              <a
                href={imagePreviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block overflow-hidden rounded-lg border border-black/10"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imagePreviewUrl}
                  alt={message.attachment.name}
                  className="max-h-56 w-auto object-cover"
                />
              </a>
            )}

            <div
              className={`flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-xs ${
                message.isMine
                  ? 'bg-white/15 text-white'
                  : 'bg-[var(--color-surface-secondary)] text-[var(--color-text)]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {isImage ? (
                  <Paperclip className="h-4 w-4 shrink-0" />
                ) : (
                  <FileText className="h-4 w-4 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="font-medium truncate">
                    {message.attachment.name}
                  </p>
                  <p
                    className={`text-[10px] ${
                      message.isMine
                        ? 'text-white/75'
                        : 'text-[var(--color-text-muted)]'
                    }`}
                  >
                    {formatFileSize(message.attachment.sizeBytes)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={downloading}
                onClick={() => void handleDownload()}
                className={`shrink-0 inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium cursor-pointer disabled:opacity-60 ${
                  message.isMine
                    ? 'bg-white/20 hover:bg-white/30 text-white'
                    : 'bg-white border border-[var(--color-border)] hover:bg-slate-50 text-[var(--color-text)]'
                }`}
              >
                <Download className="h-3 w-3" />
                {downloading ? '...' : 'Save'}
              </button>
            </div>
          </div>
        )}

        {message.body && (
          <p className="whitespace-pre-wrap break-words">{message.body}</p>
        )}

        <p
          className={`mt-1 text-[10px] ${
            message.isMine ? 'text-white/70' : 'text-[var(--color-text-muted)]'
          }`}
        >
          {formatTime(message.createdAt)}
        </p>
      </div>

      {!message.isMine && (
        <div className="relative flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity">
          <button
            type="button"
            title="Reply"
            onClick={() => onReply(message)}
            className="p-1.5 rounded-full text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)] cursor-pointer"
          >
            <Reply className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Delete for me"
            onClick={() => onDelete(message, 'me')}
            className="p-1.5 rounded-full text-[var(--color-text-muted)] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
