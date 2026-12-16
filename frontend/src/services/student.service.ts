import { apiData, getAccessToken } from '@/lib/api-client';
import { getApiBaseUrl, getApiOrigin } from '@/lib/env';
import { uploadMessageAttachment } from '@/lib/message-attachments';
import type { CallSessionRecord } from '@/services/calls.service';
import type { CommunicationQuota } from '@/services/subscriptions.service';
import type {
  AcademicRecordStatus,
  GradingScaleType,
  ProfileCompletionReport,
  StudentExamQualificationStatus,
} from '@/types/api';

export interface StudentEducationRecord {
  id: string;
  educationLevelId: string;
  educationLevel?: { id: string; code: string; name: string } | null;
  customInstitutionName?: string | null;
  customBoardName?: string | null;
  customUniversityName?: string | null;
  tradeOrCourseName?: string | null;
  startYear?: number | null;
  completionYear?: number | null;
  completionStatus: AcademicRecordStatus;
  gradingScale: GradingScaleType;
  percentage?: number | string | null;
  cgpa?: number | string | null;
  grade?: string | null;
  isHighestQualification: boolean;
}

export interface StudentExaminationRecord {
  id: string;
  examinationId?: string | null;
  customExaminationName?: string | null;
  academicYear?: number | null;
  score?: number | string | null;
  maxScore?: number | string | null;
  percentile?: number | string | null;
  rank?: number | null;
  qualificationStatus: StudentExamQualificationStatus;
  attemptNumber?: number | null;
  examDate?: string | null;
}

export interface StudentPreferences {
  desiredEducationLevelId?: string | null;
  minAnnualBudget?: number | string | null;
  maxAnnualBudget?: number | string | null;
  scholarshipInterest: boolean;
  hostelRequired: boolean;
  notes?: string | null;
  preferredStreamIds?: string[];
  preferredStateIds?: string[];
  preferredStudyModeIds?: string[];
}

export interface AssignedCounselor {
  counselorUserId: string;
  fullName: string;
  profileImageUrl: string | null;
  email: string | null;
  mobileNumber: string | null;
  isOnline?: boolean;
  assignedAt: string;
}

export interface ChatMessageReply {
  id: string;
  senderUserId: string;
  body: string;
  attachmentName: string | null;
  isDeletedForEveryone: boolean;
}

export interface ChatMessageAttachment {
  name: string;
  mimeType: string;
  sizeBytes: number;
}

export interface ChatMessageItem {
  id: string;
  senderUserId: string;
  isMine: boolean;
  body: string;
  createdAt: string;
  isDeletedForEveryone?: boolean;
  replyTo?: ChatMessageReply | null;
  attachment?: ChatMessageAttachment | null;
}

