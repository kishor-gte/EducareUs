'use client';

import React from 'react';
import { StaffMessagesWorkspace } from '@/components/messages/staff-messages-workspace';

export default function AdminCounselorMessagesPage() {
  return (
    <StaffMessagesWorkspace
      title="Counselor Messages"
      subtitle="Communicate directly with counselors, reply, manage messages, and share any file."
      peerLabel="Counselors"
      emptyTitle="No active counselors yet"
      emptyDescription="Create or activate a counselor account to start messaging."
      mode="admin-to-counselor"
      basePath="/admin/counselor-messages"
      unreadQueryKey="admin-unread-messages-count"
    />
  );
}
