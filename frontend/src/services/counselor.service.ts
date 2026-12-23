import { apiData, apiPaginated } from '@/lib/api-client';
import { uploadMessageAttachment } from '@/lib/message-attachments';
import type { CallSessionRecord } from '@/services/calls.service';
import type {
  ChatMessageAttachment,
  ChatMessageReply,
} from '@/services/student.service';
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
    shortlistItems?: Array<{
      id: string;
      entityType: string;
      priority: string | null;
      notes: string | null;
      savedAt: string;
      label: string;
    }>;
    preferences?: {
      desiredEducationLevel: string | null;
      minAnnualBudget: number | null;
      maxAnnualBudget: number | null;
      hostelRequired: boolean;
      notes: string | null;
      preferredStates: string[];
      preferredStreams: string[];
      preferredProgrammes: string[];
      preferredInstitutions: string[];
    } | null;
    comparisonSets?: Array<{
      id: string;
      name: string;
      mode: string;
      entityIds: string[];
      context?: Record<string, unknown>;
      updatedAt: string;
      items: Array<{ id: string; label: string }>;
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
  unreadCount: number;
}

export interface CounselorChatMessage {
  id: string;
  senderUserId: string;
  isMine: boolean;
  body: string;
  createdAt: string;
  isDeletedForEveryone?: boolean;
  replyTo?: ChatMessageReply | null;
  attachment?: ChatMessageAttachment | null;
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

  sendStudentMessage(
    studentUserId: string,
    body: string,
    replyToMessageId?: string,
  ) {
    return apiData<CounselorChatMessage>(
      `/counselor/messages/${studentUserId}`,
      {
        method: 'POST',
        body: JSON.stringify({
          body,
          ...(replyToMessageId ? { replyToMessageId } : {}),
        }),
      },
    );
  },

  uploadStudentMessageAttachment(
    studentUserId: string,
    file: File,
    options?: {
      body?: string;
      replyToMessageId?: string;
      onProgress?: (percent: number) => void;
    },
  ) {
    return uploadMessageAttachment<CounselorChatMessage>(
      `/counselor/messages/${studentUserId}/upload`,
      file,
      options,
    );
  },

  deleteStudentMessage(
    studentUserId: string,
    messageId: string,
    scope: 'me' | 'everyone',
  ) {
    return apiData<{ id: string; scope: 'me' | 'everyone' }>(
      `/counselor/messages/${studentUserId}/${messageId}?scope=${scope}`,
      { method: 'DELETE' },
    );
  },

  getUnreadMessagesCount() {
    return apiData<{ unreadCount: number }>('/counselor/messages/unread-count');
  },

  markStudentMessagesRead(studentUserId: string) {
    return apiData<{ marked: number }>(
      `/counselor/messages/${studentUserId}/read`,
      { method: 'POST' },
    );
  },

  listCatalogInstitutions(params: { search?: string; page?: number; limit?: number }) {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return apiPaginated<CounselorCatalogInstitution>(
      `/counselor/catalog/institutions?${qs.toString()}`,
    );
  },

  getCatalogInstitutionDetail(id: string) {
    return apiData<CounselorCatalogInstitutionDetail>(
      `/counselor/catalog/institutions/${id}`,
    );
  },

  listCatalogUniversities(params: { search?: string; page?: number; limit?: number }) {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return apiPaginated<CounselorCatalogUniversity>(
      `/counselor/catalog/universities?${qs.toString()}`,
    );
  },

  listCatalogProgrammes(params: { search?: string; page?: number; limit?: number }) {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return apiPaginated<CounselorCatalogProgramme>(
      `/counselor/catalog/programmes?${qs.toString()}`,
    );
  },

  listCatalogExaminations(params: { search?: string; page?: number; limit?: number }) {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return apiPaginated<CounselorCatalogExamination>(
      `/counselor/catalog/examinations?${qs.toString()}`,
    );
  },

  listCatalogCutoffs(params: { search?: string; page?: number; limit?: number }) {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return apiPaginated<CounselorCatalogCutoff>(
      `/counselor/catalog/cutoffs?${qs.toString()}`,
    );
  },
};

export interface CounselorCatalogInstitution {
  id: string;
  canonicalName: string;
  shortName: string | null;
  slug: string | null;
  establishedYear: number | null;
  publicationStatus: string;
  verificationStatus: string;
  description: string | null;
  institutionType: { name: string };
  ownership: { name: string };
  state: { name: string } | null;
  district: { name: string } | null;
  websites: Array<{ url: string }>;
  contacts: Array<{
    contactType: string;
    email: string | null;
    phone: string | null;
    contactPerson: string | null;
  }>;
  placementStats: Array<{
    eligibleStudents: number | null;
    placedStudents: number | null;
    medianCtc: string | number | null;
    highestCtc: string | number | null;
    academicSession: { name: string } | null;
  }>;
  _count: { programmeOfferings: number };
}

