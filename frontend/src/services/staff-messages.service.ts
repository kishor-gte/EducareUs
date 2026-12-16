import { apiData } from '@/lib/api-client';
import { uploadMessageAttachment } from '@/lib/message-attachments';
import type { ChatMessageItem } from '@/services/student.service';

export interface StaffMessageThread {
  peerUserId: string;
  fullName: string;
  email: string | null;
  mobileNumber: string | null;
  isOnline: boolean;
  createdAt: string;
  lastMessage: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
}

export interface StaffMessagesResponse {
  peer: {
    userId: string;
    fullName: string;
    email: string | null;
    mobileNumber: string | null;
    isOnline: boolean;
  };
  messages: ChatMessageItem[];
}

export function createStaffMessagesClient(basePath: string) {
  return {
    basePath,
    listThreads() {
      return apiData<StaffMessageThread[]>(basePath);
    },
    getUnreadCount() {
      return apiData<{ unreadCount: number }>(`${basePath}/unread-count`);
    },
    getMessages(peerUserId: string) {
      return apiData<StaffMessagesResponse>(`${basePath}/${peerUserId}`);
    },
    sendMessage(peerUserId: string, body: string, replyToMessageId?: string) {
      return apiData<ChatMessageItem>(`${basePath}/${peerUserId}`, {
        method: 'POST',
        body: JSON.stringify({
          body,
          ...(replyToMessageId ? { replyToMessageId } : {}),
        }),
      });
    },
    uploadAttachment(
      peerUserId: string,
      file: File,
      options?: {
        body?: string;
        replyToMessageId?: string;
        onProgress?: (percent: number) => void;
      },
    ) {
      return uploadMessageAttachment<ChatMessageItem>(
        `${basePath}/${peerUserId}/upload`,
        file,
        options,
      );
    },
    markRead(peerUserId: string) {
      return apiData<{ marked: number }>(`${basePath}/${peerUserId}/read`, {
        method: 'POST',
      });
    },
    deleteMessage(
      peerUserId: string,
      messageId: string,
      scope: 'me' | 'everyone',
    ) {
      return apiData<{ id: string; scope: 'me' | 'everyone' }>(
        `${basePath}/${peerUserId}/${messageId}?scope=${scope}`,
        { method: 'DELETE' },
      );
    },
  };
}

export const counselorAdminMessagesService = createStaffMessagesClient(
  '/counselor/admin-messages',
);

export const adminCounselorMessagesService = createStaffMessagesClient(
  '/admin/counselor-messages',
);
