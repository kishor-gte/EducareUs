import { apiData, apiPaginated } from '@/lib/api-client';
import type { CallSessionRecord } from '@/services/calls.service';
import type { CommunicationQuota } from '@/services/subscriptions.service';

export interface CounselorUserListItem {
  userId: string;
  fullName: string | null;
  email: string | null;
  mobileNumber: string | null;
  role: { code: string; name: string };
  accountStatus: string;
  mobileVerified: boolean;
  emailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  state: { id: string; code: string; name: string } | null;
  currentEducationLevel: { id: string; code: string; name: string } | null;
  profileCompletionStatus: string | null;
  profileCompletionPercentage: number | null;
}

export interface CounselorUserDetail {
  userId: string;
  email: string | null;
  mobileNumber: string | null;
  role: { code: string; name: string };
  accountStatus: string;
  mobileVerified: boolean;
  emailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  profile: {
    fullName: string | null;
    gender: string | null;
    dateOfBirth: string | null;
    preferredLanguage: string | null;
    cityName: string | null;
    state: { id: string; code: string; name: string } | null;
    district: { id: string; name: string } | null;
  } | null;
  studentProfile: {
    profileCompletionStatus: string;
    profileCompletionPercentage: number;
    currentEducationLevel: { id: string; code: string; name: string } | null;
    educationHistories: Array<{
      id: string;
      institutionName: string | null;
      boardOrUniversityName: string | null;
      academicStatus: string | null;
      passingYear: number | null;
      percentage: string | number | null;
      cgpa: string | number | null;
      educationLevel: { name: string } | null;
    }>;
    examinationRecords: Array<{
      id: string;
      examName: string | null;
      examYear: number | null;
      qualificationStatus: string | null;
      scoreValue: string | number | null;
      rankValue: number | null;
      percentile: string | number | null;
    }>;
  } | null;
}

export interface CounselorMessageThread {
  studentUserId: string;
  fullName: string;
  profileImageUrl: string | null;
  email: string | null;
  mobileNumber: string | null;
  isOnline: boolean;
  assignedAt: string;
  lastMessage: string | null;
  lastMessageAt: string | null;
}

export interface CounselorChatMessage {
  id: string;
  senderUserId: string;
  isMine: boolean;
  body: string;
  createdAt: string;
}

export const counselorService = {
  listUsers(params: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') {
        qs.set(k, String(v));
      }
    }
    const query = qs.toString();
    return apiPaginated<CounselorUserListItem>(
      `/counselor/users${query ? `?${query}` : ''}`,
    );
  },

  getUserDetail(id: string) {
    return apiData<CounselorUserDetail>(`/counselor/users/${id}`);
  },

  listMessageThreads() {
    return apiData<CounselorMessageThread[]>('/counselor/messages');
  },

  getStudentMessages(studentUserId: string) {
    return apiData<{
      quota: CommunicationQuota | null;
      student: {
        studentUserId: string;
        fullName: string;
        profileImageUrl: string | null;
        email: string | null;
        mobileNumber: string | null;
        isOnline: boolean;
      };
      messages: CounselorChatMessage[];
      callSessions: CallSessionRecord[];
    }>(`/counselor/messages/${studentUserId}`);
  },

  sendStudentMessage(studentUserId: string, body: string) {
    return apiData<CounselorChatMessage>(
      `/counselor/messages/${studentUserId}`,
      {
        method: 'POST',
        body: JSON.stringify({ body }),
      },
    );
  },
};
