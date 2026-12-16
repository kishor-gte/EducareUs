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

export function useMessageSocket(
  onNewMessage: (msg: IncomingRealtimeMessage) => void,
  onMessageDeleted?: (deleted: IncomingRealtimeMessageDeleted) => void,
) {
  const callbackRef = useRef(onNewMessage);
  const deletedRef = useRef(onMessageDeleted);

  useEffect(() => {
    callbackRef.current = onNewMessage;
  }, [onNewMessage]);

  useEffect(() => {
    deletedRef.current = onMessageDeleted;
  }, [onMessageDeleted]);

  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<IncomingRealtimeMessage>;
      if (custom.detail) {
        callbackRef.current(custom.detail);
      }
    };
    const deleteHandler = (event: Event) => {
      const custom = event as CustomEvent<IncomingRealtimeMessageDeleted>;
      if (custom.detail && deletedRef.current) {
        deletedRef.current(custom.detail);
      }
    };
    window.addEventListener('educareus:message', handler);
    window.addEventListener('educareus:message-deleted', deleteHandler);
    return () => {
      window.removeEventListener('educareus:message', handler);
      window.removeEventListener('educareus:message-deleted', deleteHandler);
    };
  }, []);
}
