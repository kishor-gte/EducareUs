import { apiData, apiPaginated, getAccessToken } from '@/lib/api-client';
import { publicEnv } from '@/lib/env';
import type { AccountStatus, ProfileCompletionLevel } from '@/types/api';

export interface AdminDashboardStatistics {
  totalStudents: number;
  activeStudents: number;
  pendingVerificationStudents: number;
  verifiedStudents: number;
  emailVerifiedStudents: number;
  suspendedStudents: number;
  deactivatedOrDeletionPendingStudents: number;
  recentlyRegisteredStudentsLast7Days: number;
  recentlyRegisteredStudentsLast30Days: number;
  completedStudentProfiles: number;
  incompleteStudentProfiles: number;
  profileCompletionBreakdown: {
    incomplete: number;
    basic: number;
    intermediate: number;
    complete: number;
  };
  pendingAccountDeletionRequests: number;
}

export interface AdminStudentListItem {
  userId: string;
  fullName: string | null;
  email: string | null;
  mobileNumber: string | null;
  accountStatus: AccountStatus;
  mobileVerified: boolean;
  emailVerified: boolean;
  lastLoginAt: string | null;
  registeredAt: string;
  state: { id: string; code: string; name: string } | null;
  currentEducationLevel: { id: string; code: string; name: string } | null;
  profileCompletionStatus: ProfileCompletionLevel;
  profileCompletionPercentage: number;
}

