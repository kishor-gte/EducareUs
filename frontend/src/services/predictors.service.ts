import { apiData, apiPaginated } from '@/lib/api-client';

export type SupportedProgrammeCode =
  | 'MBBS'
  | 'MD_MEDICAL'
  | 'BDS'
  | 'MDS'
  | 'BHMS'
  | 'MD_HOMOEOPATHY'
  | 'BAMS'
  | 'MD_AYURVEDA'
  | 'MS_AYURVEDA'
  | 'BBA'
  | 'BBM'
  | 'MBA'
  | 'BE_BTECH'
  | 'MTECH'
  | 'BCA'
  | 'MCA';

export type AdmissionChance =
  | 'HIGH'
  | 'MODERATE'
  | 'LOW'
  | 'INSUFFICIENT_DATA'
  | 'NOT_ELIGIBLE';

export type DataConfidenceLevel = 'HIGH' | 'MEDIUM' | 'LOW' | 'INSUFFICIENT';

export type PredictorJobStatus =
  | 'QUEUED'
  | 'CHECKING_ELIGIBILITY'
  | 'RESEARCHING_SOURCES'
  | 'ANALYSING_CUTOFFS'
  | 'PREPARING_RESULTS'
  | 'COMPLETED'
  | 'FAILED';

export interface SupportedProgrammeSpec {
  code: SupportedProgrammeCode;
  name: string;
  shortName: string;
  category:
    | 'MEDICAL'
    | 'DENTAL'
    | 'HOMOEOPATHY'
    | 'AYURVEDA'
    | 'MANAGEMENT'
    | 'ENGINEERING'
    | 'COMPUTER_APPLICATIONS';
  educationLevel: 'UG' | 'PG';
  supportedExaminations: string[];
  defaultExamination: string;
  requiresClass12: boolean;
  requiresGraduation: boolean;
  requiresMathEligibility: boolean;
  supportsSpecialization: boolean;
  supportsWorkExperience: boolean;
  supportsGatePaper: boolean;
  supportsClass12Stream: boolean;
  supportsSubjectMarks: boolean;
  supportsHomeStateEligibility: boolean;
  programmeId: string | null;
}

export interface ExaminationRuleSpec {
  code: string;
  name: string;
  shortName: string;
  maxScore: number | null;
  minScore: number;
  allowsNegativeMarks: boolean;
  supportsRank: boolean;
  supportsScore: boolean;
  supportsPercentile: boolean;
  supportsStateRank: boolean;
  supportsCategoryRank: boolean;
  counsellingAuthorities: string[];
}

export interface CounsellingAuthoritySpec {
  code: string;
  name: string;
  scope: 'NATIONAL' | 'STATE' | 'UNIVERSITY';
  stateCode?: string;
  quotas: { code: string; name: string }[];
  categories: { code: string; name: string }[];
  rounds: string[];
}

