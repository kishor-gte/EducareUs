import type { AccountStatus, ProfileCompletionLevel } from '@/types/api';

export interface LookupItem {
  id: string;
  code?: string;
  name: string;
  countryId?: string;
  stateId?: string;
  districtId?: string;
  categoryId?: string | null;
}

export interface StudentLookups {
  countries: Array<{ id: string; iso2: string; name: string }>;
  states: Array<{ id: string; code: string; name: string; countryId: string }>;
  educationLevels: Array<{ id: string; code: string; name: string }>;
  qualifications: Array<{ id: string; code: string; name: string }>;
  streams: Array<{ id: string; code: string; name: string }>;
  disciplines: Array<{ id: string; code: string; name: string }>;
  programmes: Array<{ id: string; code: string; name: string }>;
  branches: Array<{ id: string; code: string; name: string }>;
  specialisations: Array<{ id: string; code: string; name: string }>;
  educationBoards: Array<{ id: string; code: string; name: string }>;
  universities: Array<{ id: string; name: string }>;
  examinations: Array<{
    id: string;
    code: string;
    name: string;
    categoryId: string | null;
  }>;
  examinationCategories: Array<{ id: string; code: string; name: string }>;
  scoreTypes: Array<{ id: string; code: string; name: string }>;
  rankTypes: Array<{ id: string; code: string; name: string }>;
  studyModes: Array<{ id: string; code: string; name: string }>;
  admissionMethods: Array<{ id: string; code: string; name: string }>;
  institutionTypes: Array<{ id: string; code: string; name: string }>;
  ownerships: Array<{ id: string; code: string; name: string }>;
}

export interface StudentLocationLookups {
  districts: Array<{ id: string; name: string; stateId: string }>;
  cities: Array<{ id: string; name: string; districtId: string }>;
}

export interface AdminStudentDetail {
  userId: string;
  email: string | null;
  mobileNumber: string | null;
  role: string;
  accountStatus: AccountStatus;
  mobileVerified: boolean;
  emailVerified: boolean;
  mobileVerifiedAt: string | null;
  emailVerifiedAt: string | null;
  lastLoginAt: string | null;
  passwordChangedAt: string | null;
  suspendedAt: string | null;
  suspensionReason: string | null;
  deactivatedAt: string | null;
  deletionRequestedAt: string | null;
  deletedAt: string | null;
  mfaEnabled: boolean;
  registeredAt: string;
  updatedAt: string;
  profile: {
    fullName: string;
    dateOfBirth: string | null;
    gender: string | null;
    preferredLanguage: string | null;
    profileImageUrl: string | null;
  } | null;
  userPreference: Record<string, unknown> | null;
  studentProfile: {
    id: string;
    country: { id: string; iso2: string; name: string } | null;
    state: { id: string; code: string; name: string } | null;
    district: { id: string; name: string } | null;
    city: { id: string; name: string } | null;
    subDistrict: { id: string; name: string } | null;
    town: { id: string; name: string } | null;
    village: { id: string; name: string } | null;
    postalArea: { id: string; pincode: string; postOffice: string | null } | null;
    domicileState: { id: string; code: string; name: string } | null;
    postalCode: string | null;
    currentEducationLevel: { id: string; code: string; name: string } | null;
    highestQualification: { id: string; code: string; name: string } | null;
    currentStream: { id: string; code: string; name: string } | null;
    completionStatus: ProfileCompletionLevel;
    completionPercentage: number;
    completedSections: string[];
    pendingSections: string[];
    lastProfileUpdatedAt: string | null;
    createdAt: string;
    updatedAt: string;
  } | null;
  summaryCounts: {
    educationRecords: number;
    examinationRecords: number;
    activeSessions: number;
    totalSessions: number;
    consentsCount: number;
    hasPreferences: boolean;
  };
  consents: Array<{
    consentType: string;
    version: string;
    title: string;
    isGranted: boolean;
    acceptedAt: string | null;
    withdrawnAt: string | null;
  }>;
  sessions: Array<{
    id: string;
    status: string;
    deviceName: string | null;
    userAgent: string | null;
    expiresAt: string;
    lastActivityAt: string;
    revokedAt: string | null;
    revocationReason: string | null;
    createdAt: string;
  }>;
  securityEvents: Array<{
    id: string;
    eventType: string;
    severity: string;
    description: string;
    createdAt: string;
  }>;
  auditLogs: Array<{
    id: string;
    actorId: string | null;
    actorRole: string | null;
    action: string;
    targetEntity: string;
    targetRecordId: string | null;
    outcome: string;
    statusBefore: string | null;
    statusAfter: string | null;
    createdAt: string;
  }>;
  deletionRequests: Array<{
    id: string;
    status: string;
    reason: string | null;
    requestedAt: string;
    reviewedAt: string | null;
    reviewNotes: string | null;
  }>;
}

