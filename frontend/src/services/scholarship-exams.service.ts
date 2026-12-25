import { apiData, apiDownloadBlob, apiRequest } from '@/lib/api-client';
import { getApiBaseUrl } from '@/lib/env';

const apiClient = {
  get: <T>(path: string) => apiData<T>(path, { method: 'GET' }),
  post: <T = unknown>(path: string, body?: unknown) =>
    apiData<T>(path, {
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  put: <T = unknown>(path: string, body?: unknown) =>
    apiData<T>(path, {
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  patch: <T = unknown>(path: string, body?: unknown) =>
    apiData<T>(path, {
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  delete: <T = unknown>(path: string) => apiData<T>(path, { method: 'DELETE' }),
};

export type ScholarshipExamStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'REGISTRATION_OPEN'
  | 'REGISTRATION_CLOSED'
  | 'UPCOMING'
  | 'LIVE'
  | 'COMPLETED'
  | 'UNDER_EVALUATION'
  | 'RESULTS_PUBLISHED'
  | 'CANCELLED'
  | 'ARCHIVED';

export type ScholarshipDifficultyLevel = 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT';

export type ScholarshipQuestionType =
  | 'MCQ_SINGLE'
  | 'MCQ_MULTI'
  | 'TRUE_FALSE'
  | 'NUMERICAL'
  | 'SHORT_ANSWER'
  | 'DESCRIPTIVE'
  | 'IMAGE_BASED'
  | 'PASSAGE_BASED';

export type ScholarshipClaimStatus =
  | 'WINNER_SELECTED'
  | 'VERIFICATION_PENDING'
  | 'CLAIM_SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'PAYMENT_PROCESSING'
  | 'PAID'
  | 'PAYMENT_FAILED'
  | 'REJECTED';

export interface ScholarshipTopic {
  id: string;
  subjectId: string;
  name: string;
  slug: string;
}

export interface ScholarshipSubject {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  topics: ScholarshipTopic[];
}

export interface ScholarshipCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  subjects: ScholarshipSubject[];
}

export interface ScholarshipDashboardStats {
  totalExams: number;
  upcomingExams: number;
  liveExams: number;
  completedExams: number;
  totalParticipants: number;
  totalScholarshipAmountInr: number;
  pendingScholarshipDistributions: number;
}

export interface ScholarshipExamListItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  difficultyLevel: ScholarshipDifficultyLevel;
  bannerImageUrl?: string | null;
  language: string;
  organisingAuthority: string;
  status: ScholarshipExamStatus;
  examStartAt: string;
  examEndAt: string;
  registrationOpenAt?: string | null;
  registrationCloseAt?: string | null;
  durationMinutes: number;
  totalQuestions: number;
  totalMarks: number;
  passingMarks: number;
  firstPrizeAmountInr: number;
  secondPrizeAmountInr: number;
  totalPrizePoolInr: number;
  category: { id: string; name: string; slug: string };
  subject?: { id: string; name: string } | null;
  _count?: {
    questions?: number;
    registrations: number;
    attempts?: number;
    winners?: number;
  };
}

export interface ScholarshipQuestionItem {
  id: string;
  questionType: ScholarshipQuestionType;
  questionText: string;
  passageText?: string | null;
  imageUrl?: string | null;
  codeSnippet?: string | null;
  explanation?: string | null;
  marks: number;
  negativeMarks: number;
  difficultyLevel: ScholarshipDifficultyLevel;
  subjectName?: string | null;
  topicName?: string | null;
  isAiGenerated: boolean;
  aiApproved: boolean;
  isBankQuestion: boolean;
  sortOrder: number;
  options: Array<{
    id: string;
    label: string;
    optionText: string;
    imageUrl?: string | null;
    isCorrect?: boolean;
    sortOrder?: number;
  }>;
}

export interface ScholarshipExamDetail extends ScholarshipExamListItem {
  instructions: string;
  termsAndConditions?: string | null;
  openToAllStudents: boolean;
  eligibleEducationLevels: string[];
  eligibleStreams: string[];
  eligibleStates: string[];
  minAge?: number | null;
  maxAge?: number | null;
  requireVerifiedEmail: boolean;
  requireVerifiedMobile: boolean;
  requireCompleteProfile: boolean;
  maxParticipants?: number | null;
  maxAttemptsPerUser: number;
  negativeMarkingEnabled: boolean;
  negativeMarksPerWrong: number;
  marksPerCorrect: number;
  allowPrevNavigation: boolean;
  randomiseQuestions: boolean;
  randomiseOptions: boolean;
  autoSubmitOnTimeout: boolean;
  allowLateEntry: boolean;
  lateEntryGraceMinutes: number;
  resultPublishAt?: string | null;
  resultsPublishedAt?: string | null;
  scholarshipDescription?: string | null;
  scholarshipEligibility?: string | null;
  winnerVerificationReqs?: string | null;
  distributionDeadlineAt?: string | null;
  tieBreakingRules?: string | null;
  prizePoolFundedConfirmed?: boolean;
  requireFullscreen: boolean;
  detectTabSwitch: boolean;
  detectWindowBlur: boolean;
  blockCopyPaste: boolean;
  blockRightClick: boolean;
  maxViolationsBeforeAutoEnd?: number;
  preventMultipleDevices?: boolean;
  warningLimit: number;
  leaderboardVisibility: 'WINNERS_ONLY' | 'FULL_LEADERBOARD' | 'HIDDEN';
  showSolutionsOnResult?: boolean;
  configLockedAt?: string | null;
  categoryId?: string;
  subjectId?: string | null;
  topicId?: string | null;
  questions?: ScholarshipQuestionItem[];
}

export interface CandidateAttemptPayload {
  attemptId: string;
  status: string;
  sessionToken: string;
  serverNow: string;
  startedAt: string;
  deadlineAt: string;
  violationCount: number;
  warningCount?: number;
  maxWarnings?: number;
  exam: {
    id: string;
    title: string;
    durationMinutes: number;
    allowPrevNavigation: boolean;
    requireFullscreen: boolean;
    detectTabSwitch: boolean;
    detectWindowBlur: boolean;
    blockCopyPaste: boolean;
    blockRightClick: boolean;
    warningLimit: number;
    maxViolationsBeforeAutoEnd: number;
  };
  questions: Array<{
    id: string;
    number: number;
    questionType: ScholarshipQuestionType;
    questionText: string;
    passageText?: string | null;
    imageUrl?: string | null;
    codeSnippet?: string | null;
    marks: number;
    negativeMarks: number;
    options: Array<{
      id: string;
      label: string;
      optionText: string;
      imageUrl?: string | null;
    }>;
  }>;
  savedAnswers: Array<{
    questionId: string;
    selectedOptionIds: string[];
    textAnswer: string | null;
    numericAnswer: number | null;
    isMarkedForReview: boolean;
  }>;
}

export interface LeaderboardEntry {
  rank: number | null;
  displayName: string;
  score: number;
  totalMarks: number;
  percentage: number;
  prizeInr: number;
  isWinner: boolean;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

export function formatIST(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return `${d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })} IST`;
}

export const scholarshipExamsService = {
  // Public
  listPublicCategories() {
    return apiClient.get<ScholarshipCategory[]>(
      '/public/scholarship-exams/categories',
    );
  },
  listPublicExams(params?: {
    search?: string;
    categoryId?: string;
    difficultyLevel?: string;
    page?: number;
    limit?: number;
  }) {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.categoryId) qs.set('categoryId', params.categoryId);
    if (params?.difficultyLevel) qs.set('difficultyLevel', params.difficultyLevel);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const q = qs.toString();
    return apiClient.get<{
      items: ScholarshipExamListItem[];
      meta: { page: number; limit: number; total: number; totalPages: number };
    }>(`/public/scholarship-exams${q ? `?${q}` : ''}`);
  },
  getPublicExam(identifier: string) {
    return apiClient.get<ScholarshipExamDetail>(
      `/public/scholarship-exams/${encodeURIComponent(identifier)}`,
    );
  },
  getPublicLeaderboard(examId: string) {
    return apiClient.get<{
      visibility: string;
      entries: LeaderboardEntry[];
    }>(`/public/scholarship-exams/${examId}/leaderboard`);
  },

  // Student
  discoverStudentExams() {
    return apiClient.get<
      Array<{
        id: string;
        title: string;
        slug: string;
        description: string;
        bannerImageUrl?: string | null;
        categoryName: string;
        subjectName: string | null;
        difficultyLevel: ScholarshipDifficultyLevel;
        status: ScholarshipExamStatus;
        examStartAt: string;
        examEndAt: string;
        registrationOpenAt?: string | null;
        registrationCloseAt: string | null;
        durationMinutes: number;
        totalQuestions: number;
        totalMarks: number;
        firstPrizeAmountInr: number;
        secondPrizeAmountInr: number;
        totalPrizePoolInr: number;
        isRegistered: boolean;
        actionState:
          | 'REGISTER'
          | 'REGISTERED'
          | 'START'
          | 'RESUME'
          | 'VIEW_RESULT'
          | 'ALREADY_ATTEMPTED'
          | 'TERMINATED'
          | 'REGISTRATION_CLOSED'
          | 'EXAM_ENDED';
        attempt: {
          id: string;
          status: string;
          warningCount: number;
          maxWarnings: number;
          submittedAt: string | null;
          terminationReason: string | null;
        } | null;
        result: {
          finalScore: number;
          totalMarks: number;
          percentage: number;
          rank: number | null;
          passed: boolean;
        } | null;
        win: {
          rankNumber: number;
          amountInr: number;
          claimStatus: ScholarshipClaimStatus;
        } | null;
      }>
    >('/student/scholarship-exams/discover');
  },
  checkStorageHealth(examId: string) {
    return apiClient.get<{
      available: boolean;
      driver: string;
      retentionDays: number;
    }>(`/student/scholarship-exams/${examId}/storage-health`);
  },
  saveExamConsent(
    examId: string,
    payload: {
      recordingConsent: boolean;
      proctoringConsent: boolean;
      singleAttemptAck: boolean;
      isMinor?: boolean;
      guardianName?: string;
      guardianConsent?: boolean;
      accommodationRequest?: string;
    },
  ) {
    return apiClient.post(`/student/scholarship-exams/${examId}/consent`, payload);
  },
  sendAttemptHeartbeat(
    examId: string,
    payload: {
      sessionToken: string;
      cameraStatus?: string;
      micStatus?: string;
      recordingStatus?: string;
      personCount?: number;
    },
  ) {
    return apiClient.post<{
      status: string;
      warningCount: number;
      maxWarnings: number;
      serverNow: string;
      deadlineAt: string;
    }>(`/student/scholarship-exams/${examId}/attempt/heartbeat`, payload);
  },
  async uploadRecordingChunk(
    examId: string,
    attemptId: string,
    blob: Blob,
    sequenceNumber: number,
    mimeType: string,
    durationMs?: number,
  ) {
    const formData = new FormData();
    formData.append('file', blob, `chunk-${sequenceNumber}.webm`);
    formData.append('sequenceNumber', String(sequenceNumber));
    formData.append('mimeType', mimeType);
    if (durationMs !== undefined) formData.append('durationMs', String(durationMs));
    return apiRequest(`/student/scholarship-exams/${examId}/attempt/${attemptId}/recording/chunk`, {
      method: 'POST',
      body: formData,
    });
  },
  finalizeRecording(examId: string, attemptId: string) {
    return apiClient.post(
      `/student/scholarship-exams/${examId}/attempt/${attemptId}/recording/finalize`,
      {},
    );
  },
  getExamExaminees(examId: string) {
    return apiClient.get<{
      exam: {
        id: string;
        title: string;
        status: ScholarshipExamStatus;
        totalMarks: number;
        passingMarks: number;
        totalQuestions: number;
        firstPrizeAmountInr: number;
        secondPrizeAmountInr: number;
      };
      examinees: Array<{
        attemptId: string;
        studentUserId: string;
        studentName: string;
        studentEmail: string | null;
        studentMobile?: string | null;
        studentLocation?: string | null;
        educationLevel?: string | null;
        stream?: string | null;
        contactStatus?: 'CONTACTED' | 'NOT_CONTACTED' | string;
        contactedAt?: string | null;
        contactedByName?: string | null;
        contactFeedback?: string | null;
        status: string;
        rank: number;
        startedAt: string;
        submittedAt: string | null;
        warningCount: number;
        maxWarnings: number;
        terminationReason: string | null;
        isDisqualified: boolean;
        finalScore: number;
        totalMarks: number;
        percentage: number;
        accuracy: number;
        correctCount: number;
        incorrectCount: number;
        unansweredCount: number;
        completionTimeSeconds: number;
        passed: boolean;
        recording: {
          id: string;
          status: string;
          totalChunks: number;
          totalBytes: number;
          gapCount: number;
          mimeType: string;
        } | null;
        violations: Array<{
          id: string;
          type: string;
          severity: string;
          confidence: number | null;
          personCount: number | null;
          details: string | null;
          occurredAt: string;
        }>;
        integrityReview: {
          id: string;
          status: string;
          reviewNote: string | null;
        } | null;
        answers: Array<{
          id: string;
          questionId: string;
          questionText: string;
          questionType: string;
          maxMarks: number;
          marksAwarded: number;
          isCorrect: boolean | null;
          isEvaluated: boolean;
          isUnanswered?: boolean;
          selectedOptions: string[];
          correctOptions: string[];
          correctNumericAnswer?: number | null;
          textAnswer: string | null;
          numericAnswer: number | null;
        }>;
      }>;
    }>(`/admin/scholarship-exams/${examId}/examinees`);
  },
  reviewIntegrity(
    reviewId: string,
    payload: { status: 'CLEARED' | 'CONFIRMED_VIOLATION' | 'DISQUALIFIED'; reviewNote?: string },
  ) {
    return apiClient.patch(
      `/admin/scholarship-exams/integrity-reviews/${reviewId}`,
      payload,
    );
  },
  getAdminLiveMonitor(examId: string) {
    return apiClient.get<{
      summary: {
        registeredCount: number;
        activeCount: number;
        completedCount: number;
        terminatedCount: number;
        disconnectedCount: number;
      };
      participants: Array<{
        attemptId: string;
        studentName: string;
        studentEmail: string | null;
        studentMobile?: string | null;
        studentLocation?: string | null;
        educationLevel?: string | null;
        stream?: string | null;
        contactStatus?: 'CONTACTED' | 'NOT_CONTACTED' | string;
        contactedAt?: string | null;
        contactedByName?: string | null;
        contactFeedback?: string | null;
        status: string;
        startedAt: string;
        deadlineAt: string;
        submittedAt: string | null;
        warningCount: number;
        maxWarnings: number;
        terminationReason: string | null;
        cameraStatus: string;
        micStatus: string;
        recordingStatus: string;
        recordingId: string | null;
        totalChunks: number;
        lastHeartbeatAt: string | null;
        latestViolation: {
          type: string;
          severity: string;
          confidence: number | null;
          occurredAt: string;
        } | null;
        integrityReview: { id: string; status: string; reason: string | null } | null;
      }>;
    }>(`/admin/scholarship-exams/${examId}/live-monitor`);
  },
  updateAttemptContactStatus(
    attemptId: string,
    contactStatus: 'CONTACTED' | 'NOT_CONTACTED',
    feedback?: string | null,
  ) {
    return apiClient.patch<{
      attemptId: string;
      contactStatus: 'CONTACTED' | 'NOT_CONTACTED';
      contactedAt: string | null;
      contactedByName: string | null;
      contactFeedback: string | null;
    }>(`/admin/scholarship-exams/attempts/${attemptId}/contact-status`, {
      contactStatus,
      ...(feedback !== undefined ? { feedback } : {}),
    });
  },
  getRecordingStreamUrl(recordingId: string) {
    return apiClient.get<{
      recordingId: string;
      mimeType: string;
      totalChunks: number;
      totalBytes: number;
      streamPath: string;
    }>(`/admin/scholarship-exams/recordings/${recordingId}/stream-url`);
  },
  getStudentMyExams() {
    return apiClient.get<
      Array<{
        registrationId: string;
        registeredAt: string;
        exam: {
          id: string;
          title: string;
          slug: string;
          categoryName: string;
          status: ScholarshipExamStatus;
          examStartAt: string;
          examEndAt: string;
          durationMinutes: number;
          totalMarks: number;
          firstPrizeAmountInr: number;
          secondPrizeAmountInr: number;
          totalPrizePoolInr: number;
        };
        attempt: {
          id: string;
          status: string;
          startedAt: string;
          submittedAt: string | null;
          deadlineAt: string;
        } | null;
        result: {
          finalScore: number;
          totalMarks: number;
          percentage: number;
          rank: number | null;
          passed: boolean;
        } | null;
        win: {
          rankNumber: number;
          amountInr: number;
          claimStatus: ScholarshipClaimStatus;
        } | null;
      }>
    >('/student/scholarship-exams/my-exams');
  },
  checkEligibility(examId: string) {
    return apiClient.get<{
      eligible: boolean;
      reasons: string[];
      alreadyRegistered: boolean;
      registrationId: string | null;
      hasAttempted?: boolean;
      attemptStatus?: string | null;
      warningCount?: number;
      maxWarnings?: number;
      terminationReason?: string | null;
    }>(`/student/scholarship-exams/${examId}/eligibility`);
  },
  registerForExam(examId: string) {
    return apiClient.post(`/student/scholarship-exams/${examId}/register`, {});
  },
  startOrResumeAttempt(
    examId: string,
    payload: { rulesAccepted: boolean; deviceFingerprint?: string },
  ) {
    return apiClient.post<CandidateAttemptPayload>(
      `/student/scholarship-exams/${examId}/attempt/start`,
      payload,
    );
  },
  saveAnswer(
    examId: string,
    payload: {
      questionId: string;
      selectedOptionIds?: string[];
      textAnswer?: string | null;
      numericAnswer?: number | null;
      isMarkedForReview?: boolean;
      sessionToken: string;
    },
  ) {
    return apiClient.post<{ savedAt: string; questionId: string }>(
      `/student/scholarship-exams/${examId}/attempt/answer`,
      payload,
    );
  },
  logViolation(
    examId: string,
    payload: {
      type: string;
      details?: string;
      confidence?: number;
      personCount?: number;
      evidenceRef?: string;
      sessionToken: string;
    },
  ) {
    return apiClient.post<{
      recorded: boolean;
      cooldown?: boolean;
      warningCount?: number;
      violationCount?: number;
      warningLimit?: number;
      maxWarnings?: number;
      autoEnded?: boolean;
      terminated?: boolean;
      terminationReason?: string | null;
    }>(`/student/scholarship-exams/${examId}/attempt/violation`, payload);
  },
  submitAttempt(
    examId: string,
    payload: { sessionToken: string; idempotencyKey?: string },
  ) {
    return apiClient.post<{ attemptId: string; status: string; idempotent: boolean }>(
      `/student/scholarship-exams/${examId}/attempt/submit`,
      payload,
    );
  },
  getStudentResult(examId: string) {
    return apiClient.get<{
      published: boolean;
      examTitle?: string;
      message?: string;
      exam?: {
        id: string;
        title: string;
        slug: string;
        totalMarks: number;
        passingMarks: number;
      };
      result?: {
        totalQuestions: number;
        attemptedQuestions: number;
        correctCount: number;
        incorrectCount: number;
        unansweredCount: number;
        positiveMarks: number;
        negativeMarks: number;
        finalScore: number;
        totalMarks: number;
        percentage: number;
        accuracy: number;
        completionTimeSeconds: number;
        rank: number | null;
        passed: boolean;
        isScholarshipEligible: boolean;
      };
      winner?: {
        id: string;
        rankNumber: number;
        amountInr: number;
        claim: {
          id: string;
          status: ScholarshipClaimStatus;
          bankAccountMasked: string | null;
          ifscMasked: string | null;
          upiIdMasked: string | null;
          submittedAt: string | null;
          rejectionReason: string | null;
          payouts: Array<{
            id: string;
            status: ScholarshipClaimStatus;
            mode: string;
            amountInr: number;
            transactionRef: string | null;
            receiptNumber: string | null;
            processedAt: string | null;
          }>;
        } | null;
      } | null;
      questionAnalysis?: Array<{
        questionText: string;
        questionType: string;
        isCorrect: boolean | null;
        marksAwarded: number;
        explanation: string | null;
      }> | null;
    }>(`/student/scholarship-exams/${examId}/result`);
  },
  submitClaim(
    examId: string,
    payload: {
      beneficiaryName: string;
      bankAccountNumber?: string;
      ifscCode?: string;
      upiId?: string;
      verificationDocUrl?: string;
      isMinor?: boolean;
      guardianName?: string;
      guardianRelation?: string;
      guardianConsentGiven?: boolean;
    },
  ) {
    return apiClient.post(`/student/scholarship-exams/${examId}/claim`, payload);
  },

  // Admin
  getAdminDashboardStats() {
    return apiClient.get<ScholarshipDashboardStats>(
      '/admin/scholarship-exams/dashboard-stats',
    );
  },
  listAdminTaxonomy() {
    return apiClient.get<ScholarshipCategory[]>(
      '/admin/scholarship-exams/taxonomy',
    );
  },
  createCategory(payload: { name: string; description?: string }) {
    return apiClient.post<ScholarshipCategory>(
      '/admin/scholarship-exams/taxonomy/categories',
      payload,
    );
  },
  createSubject(payload: { categoryId: string; name: string }) {
    return apiClient.post<ScholarshipSubject>(
      '/admin/scholarship-exams/taxonomy/subjects',
      payload,
    );
  },
  createTopic(payload: { subjectId: string; name: string }) {
    return apiClient.post<ScholarshipTopic>(
      '/admin/scholarship-exams/taxonomy/topics',
      payload,
    );
  },
  listAdminExams(params?: {
    search?: string;
    status?: string;
    categoryId?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status) qs.set('status', params.status);
    if (params?.categoryId) qs.set('categoryId', params.categoryId);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.sortBy) qs.set('sortBy', params.sortBy);
    if (params?.sortOrder) qs.set('sortOrder', params.sortOrder);
    const q = qs.toString();
    return apiClient.get<{
      items: ScholarshipExamListItem[];
      meta: { page: number; limit: number; total: number; totalPages: number };
    }>(`/admin/scholarship-exams${q ? `?${q}` : ''}`);
  },
  getAdminExam(examId: string) {
    return apiClient.get<ScholarshipExamDetail>(
      `/admin/scholarship-exams/${examId}`,
    );
  },
  createExam(payload: Record<string, unknown>) {
    return apiClient.post<ScholarshipExamDetail>(
      '/admin/scholarship-exams',
      payload,
    );
  },
  updateExam(examId: string, payload: Record<string, unknown>) {
    return apiClient.put<ScholarshipExamDetail>(
      `/admin/scholarship-exams/${examId}`,
      payload,
    );
  },
  updateExamStatus(
    examId: string,
    payload: { status: ScholarshipExamStatus; prizePoolFundedConfirmed?: boolean },
  ) {
    return apiClient.patch<ScholarshipExamDetail>(
      `/admin/scholarship-exams/${examId}/status`,
      payload,
    );
  },
  deleteExam(examId: string) {
    return apiClient.delete<{ deleted: boolean; id: string }>(
      `/admin/scholarship-exams/${examId}`,
    );
  },
  duplicateExam(examId: string) {
    return apiClient.post<ScholarshipExamDetail>(
      `/admin/scholarship-exams/${examId}/duplicate`,
      {},
    );
  },
  addQuestion(examId: string, payload: Record<string, unknown>) {
    return apiClient.post<ScholarshipQuestionItem>(
      `/admin/scholarship-exams/${examId}/questions`,
      payload,
    );
  },
  deleteQuestion(examId: string, questionId: string) {
    return apiClient.delete(
      `/admin/scholarship-exams/${examId}/questions/${questionId}`,
    );
  },
  approveAiQuestion(examId: string, questionId: string) {
    return apiClient.patch(
      `/admin/scholarship-exams/${examId}/questions/${questionId}/approve`,
      {},
    );
  },
  generateAiQuestions(
    examId: string,
    payload: {
      categoryName: string;
      subjectName?: string;
      topicName?: string;
      difficultyLevel: ScholarshipDifficultyLevel;
      count: number;
      questionType?: ScholarshipQuestionType;
      marks?: number;
      negativeMarks?: number;
    },
  ) {
    return apiClient.post<{
      createdCount: number;
      model: string;
      requiresApproval: boolean;
    }>(`/admin/scholarship-exams/${examId}/questions/ai-generate`, payload);
  },
  getTemplateDownloadUrl() {
    return `${getApiBaseUrl()}/admin/scholarship-exams/questions/template`;
  },
  downloadTemplateExcel() {
    return apiDownloadBlob(
      '/admin/scholarship-exams/questions/template',
      'scholarship-questions-template.xlsx',
    );
  },
  getExportReportUrl(examId: string) {
    return `${getApiBaseUrl()}/admin/scholarship-exams/${examId}/export-report`;
  },
  downloadExportReport(examId: string) {
    return apiDownloadBlob(
      `/admin/scholarship-exams/${examId}/export-report`,
      `scholarship-exam-report-${examId.slice(0, 8)}.xlsx`,
    );
  },
  getExamMonitor(examId: string) {
    return apiClient.get<{
      registrations: Array<{
        id: string;
        registeredAt: string;
        student: { id: string; email: string | null; mobileNumber: string | null; userProfile: { fullName: string } | null };
      }>;
      attempts: Array<{
        id: string;
        status: string;
        startedAt: string;
        submittedAt: string | null;
        violationCount: number;
        isDisqualified: boolean;
        student: { id: string; userProfile: { fullName: string } | null };
        answers: Array<{
          id: string;
          textAnswer: string | null;
          question: { questionText: string; marks: string | number; questionType: string };
        }>;
      }>;
      violations: Array<{
        id: string;
        type: string;
        severity: string;
        details: string | null;
        occurredAt: string;
        reviewDecision: string | null;
        attempt: { student: { userProfile: { fullName: string } | null } };
      }>;
      results: Array<{
        id: string;
        rank: number | null;
        finalScore: string | number;
        totalMarks: string | number;
        percentage: string | number;
        accuracy: string | number;
        passed: boolean;
        isTieFlagged: boolean;
        student: { userProfile: { fullName: string } | null };
      }>;
      winners: Array<{
        id: string;
        rankNumber: number;
        amountInr: string | number;
        isApproved: boolean;
        student: { id: string; email: string | null; userProfile: { fullName: string } | null };
        claim: { id: string; status: ScholarshipClaimStatus } | null;
      }>;
    }>(`/admin/scholarship-exams/${examId}/monitor`);
  },
  manualEvaluateAnswer(
    answerId: string,
    payload: { marksAwarded: number; isCorrect?: boolean; evaluatorNote?: string },
  ) {
    return apiClient.patch(
      `/admin/scholarship-exams/answers/${answerId}/evaluate`,
      payload,
    );
  },
  reviewViolation(
    violationId: string,
    payload: { decision: 'DISMISSED' | 'CONFIRMED' | 'DISQUALIFY'; note?: string },
  ) {
    return apiClient.patch(
      `/admin/scholarship-exams/violations/${violationId}/review`,
      payload,
    );
  },
  generateRankings(examId: string) {
    return apiClient.post<{ rankedCount: number; tiesDetected: number }>(
      `/admin/scholarship-exams/${examId}/generate-rankings`,
      {},
    );
  },
  approveWinners(examId: string) {
    return apiClient.post(`/admin/scholarship-exams/${examId}/approve-winners`, {});
  },
  listClaims(examId: string) {
    return apiClient.get<
      Array<{
        id: string;
        winnerId: string;
        rankNumber: number;
        amountInr: number;
        studentName: string;
        studentEmail: string | null;
        status: ScholarshipClaimStatus;
        bankAccountMasked: string | null;
        ifscMasked: string | null;
        upiIdMasked: string | null;
        verificationDocUrl: string | null;
        isMinor: boolean;
        guardianName: string | null;
        guardianConsentGiven: boolean;
        submittedAt: string | null;
        rejectionReason: string | null;
        payouts: Array<{
          id: string;
          amountInr: number;
          mode: string;
          status: ScholarshipClaimStatus;
          transactionRef: string | null;
          paymentProofUrl: string | null;
          receiptNumber: string | null;
          processedAt: string | null;
          failureReason: string | null;
        }>;
      }>
    >(`/admin/scholarship-exams/${examId}/claims`);
  },
  reviewClaim(
    claimId: string,
    payload: { status: ScholarshipClaimStatus; rejectionReason?: string },
  ) {
    return apiClient.patch(
      `/admin/scholarship-exams/claims/${claimId}/review`,
      payload,
    );
  },
  recordPayout(
    claimId: string,
    payload: {
      idempotencyKey: string;
      mode: 'MANUAL_BANK_TRANSFER' | 'MANUAL_UPI';
      transactionRef?: string;
      paymentProofUrl?: string;
      status: ScholarshipClaimStatus;
      failureReason?: string;
      notes?: string;
    },
  ) {
    return apiClient.post(
      `/admin/scholarship-exams/claims/${claimId}/payouts`,
      payload,
    );
  },
  async previewExcelImport(examId: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest<{
      totalRows: number;
      validCount: number;
      invalidCount: number;
      rows: Array<{
        rowNumber: number;
        valid: boolean;
        error?: string;
        question?: Record<string, unknown>;
      }>;
    }>(`/admin/scholarship-exams/${examId}/questions/import-preview`, {
      method: 'POST',
      body: formData,
    });
  },
  commitExcelImport(examId: string, questions: Array<Record<string, unknown>>) {
    return apiClient.post<{ added: number; skipped: number }>(
      `/admin/scholarship-exams/${examId}/questions/import-commit`,
      { questions },
    );
  },
};