export interface DynamicPredictorField {
  id: string;
  fieldKey: string;
  label: string;
  fieldType: 'TEXT' | 'NUMBER' | 'SELECT' | 'BOOLEAN';
  section: 'ACADEMIC_EXAM' | 'PREFERENCES';
  programmeCodes: SupportedProgrammeCode[];
  examinationCodes: string[];
  placeholder?: string | null;
  helpText?: string | null;
  options?: Array<{ value: string; label: string }> | null;
  minValue?: number | null;
  maxValue?: number | null;
  isRequired: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface DynamicPredictorFilters {
  programme: SupportedProgrammeSpec;
  examinations: ExaminationRuleSpec[];
  selectedExamination: ExaminationRuleSpec;
  counsellingAuthorities: CounsellingAuthoritySpec[];
  selectedAuthority: CounsellingAuthoritySpec;
  quotas: { code: string; name: string }[];
  categories: { code: string; name: string }[];
  rounds: string[];
  states: { id: string; code: string; name: string }[];
  institutionTypes: { id: string; code: string; name: string }[];
  ownerships: { id: string; code: string; name: string }[];
  verifiedSpecializations: string[];
  dynamicFields: DynamicPredictorField[];
}

export interface StudentProfilePrefill {
  hasProfile: boolean;
  domicileStateCode: string | null;
  domicileStateName: string | null;
  academicDetails: {
    class12Percentage?: number;
    class12Board?: string;
    class12Stream?: string;
    graduationPercentage?: number;
    graduationCgpa?: number;
    graduationQualification?: string;
  };
  examinationRecords: Array<{
    examinationCode: string | null;
    examinationName: string;
    academicYear: number | null;
    score: number | null;
    maxScore: number | null;
    percentile: number | null;
    rank: number | null;
  }>;
  preferences: {
    maxAnnualTuitionFee?: number;
    preferredStates?: string[];
    preferredProgrammes?: SupportedProgrammeCode[];
    ownershipTypes?: string[];
    institutionTypes?: string[];
  };
}

export interface CreatePredictionPayload {
  programmeCode: SupportedProgrammeCode;
  admissionYear: number;
  examinationCode: string;
  examinationYear: number;
  score?: number;
  maxScore?: number;
  allIndiaRank?: number;
  stateRank?: number;
  categoryRank?: number;
  percentile?: number;
  category: string;
  subcategory?: string;
  pwdReservation?: boolean;
  counsellingAuthority?: string;
  quota?: string;
  counsellingRound?: string;
  academicDetails?: {
    class12Percentage?: number;
    class12Board?: string;
    class12Stream?: string;
    subjectsStudied?: string[];
    pcmPercentage?: number;
    pcbPercentage?: number;
    graduationQualification?: string;
    graduationSpecialization?: string;
    graduationPercentage?: number;
    graduationCgpa?: number;
    hasMathematicsEligibility?: boolean;
    workExperienceMonths?: number;
    gatePaper?: string;
  };
  preferences?: {
    domicileStateCode?: string;
    domicileStateName?: string;
    locationScope?: 'ALL_INDIA' | 'STATES' | 'DISTRICTS' | 'NO_PREFERENCE';
    preferredStates?: string[];
    preferredDistrictsOrCities?: string[];
    institutionTypes?: string[];
    ownershipTypes?: string[];
    maxAnnualTuitionFee?: number;
    preferredSpecialization?: string;
    willingToRelocate?: boolean;
    stateEligibilityType?: 'HOME_STATE' | 'OTHER_STATE' | 'ALL_INDIA';
  };
  customFields?: Record<string, string | number | boolean>;
}

export interface HistoricalCutoffPoint {
  year: number;
  round: string | null;
  openingRank: number | null;
  closingRank: number | null;
  openingScore: number | null;
  closingScore: number | null;
  percentile: number | null;
  sourceUrl: string | null;
  isOfficial: boolean;
  isPredicted: boolean;
}

export interface ForecastRange {
  targetYear: number;
  metricType: 'RANK' | 'SCORE' | 'PERCENTILE';
  optimisticValue: number;
  expectedValue: number;
  conservativeValue: number;
  methodologyNote: string;
}

export interface PredictorResultItem {
  id: string;
  requestId: string;
  institutionId: string | null;
  institutionSlug: string | null;
  institutionName: string;
  city: string | null;
  state: string | null;
  institutionType: string | null;
  ownershipType: string | null;
  programmeCode: string;
  programmeName: string;
  specialization: string | null;
  examinationCode: string;
  counsellingAuthority: string | null;
  quota: string | null;
  category: string | null;
  admissionChance: AdmissionChance;
  dataConfidence: DataConfidenceLevel;
  latestCutoffRank: number | null;
  latestCutoffScore: number | null;
  latestCutoffPercentile: number | null;
  latestCutoffYear: number | null;
  historicalCutoffs: HistoricalCutoffPoint[];
  forecastRange: ForecastRange | null;
  annualTuitionFee: number | null;
  seatIntake: number | null;
  aiExplanation: string | null;
  sourceUrl: string | null;
  lastVerifiedAt: string | null;
  isSaved: boolean;
  needsAdminVerification: boolean;
  rankScore: number;
}

export interface PredictorSourceItem {
  id: string;
  title: string;
  url: string;
  domain: string;
  authorityName: string | null;
  isOfficial: boolean;
  verificationStatus:
    | 'AUTO_VERIFIED'
    | 'PENDING_ADMIN_REVIEW'
    | 'VERIFIED_BY_ADMIN'
    | 'REJECTED';
  publicationDate: string | null;
  retrievedAt: string;
}

export interface PredictorResultResponse {
  request: {
    id: string;
    programmeCode: SupportedProgrammeCode;
    admissionYear: number;
    examinationCode: string;
    examinationYear: number;
    normalizedInputs: Record<string, unknown>;
    preferences: Record<string, unknown>;
    jobStatus: PredictorJobStatus;
    progressPercent: number;
    progressStage: string;
    methodologyVersion: string;
    geminiUsed: boolean;
    fallbackUsed: boolean;
    dataFreshnessAt: string | null;
    summary: {
      totalEligibleInstitutions: number;
      highChanceCount: number;
      moderateChanceCount: number;
      lowChanceCount: number;
      insufficientDataCount: number;
      notEligibleCount: number;
      eligible: boolean;
      eligibilityReasons: string[];
      eligibilityWarnings: string[];
      resolvedAuthority: string;
      resolvedQuota: string | null;
      resolvedCategory: string;
      dbRecordCount: number;
      aiRecordCount: number;
      rejectedAiCount: number;
      cacheHit: boolean;
      researchNote: string | null;
      insufficientDataMessage: string | null;
    } | null;
    createdAt: string;
    completedAt: string | null;
  };
  sources: PredictorSourceItem[];
  results: PredictorResultItem[];
}

export interface PredictorJobStatusResponse {
  id: string;
  jobStatus: PredictorJobStatus;
  progressPercent: number;
  progressStage: string;
  errorMessage: string | null;
  completedAt: string | null;
}

export interface PredictorHistoryItem {
  id: string;
  programmeCode: SupportedProgrammeCode;
  admissionYear: number;
  examinationCode: string;
  examinationYear: number;
  jobStatus: PredictorJobStatus;
  geminiUsed: boolean;
  fallbackUsed: boolean;
  summary: {
    totalEligibleInstitutions?: number;
    highChanceCount?: number;
  } | null;
  createdAt: string;
  completedAt: string | null;
  _count: { results: number };
}

export const predictorsService = {
  getProgrammes() {
    return apiData<{ programmes: SupportedProgrammeSpec[]; total: number }>(
      '/predictors/programmes',
    );
  },

  getFilters(params: {
    programmeCode: SupportedProgrammeCode;
    examinationCode?: string;
    counsellingAuthority?: string;
  }) {
    const sp = new URLSearchParams();
    sp.set('programmeCode', params.programmeCode);
    if (params.examinationCode) sp.set('examinationCode', params.examinationCode);
    if (params.counsellingAuthority) {
      sp.set('counsellingAuthority', params.counsellingAuthority);
    }
    return apiData<DynamicPredictorFilters>(
      `/predictors/filters?${sp.toString()}`,
    );
  },

  getProfilePrefill() {
    return apiData<StudentProfilePrefill>('/predictors/profile-prefill');
  },

  startPrediction(payload: CreatePredictionPayload) {
    return apiData<{
      requestId: string;
      jobStatus: PredictorJobStatus;
      progressPercent: number;
      progressStage: string;
      deduplicated: boolean;
    }>('/predictors/predict', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getJobStatus(requestId: string) {
    return apiData<PredictorJobStatusResponse>(`/predictors/jobs/${requestId}`);
  },

  getResults(requestId: string) {
    return apiData<PredictorResultResponse>(`/predictors/results/${requestId}`);
  },

  getHistory(page = 1, limit = 10) {
    return apiPaginated<PredictorHistoryItem>(
      `/predictors/history?page=${page}&limit=${limit}`,
    );
  },

  saveResult(resultId: string, notes?: string) {
    return apiData<{
      resultId: string;
      isSaved: boolean;
      shortlistItemId: string | null;
      needsAdminVerification: boolean;
    }>(`/predictors/results/${resultId}/save`, {
      method: 'POST',
      body: JSON.stringify({ notes }),
    });
  },

  deleteHistory(requestId: string) {
    return apiData<{ deleted: boolean; id: string }>(
      `/predictors/history/${requestId}`,
      { method: 'DELETE' },
    );
  },

  adminListFields() {
    return apiData<DynamicPredictorField[]>('/admin/admissions/predictor-fields');
  },

  adminCreateField(payload: {
    fieldKey: string;
    label: string;
    fieldType: 'TEXT' | 'NUMBER' | 'SELECT' | 'BOOLEAN';
    section: 'ACADEMIC_EXAM' | 'PREFERENCES';
    programmeCodes?: SupportedProgrammeCode[];
    examinationCodes?: string[];
    placeholder?: string;
    helpText?: string;
    options?: Array<{ value: string; label: string }>;
    minValue?: number;
    maxValue?: number;
    isRequired?: boolean;
    isActive?: boolean;
    sortOrder?: number;
  }) {
    return apiData<DynamicPredictorField>('/admin/admissions/predictor-fields', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  adminUpdateField(
    id: string,
    payload: Partial<{
      label: string;
      fieldType: 'TEXT' | 'NUMBER' | 'SELECT' | 'BOOLEAN';
      section: 'ACADEMIC_EXAM' | 'PREFERENCES';
      programmeCodes: SupportedProgrammeCode[];
      examinationCodes?: string[];
      placeholder: string | null;
      helpText: string | null;
      options: Array<{ value: string; label: string }>;
      minValue: number | null;
      maxValue: number | null;
      isRequired: boolean;
      isActive: boolean;
      sortOrder: number;
    }>,
  ) {
    return apiData<DynamicPredictorField>(
      `/admin/admissions/predictor-fields/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
  },

  adminDeleteField(id: string) {
    return apiData<{ deleted: boolean; id: string }>(
      `/admin/admissions/predictor-fields/${id}`,
      { method: 'DELETE' },
    );
  },

  adminGetMonitoring() {
    return apiData<{
      totalRequests: number;
      completedRequests: number;
      failedRequests: number;
      geminiRequests: number;
      fallbackRequests: number;
    }>('/admin/admissions/predictor-monitoring');
  },

  adminGetReviews() {
    return apiData<{
      pendingSources: Array<{
        id: string;
        sourceName?: string | null;
        sourceUrl?: string | null;
        status?: string;
        notes?: string | null;
        createdAt?: string;
      }>;
      unverifiedInstitutions?: Array<{
        id: string;
        canonicalName: string;
        verificationStatus?: string;
      }>;
    }>('/admin/admissions/predictor-reviews');
  },

  adminReviewSource(
    id: string,
    payload: { status: 'VERIFIED_BY_ADMIN' | 'REJECTED'; notes?: string },
  ) {
    return apiData<Record<string, unknown>>(
      `/admin/admissions/predictor-sources/${id}/review`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
  },
};