export const adminService = {
  getMyProfile() {
    return apiData<Record<string, unknown>>('/admin/me');
  },

  updateMyProfile(payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>('/admin/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  getDashboardStatistics() {
    return apiData<AdminDashboardStatistics>('/admin/dashboard/statistics');
  },

  listStudents(params: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') {
        qs.set(k, String(v));
      }
    }
    const query = qs.toString();
    return apiPaginated<AdminStudentListItem>(
      `/admin/students${query ? `?${query}` : ''}`,
    );
  },

  getStudentDetail(id: string) {
    return apiData<Record<string, unknown>>(`/admin/students/${id}`);
  },

  getStudentEducation(id: string) {
    return apiData<unknown[]>(`/admin/students/${id}/education`);
  },

  getStudentPreferences(id: string) {
    return apiData<Record<string, unknown>>(
      `/admin/students/${id}/preferences`,
    );
  },

  getStudentExaminations(id: string) {
    return apiData<unknown[]>(`/admin/students/${id}/examinations`);
  },

  suspendStudent(id: string, reason: string) {
    return apiData<{
      userId: string;
      accountStatus: AccountStatus;
      revokedSessions: number;
    }>(`/admin/students/${id}/suspend`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  reactivateStudent(id: string, reason?: string) {
    return apiData<{ userId: string; accountStatus: AccountStatus }>(
      `/admin/students/${id}/reactivate`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      },
    );
  },

  revokeStudentSessions(id: string, reason?: string) {
    return apiData<{ userId: string; revokedSessions: number }>(
      `/admin/students/${id}/revoke-sessions`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      },
    );
  },

  listRoles() {
    return apiData<
      Array<{
        id: string;
        code: string;
        name: string;
        description: string | null;
        isSystemRole: boolean;
        permissions: Array<{
          id: string;
          code: string;
          name: string;
          module: string;
        }>;
      }>
    >('/admin/roles');
  },

  listPermissions() {
    return apiData<
      Array<{
        id: string;
        code: string;
        name: string;
        module: string;
        description: string | null;
      }>
    >('/admin/permissions');
  },

  listAuditLogs(params: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return apiPaginated<Record<string, unknown>>(
      `/admin/audit-logs${query ? `?${query}` : ''}`,
    );
  },

  listSecurityEvents(params: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return apiPaginated<Record<string, unknown>>(
      `/admin/security-events${query ? `?${query}` : ''}`,
    );
  },

  getInstitutionLookups() {
    return apiData<{
      institutionTypes: Array<{ id: string; code: string; name: string }>;
      ownerships: Array<{ id: string; code: string; name: string }>;
      countries: Array<{ id: string; iso2: string; name: string }>;
      states: Array<{ id: string; code: string; name: string; countryId: string }>;
    }>('/admin/institutions/lookups');
  },

  listInstitutions(params: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return apiPaginated<Record<string, unknown>>(
      `/admin/institutions${query ? `?${query}` : ''}`,
    );
  },

  createInstitution(payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>('/admin/institutions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateInstitution(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/institutions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  listUniversities(params: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return apiPaginated<Record<string, unknown>>(
      `/admin/universities${query ? `?${query}` : ''}`,
    );
  },

  createUniversity(payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>('/admin/universities', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateUniversity(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/universities/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  listBoards(params: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return apiPaginated<Record<string, unknown>>(
      `/admin/boards${query ? `?${query}` : ''}`,
    );
  },

  createBoard(payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>('/admin/boards', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateBoard(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/boards/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  getInstitutionAiStats() {
    return apiData<{
      totalInstitutions: number;
      verifiedInstitutions: number;
      publishedInstitutions: number;
      universitiesCount: number;
      boardsCount: number;
      pendingAiReview: number;
      pendingProposals: number;
      pendingDuplicates: number;
      incompleteRecords: number;
      lastDataSyncAt: string | null;
    }>('/admin/institutions/ai/stats');
  },

  getInstitutionDetail(id: string) {
    return apiData<Record<string, unknown>>(`/admin/institutions/${id}/detail`);
  },

  discoverSingleInstitution(payload: Record<string, unknown>) {
    return apiData<{
      matches: Array<Record<string, unknown>>;
      groundingSources: Array<{ title?: string; uri?: string }>;
      webSearchQueries: string[];
    }>('/admin/institutions/ai/discover-single', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  extractCompleteInstitution(payload: Record<string, unknown>) {
    return apiData<{
      extracted: Record<string, unknown>;
      sourceUrl: string;
      sourceDomain: string;
      potentialDuplicates: Array<Record<string, unknown>>;
    }>('/admin/institutions/ai/extract-complete', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  saveAiInstitution(payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>('/admin/institutions/ai/save', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  bulkDiscoverInstitutions(payload: Record<string, unknown>) {
    return apiData<{
      institutions: Array<Record<string, unknown>>;
      groundingSources: Array<{ title?: string; uri?: string }>;
    }>('/admin/institutions/ai/discover-bulk', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  enrichInstitution(id: string, payload: Record<string, unknown> = {}) {
    return apiData<{
      proposalsCreated: number;
      proposals: Array<Record<string, unknown>>;
    }>(`/admin/institutions/${id}/ai/enrich`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  verifyInstitutionOfficialInfo(id: string) {
    return apiData<{
      history: Record<string, unknown>;
      groundingSources: Array<{ title?: string; uri?: string }>;
      summary: string;
    }>(`/admin/institutions/${id}/ai/verify`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  discoverInstitutionProgrammes(id: string) {
    return apiData<{
      programmes: Array<Record<string, unknown>>;
      groundingSources: Array<{ title?: string; uri?: string }>;
    }>(`/admin/institutions/${id}/ai/discover-programmes`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  saveInstitutionProgrammesAi(
    id: string,
    payload: { programmes: Array<Record<string, unknown>> },
  ) {
    return apiData<{ mappedCount: number; unmapped: string[] }>(
      `/admin/institutions/${id}/ai/save-programmes`,
      { method: 'POST', body: JSON.stringify(payload) },
    );
  },

  listInstitutionProposals(params: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return apiPaginated<Record<string, unknown>>(
      `/admin/institutions/ai/proposals${query ? `?${query}` : ''}`,
    );
  },

  reviewInstitutionProposal(
    proposalId: string,
    payload: { decision: 'APPROVE' | 'REJECT'; reviewNotes?: string },
  ) {
    return apiData<Record<string, unknown>>(
      `/admin/institutions/ai/proposals/${proposalId}/review`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  listInstitutionDataQuality(params: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return apiPaginated<Record<string, unknown>>(
      `/admin/institutions/ai/data-quality${query ? `?${query}` : ''}`,
    );
  },

  scanInstitutionDuplicates() {
    return apiData<{ scanned: number; detected: number }>(
      '/admin/institutions/ai/duplicates/scan',
      { method: 'POST', body: JSON.stringify({}) },
    );
  },

  listInstitutionDuplicates(params: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return apiPaginated<Record<string, unknown>>(
      `/admin/institutions/ai/duplicates${query ? `?${query}` : ''}`,
    );
  },

  resolveInstitutionDuplicate(
    groupId: string,
    payload: {
      action: 'MERGE' | 'DISMISS';
      primaryInstitutionId?: string;
      createAlias?: boolean;
    },
  ) {
    return apiData<Record<string, unknown>>(
      `/admin/institutions/ai/duplicates/${groupId}/resolve`,
      { method: 'POST', body: JSON.stringify(payload) },
    );
  },

  listInstitutionVerificationHistory(
    params: Record<string, string | number | undefined>,
  ) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return apiPaginated<Record<string, unknown>>(
      `/admin/institutions/ai/verification-history${query ? `?${query}` : ''}`,
    );
  },

  discoverUniversitiesAi(payload: Record<string, unknown>) {
    return apiData<{
      universities: Array<Record<string, unknown>>;
      groundingSources: Array<{ title?: string; uri?: string }>;
    }>('/admin/universities/ai/discover', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  saveDiscoveredUniversitiesAi(payload: {
    universities: Array<Record<string, unknown>>;
  }) {
    return apiData<{ count: number; universities: Array<Record<string, unknown>> }>(
      '/admin/universities/ai/save',
      { method: 'POST', body: JSON.stringify(payload) },
    );
  },

  discoverUniversityCollegesAi(
    universityId: string,
    payload: Record<string, unknown> = {},
  ) {
    return apiData<{
      university: { id: string; name: string };
      colleges: Array<Record<string, unknown>>;
      groundingSources: Array<{ title?: string; uri?: string }>;
    }>(`/admin/universities/${universityId}/ai/discover-colleges`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  saveUniversityCollegesAi(
    universityId: string,
    payload: { colleges: Array<Record<string, unknown>> },
  ) {
    return apiData<{ mappedCount: number }>(
      `/admin/universities/${universityId}/ai/save-colleges`,
      { method: 'POST', body: JSON.stringify(payload) },
    );
  },

  discoverBoardsAi(payload: Record<string, unknown>) {
    return apiData<{
      boards: Array<Record<string, unknown>>;
      groundingSources: Array<{ title?: string; uri?: string }>;
    }>('/admin/boards/ai/discover', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  saveDiscoveredBoardsAi(payload: { boards: Array<Record<string, unknown>> }) {
    return apiData<{ count: number; boards: Array<Record<string, unknown>> }>(
      '/admin/boards/ai/save',
      { method: 'POST', body: JSON.stringify(payload) },
    );
  },

  getAcademicLookups() {
    return apiData<{
      educationLevels: Array<{ id: string; code: string; name: string }>;
      streams: Array<{ id: string; code: string; name: string }>;
      disciplines: Array<{ id: string; code: string; name: string }>;
      qualifications: Array<{ id: string; code: string; name: string; educationLevelId: string }>;
      qualificationCategories: Array<{ id: string; code: string; name: string }>;
    }>('/admin/academics/lookups');
  },

  listAcademicItems(
    resource: 'levels' | 'streams' | 'disciplines' | 'programmes' | 'qualifications',
    params: Record<string, string | number | undefined>,
  ) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return apiPaginated<Record<string, unknown>>(
      `/admin/academics/${resource}${query ? `?${query}` : ''}`,
    );
  },

  createAcademicItem(
    resource: 'levels' | 'streams' | 'disciplines' | 'programmes' | 'qualifications',
    payload: Record<string, unknown>,
  ) {
    return apiData<Record<string, unknown>>(`/admin/academics/${resource}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateAcademicItem(
    resource: 'levels' | 'streams' | 'disciplines' | 'programmes' | 'qualifications',
    id: string,
    payload: Record<string, unknown>,
  ) {
    return apiData<Record<string, unknown>>(`/admin/academics/${resource}/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  getExaminationLookups() {
    return apiData<{
      categories: Array<{ id: string; code: string; name: string }>;
      authorities: Array<{ id: string; code: string; name: string; shortName: string | null }>;
      academicSessions: Array<{ id: string; code: string; name: string; startYear: number }>;
      countries: Array<{ id: string; iso2: string; name: string }>;
      states: Array<{ id: string; code: string; name: string }>;
    }>('/admin/examinations/lookups');
  },

  listExaminations(params: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return apiPaginated<Record<string, unknown>>(
      `/admin/examinations${query ? `?${query}` : ''}`,
    );
  },

  createExamination(payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>('/admin/examinations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateExamination(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/examinations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  listExamAuthorities(params: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return apiPaginated<Record<string, unknown>>(
      `/admin/examinations/authorities${query ? `?${query}` : ''}`,
    );
  },

  createExamAuthority(payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>('/admin/examinations/authorities', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateExamAuthority(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/examinations/authorities/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  listExamSchedules(examinationId: string) {
    return apiData<Array<Record<string, unknown>>>(
      `/admin/examinations/${examinationId}/schedules`,
    );
  },

  addExamSchedule(examinationId: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(
      `/admin/examinations/${examinationId}/schedules`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  getAdmissionLookups() {
    return apiData<{
      authorities: Array<{ id: string; code: string; name: string; shortName: string | null }>;
      academicSessions: Array<{ id: string; code: string; name: string; startYear: number }>;
      quotas: Array<{ id: string; code: string; name: string; scope: string }>;
      categories: Array<{ id: string; code: string; name: string }>;
      examinations: Array<{ id: string; code: string; name: string; shortName: string | null }>;
      offerings: Array<{
        id: string;
        offeringCode: string | null;
        institution: { id: string; canonicalName: string; shortName: string | null };
        programme: { id: string; code: string; name: string; shortName: string | null };
      }>;
      counsellingRounds: Array<{ id: string; roundNumber: number; roundName: string; roundType: string }>;
      cycles: Array<{ id: string; cycleCode: string; cycleName: string; academicSessionId: string }>;
      countries: Array<{ id: string; iso2: string; name: string }>;
      states: Array<{ id: string; code: string; name: string }>;
    }>('/admin/admissions/lookups');
  },

  listAdmissionItems(
    resource: 'cutoffs' | 'seat-matrices' | 'cycles' | 'authorities',
    params: Record<string, string | number | undefined>,
  ) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return apiPaginated<Record<string, unknown>>(
      `/admin/admissions/${resource}${query ? `?${query}` : ''}`,
    );
  },

  createAdmissionItem(
    resource: 'cutoffs' | 'seat-matrices' | 'cycles' | 'authorities',
    payload: Record<string, unknown>,
  ) {
    return apiData<Record<string, unknown>>(`/admin/admissions/${resource}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateAdmissionItem(
    resource: 'cycles' | 'authorities',
    id: string,
    payload: Record<string, unknown>,
  ) {
    return apiData<Record<string, unknown>>(`/admin/admissions/${resource}/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  getImportLookups() {
    return apiData<{
      dataSources: Array<{ id: string; code: string; name: string; shortName: string | null }>;
      academicSessions: Array<{ id: string; code: string; name: string; startYear: number }>;
      states: Array<{ id: string; code: string; name: string }>;
    }>('/admin/imports/lookups');
  },

  listImportItems(
    resource: 'batches' | 'sources',
    params: Record<string, string | number | undefined>,
  ) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return apiPaginated<Record<string, unknown>>(
      `/admin/imports/${resource}${query ? `?${query}` : ''}`,
    );
  },

  createImportItem(
    resource: 'batches' | 'sources',
    payload: Record<string, unknown>,
  ) {
    return apiData<Record<string, unknown>>(`/admin/imports/${resource}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateImportItem(
    resource: 'batches' | 'sources',
    id: string,
    payload: Record<string, unknown>,
  ) {
    return apiData<Record<string, unknown>>(`/admin/imports/${resource}/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  getSystemHealth() {
    return apiData<Record<string, unknown>>('/health');
  },

  getSystemReadiness() {
    return apiData<Record<string, unknown>>('/health/ready');
  },

  getAiStatus() {
    return apiData<Record<string, unknown>>('/admin/ai/status');
  },

  testAiConnection() {
    return apiData<{ connected: boolean; model: string; latencyMs: number }>(
      '/admin/ai/test-connection',
      { method: 'POST' },
    );
  },

  getAiUsage() {
    return apiData<Record<string, unknown>>('/admin/ai/usage');
  },

  getImportSummary() {
    return apiData<{
      totalBatches: number;
      recordsImported: number;
      pendingReview: number;
      failedRecords: number;
    }>('/admin/imports/summary');
  },

  getAiImportLookups() {
    return apiData<{
      importTypes: Array<{ code: string; label: string; supported: boolean }>;
      countries: Array<{ id: string; iso2: string; name: string }>;
      states: Array<{ id: string; code: string; name: string; countryId: string }>;
      examinations: Array<{ id: string; code: string; name: string; shortName: string | null; stateId: string | null }>;
      academicSessions: Array<{ id: string; code: string; name: string; startYear: number }>;
      quotas: Array<{ id: string; code: string; name: string }>;
      categories: Array<{ id: string; code: string; name: string }>;
      dataSources: Array<{ id: string; code: string; name: string; officialDomain: string | null; officialUrl: string | null }>;
      institutions: Array<{ id: string; canonicalName: string; shortName: string | null }>;
      programmes: Array<{ id: string; code: string; name: string; shortName: string | null }>;
    }>('/admin/imports/ai/lookups');
  },

  discoverAiSources(payload: Record<string, unknown>) {
    return apiData<{
      sources: Array<Record<string, unknown>>;
      cached: boolean;
      model: string;
      searchQueries: string[];
    }>('/admin/imports/ai/discover', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  validateManualUrl(url: string) {
    return apiData<{ url: string; domain: string; isGovOrNic: boolean }>(
      '/admin/imports/ai/validate-url',
      {
        method: 'POST',
        body: JSON.stringify({ url }),
      },
    );
  },

  async uploadAiDocuments(files: File[]) {
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file);
    }
    const token = getAccessToken();
    const res = await fetch(`${publicEnv.apiBaseUrl}/admin/imports/ai/upload`, {
      method: 'POST',
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Document upload failed');
    }
    return json.data as { files: Array<Record<string, unknown>> };
  },

  createAiBatch(payload: Record<string, unknown>) {
    return apiData<{ batch: Record<string, unknown>; jobId: string }>(
      '/admin/imports/ai/batches',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  getAiBatchDetail(id: string) {
    return apiData<Record<string, unknown>>(`/admin/imports/batches/${id}`);
  },

  getAiBatchRecords(id: string, params: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    const query = qs.toString();
    return apiPaginated<Record<string, unknown>>(
      `/admin/imports/batches/${id}/records${query ? `?${query}` : ''}`,
    );
  },

  getAiBatchErrors(id: string) {
    return apiData<Array<Record<string, unknown>>>(`/admin/imports/batches/${id}/errors`);
  },

  updateAiStagingRecord(
    batchId: string,
    recordId: string,
    normalizedPayload: Record<string, unknown>,
  ) {
    return apiData<Record<string, unknown>>(
      `/admin/imports/batches/${batchId}/records/${recordId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ normalizedPayload }),
      },
    );
  },

  resolveAiMapping(batchId: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(
      `/admin/imports/batches/${batchId}/resolve-mappings`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  approveAiRecords(batchId: string, payload: Record<string, unknown>) {
    return apiData<{ approvedCount: number }>(
      `/admin/imports/batches/${batchId}/approve`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  rejectAiRecords(batchId: string, payload: Record<string, unknown>) {
    return apiData<{ rejectedCount: number }>(
      `/admin/imports/batches/${batchId}/reject`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  publishAiBatch(batchId: string, recordIds?: string[]) {
    return apiData<{ importBatchId: string; publishedCount: number }>(
      `/admin/imports/batches/${batchId}/publish`,
      {
        method: 'POST',
        body: JSON.stringify({ recordIds }),
      },
    );
  },

  retryAiBatch(batchId: string) {
    return apiData<{ batchId: string; jobId: string }>(
      `/admin/imports/batches/${batchId}/retry`,
      { method: 'POST' },
    );
  },

  cancelAiBatch(batchId: string) {
    return apiData<Record<string, unknown>>(
      `/admin/imports/batches/${batchId}/cancel`,
      { method: 'POST' },
    );
  },
};