export interface StudentEducationRecord {
  id: string;
  educationLevelId: string;
  educationLevel?: { id: string; code: string; name: string } | null;
  institution?: { id: string; name: string } | null;
  customInstitutionName: string | null;
  educationBoardId: string | null;
  educationBoard?: { id: string; code: string; name: string } | null;
  customBoardName: string | null;
  universityId: string | null;
  university?: { id: string; code: string; name: string } | null;
  customUniversityName: string | null;
  streamId: string | null;
  stream?: { id: string; code: string; name: string } | null;
  disciplineId: string | null;
  discipline?: { id: string; code: string; name: string } | null;
  qualificationId: string | null;
  qualification?: { id: string; code: string; name: string } | null;
  programmeId: string | null;
  programme?: { id: string; code: string; name: string } | null;
  branchId: string | null;
  branch?: { id: string; code: string; name: string } | null;
  specialisationId: string | null;
  specialisation?: { id: string; code: string; name: string } | null;
  tradeOrCourseName: string | null;
  startYear: number | null;
  completionYear: number | null;
  completionStatus: string;
  gradingScale: string;
  percentage: string | number | null;
  cgpa: string | number | null;
  grade: string | null;
  isHighestQualification: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudentExaminationRecord {
  id: string;
  examinationId: string | null;
  examination?: { id: string; code: string; name: string } | null;
  customExaminationName: string | null;
  examinationCategoryId: string | null;
  examinationCategory?: { id: string; code: string; name: string } | null;
  academicYear: number | null;
  score: string | number | null;
  maxScore: string | number | null;
  scoreTypeId: string | null;
  scoreType?: { id: string; code: string; name: string } | null;
  percentile: string | number | null;
  rank: number | null;
  rankTypeId: string | null;
  rankType?: { id: string; code: string; name: string } | null;
  qualificationStatus: string;
  attemptNumber: number | null;
  examDate: string | null;
  verificationStatus: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentPreferencesData {
  id?: string;
  desiredEducationLevelId?: string | null;
  desiredEducationLevel?: { id: string; code: string; name: string } | null;
  minAnnualBudget?: string | number | null;
  maxAnnualBudget?: string | number | null;
  scholarshipInterest?: boolean;
  hostelRequired?: boolean;
  notes?: string | null;
  preferredStreams?: Array<{ id: string; code: string; name: string }>;
  preferredDisciplines?: Array<{ id: string; code: string; name: string }>;
  preferredProgrammes?: Array<{ id: string; code: string; name: string }>;
  preferredQualifications?: Array<{ id: string; code: string; name: string }>;
  preferredBranches?: Array<{ id: string; code: string; name: string }>;
  preferredSpecialisations?: Array<{ id: string; code: string; name: string }>;
  preferredStates?: Array<{ id: string; code: string; name: string }>;
  preferredDistricts?: Array<{ id: string; name: string }>;
  preferredCities?: Array<{ id: string; name: string }>;
  preferredInstitutionTypes?: Array<{ id: string; code: string; name: string }>;
  preferredOwnerships?: Array<{ id: string; code: string; name: string }>;
  preferredStudyModes?: Array<{ id: string; code: string; name: string }>;
  preferredAdmissionMethods?: Array<{ id: string; code: string; name: string }>;
}
