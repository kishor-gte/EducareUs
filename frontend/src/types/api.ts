export type UserRole = 'STUDENT' | 'ADMIN' | 'COUNSELOR';

export type AccountStatus =
  | 'PENDING_VERIFICATION'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'DEACTIVATED'
  | 'DELETION_PENDING';

export type OtpPurpose =
  'registration' | 'login' | 'mobile_verification' | 'recovery';

export type ProfileCompletionLevel =
  'INCOMPLETE' | 'BASIC' | 'INTERMEDIATE' | 'COMPLETE';

export type AcademicRecordStatus = 'IN_PROGRESS' | 'COMPLETED' | 'DISCONTINUED';

export type GradingScaleType =
  'PERCENTAGE' | 'CGPA_10' | 'CGPA_4' | 'LETTER_GRADE' | 'PASS_FAIL';

export type StudentExamQualificationStatus =
  'APPEARED' | 'QUALIFIED' | 'NOT_QUALIFIED' | 'RESULT_AWAITED' | 'ABSENT';

export type ConsentType =
  | 'TERMS_OF_SERVICE'
  | 'PRIVACY_POLICY'
  | 'MARKETING_COMMUNICATION'
  | 'DATA_PROCESSING';

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiPaginatedResponse<T> {
  success: true;
  data: T[];
  meta: PaginationMeta;
}

export interface ApiErrorDetail {
  field?: string;
  messages?: string[];
}

export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  code: string;
  message: string;
  errors?: ApiErrorDetail[];
  correlationId?: string;
}

export interface AuthUserSummary {
  id: string;
  email: string | null;
  mobileNumber: string | null;
  role: UserRole;
  accountStatus: AccountStatus;
  mobileVerified: boolean;
  emailVerified: boolean;
  mobileVerifiedAt: string | null;
  emailVerifiedAt: string | null;
  mfaEnabled: boolean;
  lastLoginAt: string | null;
  passwordChangedAt: string | null;
  createdAt: string;
  profile: {
    fullName: string;
    profileImageUrl: string | null;
    preferredLanguage: string | null;
  } | null;
  studentSummary: {
    id: string;
    completionStatus: ProfileCompletionLevel;
    completionPercentage: number;
    completedSections: string[];
    pendingSections: string[];
  } | null;
  adminSummary: {
    id: string;
    displayName: string;
    designation: string | null;
    department: string | null;
  } | null;
  permissions?: string[];
  mfaVerifiedInSession?: boolean;
}

export interface AuthSessionResponse {
  accessToken: string;
  refreshToken?: string;
  expiresInSeconds: number;
  sessionId: string;
  user: AuthUserSummary;
}

export interface UserSessionItem {
  id: string;
  status: 'ACTIVE' | 'REVOKED' | 'EXPIRED' | 'COMPROMISED';
  deviceName: string | null;
  userAgent: string | null;
  createdAt: string;
  lastActivityAt: string;
  expiresAt: string;
  revokedAt: string | null;
  revocationReason: string | null;
  isCurrent: boolean;
}

export interface ConsentPolicyItem {
  id: string;
  consentType: ConsentType;
  version: string;
  title: string;
  summary: string;
  documentUrl: string | null;
  isMandatory: boolean;
  effectiveFrom: string;
}

export interface ProfileCompletionReport {
  completionStatus: ProfileCompletionLevel;
  completionPercentage: number;
  completedSections: string[];
  pendingSections: string[];
  recommendedNextAction: string;
}