export const studentService = {
  getMyProfile() {
    return apiData<Record<string, unknown>>('/students/me');
  },

  updateMyProfile(payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>('/students/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  getProfileCompletion() {
    return apiData<ProfileCompletionReport>('/students/me/profile-completion');
  },

  listEducation() {
    return apiData<StudentEducationRecord[]>('/students/me/education');
  },

  addEducation(payload: Record<string, unknown>) {
    return apiData<StudentEducationRecord>('/students/me/education', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateEducation(id: string, payload: Record<string, unknown>) {
    return apiData<StudentEducationRecord>(`/students/me/education/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteEducation(id: string) {
    return apiData<{ deleted: boolean; id: string }>(
      `/students/me/education/${id}`,
      { method: 'DELETE' },
    );
  },

  getPreferences() {
    return apiData<StudentPreferences>('/students/me/preferences');
  },

  upsertPreferences(payload: Record<string, unknown>) {
    return apiData<StudentPreferences>('/students/me/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  listExaminations() {
    return apiData<StudentExaminationRecord[]>('/students/me/examinations');
  },

  addExamination(payload: Record<string, unknown>) {
    return apiData<StudentExaminationRecord>('/students/me/examinations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateExamination(id: string, payload: Record<string, unknown>) {
    return apiData<StudentExaminationRecord>(
      `/students/me/examinations/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
  },

  deleteExamination(id: string) {
    return apiData<{ deleted: boolean; id: string }>(
      `/students/me/examinations/${id}`,
      { method: 'DELETE' },
    );
  },

  getSettings() {
    return apiData<{
      preferences: Record<string, unknown>;
      consents: unknown[];
    }>('/students/me/settings');
  },

  updateSettings(payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>('/students/me/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  getProfileDraft() {
    return apiData<{
      lastStep: number;
      noEntranceExamsYet: boolean;
      noPreviousAcademicRecords: boolean;
      lastSavedAt: string | null;
      data: Record<string, unknown>;
    } | null>('/students/me/profile-draft');
  },

  saveProfileDraft(payload: {
    lastStep?: number;
    noEntranceExamsYet?: boolean;
    noPreviousAcademicRecords?: boolean;
    data?: Record<string, unknown>;
  }) {
    return apiData<{
      lastStep: number;
      noEntranceExamsYet: boolean;
      noPreviousAcademicRecords: boolean;
      lastSavedAt: string | null;
      data: Record<string, unknown>;
    }>('/students/me/profile-draft', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  completeProfile() {
    return apiData<ProfileCompletionReport>('/students/me/complete-profile', {
      method: 'POST',
    });
  },

  listCountries() {
    return apiData<Array<{ id: string; iso2: string; name: string }>>(
      '/students/me/master-data/countries',
    );
  },

  listStates(countryId?: string) {
    const q = countryId ? `?countryId=${encodeURIComponent(countryId)}` : '';
    return apiData<
      Array<{ id: string; code: string; name: string; countryId: string }>
    >(`/students/me/master-data/states${q}`);
  },

  listDistricts(stateId?: string) {
    const q = stateId ? `?stateId=${encodeURIComponent(stateId)}` : '';
    return apiData<Array<{ id: string; name: string; stateId: string }>>(
      `/students/me/master-data/districts${q}`,
    );
  },

  listSubDistricts(districtId?: string) {
    const q = districtId ? `?districtId=${encodeURIComponent(districtId)}` : '';
    return apiData<Array<{ id: string; name: string; districtId: string }>>(
      `/students/me/master-data/sub-districts${q}`,
    );
  },

  listCities(districtId?: string) {
    const q = districtId ? `?districtId=${encodeURIComponent(districtId)}` : '';
    return apiData<Array<{ id: string; name: string; districtId: string }>>(
      `/students/me/master-data/cities${q}`,
    );
  },

  listEducationLevels() {
    return apiData<Array<{ id: string; code: string; name: string }>>(
      '/students/me/master-data/education-levels',
    );
  },

  listQualifications(educationLevelId?: string) {
    const q = educationLevelId
      ? `?educationLevelId=${encodeURIComponent(educationLevelId)}`
      : '';
    return apiData<
      Array<{
        id: string;
        code: string;
        name: string;
        educationLevelId: string;
      }>
    >(`/students/me/master-data/qualifications${q}`);
  },

  listStreams() {
    return apiData<Array<{ id: string; code: string; name: string }>>(
      '/students/me/master-data/streams',
    );
  },

  listExaminationsMaster(categoryId?: string) {
    const q = categoryId ? `?categoryId=${encodeURIComponent(categoryId)}` : '';
    return apiData<
      Array<{
        id: string;
        code: string;
        name: string;
        shortName?: string | null;
        categoryId?: string | null;
      }>
    >(`/students/me/master-data/examinations${q}`);
  },

  listExaminationCategories() {
    return apiData<
      Array<{
        id: string;
        code: string;
        name: string;
        sortOrder: number;
      }>
    >('/students/me/master-data/examination-categories');
  },

  async uploadProfilePhoto(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const token = getAccessToken();
    const res = await fetch(
      `${getApiBaseUrl()}/students/me/profile-photo`,
      {
        method: 'POST',
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
      },
    );
    const contentType = res.headers.get('content-type') ?? '';
    const json = contentType.includes('application/json')
      ? ((await res.json()) as {
          data?: { profileImageUrl: string };
          message?: string;
        })
      : null;

    if (!res.ok) {
      if (res.status === 401) {
        throw new Error('Your session has expired. Please sign in again.');
      }
      if (res.status === 413) {
        throw new Error('Image size must not exceed 5 MB.');
      }
      throw new Error(
        json?.message ?? 'Unable to upload your photograph. Please try again.',
      );
    }
    if (!json?.data?.profileImageUrl) {
      throw new Error('Unable to upload your photograph. Please try again.');
    }
    const rawUrl = json.data.profileImageUrl;
    const apiOrigin = getApiOrigin();
    return {
      profileImageUrl: rawUrl.startsWith('/') ? `${apiOrigin}${rawUrl}` : rawUrl,
    };
  },

  removeProfilePhoto() {
    return apiData<{ removed: boolean }>('/students/me/profile-photo', {
      method: 'DELETE',
    });
  },

  requestMobileChangeOtp(mobileNumber: string) {
    return apiData<{ sent: boolean; expiresInSeconds: number }>(
      '/students/me/contact/mobile/request-otp',
      {
        method: 'POST',
        body: JSON.stringify({ mobileNumber }),
      },
    );
  },

  verifyMobileChangeOtp(mobileNumber: string, otp: string) {
    return apiData<Record<string, unknown>>(
      '/students/me/contact/mobile/verify',
      {
        method: 'POST',
        body: JSON.stringify({ mobileNumber, otp }),
      },
    );
  },

  requestEmailChangeOtp(email: string) {
    return apiData<{ sent: boolean; expiresInSeconds: number }>(
      '/students/me/contact/email/request-otp',
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      },
    );
  },

  verifyEmailChangeOtp(email: string, otp: string) {
    return apiData<Record<string, unknown>>(
      '/students/me/contact/email/verify',
      {
        method: 'POST',
        body: JSON.stringify({ email, otp }),
      },
    );
  },

  getAssignedCounselor() {
    return apiData<AssignedCounselor | null>('/students/me/counselor');
  },

  getMyMessages() {
    return apiData<{
      counselor: AssignedCounselor | null;
      quota: CommunicationQuota | null;
      messages: ChatMessageItem[];
      callSessions: CallSessionRecord[];
    }>('/students/me/messages');
  },

  sendMyMessage(body: string, replyToMessageId?: string) {
    return apiData<ChatMessageItem>('/students/me/messages', {
      method: 'POST',
      body: JSON.stringify({
        body,
        ...(replyToMessageId ? { replyToMessageId } : {}),
      }),
    });
  },

  uploadMyMessageAttachment(
    file: File,
    options?: {
      body?: string;
      replyToMessageId?: string;
      onProgress?: (percent: number) => void;
    },
  ) {
    return uploadMessageAttachment<ChatMessageItem>(
      '/students/me/messages/upload',
      file,
      options,
    );
  },

  deleteMyMessage(messageId: string, scope: 'me' | 'everyone') {
    return apiData<{ id: string; scope: 'me' | 'everyone' }>(
      `/students/me/messages/${messageId}?scope=${scope}`,
      { method: 'DELETE' },
    );
  },

  getMyUnreadMessagesCount() {
    return apiData<{ unreadCount: number }>('/students/me/messages/unread-count');
  },

  markMyMessagesRead() {
    return apiData<{ marked: number }>('/students/me/messages/read', {
      method: 'POST',
    });
  },
};
