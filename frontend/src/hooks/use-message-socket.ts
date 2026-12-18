'use client';

import { useEffect, useRef } from 'react';
import type {
  ChatMessageAttachment,
  ChatMessageReply,
} from '@/services/student.service';

export interface IncomingRealtimeMessage {
  id: string;
  senderUserId: string;
  body: string;
  createdAt: string;
  studentUserId?: string;
  isDeletedForEveryone?: boolean;
  replyTo?: ChatMessageReply | null;
  attachment?: ChatMessageAttachment | null;
}

export interface IncomingRealtimeMessageDeleted {
  id: string;
  scope: 'me' | 'everyone';
  studentUserId: string;
}

function useWindowCustomEvent<T>(
  eventName: string,
  handler?: (detail: T) => void,
) {
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    const listener = (event: Event) => {
      const custom = event as CustomEvent<T>;
      if (custom.detail && handlerRef.current) {
        handlerRef.current(custom.detail);
      }
    };
    window.addEventListener(eventName, listener);
    return () => {
      window.removeEventListener(eventName, listener);
    };
  }, [eventName]);
}

export function useMessageSocket(
  onNewMessage: (msg: IncomingRealtimeMessage) => void,
  onMessageDeleted?: (deleted: IncomingRealtimeMessageDeleted) => void,
) {
  useWindowCustomEvent('educareus:message', onNewMessage);
  useWindowCustomEvent('educareus:message-deleted', onMessageDeleted);
}

export function useAdminMessageSocket<TNew = unknown, TDeleted = unknown>(
  onNewMessage: (msg: TNew) => void,
  onMessageDeleted?: (deleted: TDeleted) => void,
) {
  useWindowCustomEvent('educareus:admin-message', onNewMessage);
  useWindowCustomEvent('educareus:admin-message-deleted', onMessageDeleted);
}