export interface CounselorCatalogInstitutionDetail {
  id: string;
  canonicalName: string;
  shortName: string | null;
  slug: string | null;
  establishedYear: number | null;
  description: string | null;
  publicationStatus: string;
  verificationStatus: string;
  institutionType: { name: string };
  ownership: { name: string };
  state: { name: string } | null;
  district: { name: string } | null;
  addresses: Array<{
    addressLine1: string | null;
    addressLine2: string | null;
    landmark: string | null;
    pincode: string | null;
  }>;
  websites: Array<{ url: string; isPrimary: boolean }>;
  contacts: Array<{
    contactType: string;
    email: string | null;
    phone: string | null;
    contactPerson: string | null;
  }>;
  approvals: Array<{
    approvalType: string;
    authority: { code: string; name: string };
  }>;
  accreditations: Array<{
    accreditingBody: string;
    gradeOrStatus: string;
    validTo: string | null;
  }>;
  rankings: Array<{
    rankingAgency: string;
    rankingCategory: string;
    academicYear: number;
    rankPosition: number | null;
    rankBand: string | null;
  }>;
  facilities: Array<{ facilityName: string }>;
  placementStats: Array<{
    eligibleStudents: number | null;
    placedStudents: number | null;
    medianCtc: string | number | null;
    highestCtc: string | number | null;
    sourceUrl: string | null;
    academicSession: { name: string } | null;
  }>;
  programmeOfferings: Array<{
    id: string;
    totalIntake: number | null;
    programme: {
      name: string;
      shortName: string | null;
      educationLevel: { name: string };
      qualification: { name: string };
    };
    studyMode: { name: string };
    feeStructures: Array<{
      totalAnnualAmount: string | number;
      totalProgrammeAmount: string | number | null;
      academicSession: { name: string };
      quota: { name: string } | null;
      reservationCategory: { code: string; name: string } | null;
    }>;
    seatMatrices: Array<{
      totalApprovedSeats: number;
      academicSession: { name: string };
    }>;
    historicalCutoffs: Array<{
      cutoffType: string;
      openingRank: number | null;
      closingRank: number | null;
      openingScore: string | number | null;
      closingScore: string | number | null;
      cutoffPercentage: string | number | null;
      sourceUrl: string | null;
      academicSession: { name: string };
      examination: { shortName: string | null; name: string } | null;
      quota: { name: string };
      reservationCategory: { code: string; name: string };
      counsellingRound: { roundNumber: number; roundName: string } | null;
    }>;
  }>;
}

export interface CounselorCatalogUniversity {
  id: string;
  name: string;
  shortName: string | null;
  slug: string;
  universityCategory: string;
  aisheCode: string | null;
  ugcId: string | null;
  establishedYear: number | null;
  websiteUrl: string | null;
  publicationStatus: string;
  verificationStatus: string;
  state: { name: string } | null;
  district: { name: string } | null;
  _count: { ownedInstitutions: number; affiliations: number };
}

export interface CounselorCatalogProgramme {
  id: string;
  code: string;
  name: string;
  shortName: string | null;
  description: string | null;
  publicationStatus: string;
  verificationStatus: string;
  educationLevel: { name: string };
  qualification: { name: string };
  stream: { name: string } | null;
  defaultDuration: { displayLabel: string } | null;
  defaultStudyMode: { name: string } | null;
  examMappings: Array<{
    examination: { name: string; shortName: string | null };
  }>;
  _count: { offerings: number };
}

export interface CounselorCatalogExamination {
  id: string;
  code: string;
  name: string;
  shortName: string | null;
  examPurpose: string;
  scopeLevel: string;
  officialUrl: string | null;
  description: string | null;
  publicationStatus: string;
  verificationStatus: string;
  category: { name: string };
  authority: { name: string; shortName: string | null };
  state: { name: string } | null;
}

export interface CounselorCatalogCutoff {
  id: string;
  cutoffType: string;
  openingRank: number | null;
  closingRank: number | null;
  openingScore: string | number | null;
  closingScore: string | number | null;
  cutoffPercentage: string | number | null;
  sourceUrl: string | null;
  academicSession: { name: string };
  examination: { name: string; shortName: string | null } | null;
  quota: { name: string };
  reservationCategory: { code: string; name: string };
  counsellingRound: { roundNumber: number; roundName: string } | null;
  offering: {
    institution: {
      id: string;
      canonicalName: string;
      shortName: string | null;
      publicationStatus: string;
      verificationStatus: string;
    };
    programme: { name: string; shortName: string | null };
  };
}
