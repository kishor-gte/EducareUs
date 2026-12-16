'use client';

import React from 'react';
import { StaffMessagesWorkspace } from '@/components/messages/staff-messages-workspace';

export default function CounselorAdminMessagesPage() {
  return (
    <StaffMessagesWorkspace
      title="Admin Messages"
      subtitle="Communicate directly with platform administrators, reply, manage messages, and share any file."
      peerLabel="Administrators"
      emptyTitle="No administrators available"
      emptyDescription="Active administrator accounts will appear here when available."
      mode="counselor-to-admin"
      basePath="/counselor/admin-messages"
      unreadQueryKey="counselor-admin-unread-messages-count"
    />
  );
}
