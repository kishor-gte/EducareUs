'use client';

import { useEffect, useRef } from 'react';

export interface IncomingRealtimeMessage {
  id: string;
  senderUserId: string;
  body: string;
  createdAt: string;
  studentUserId?: string;
}

export function useMessageSocket(
  onNewMessage: (msg: IncomingRealtimeMessage) => void,
) {
  const callbackRef = useRef(onNewMessage);

  useEffect(() => {
    callbackRef.current = onNewMessage;
  }, [onNewMessage]);

  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<IncomingRealtimeMessage>;
      if (custom.detail) {
        callbackRef.current(custom.detail);
      }
    };
    window.addEventListener('educareus:message', handler);
    return () => {
      window.removeEventListener('educareus:message', handler);
    };
  }, []);
}
