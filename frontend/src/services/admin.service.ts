import { apiData, apiPaginated, getAccessToken } from '@/lib/api-client';
import { getApiBaseUrl } from '@/lib/env';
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
  shortlistAnalytics?: {
    totalSavedItems: number;
    totalStudentsUsingShortlist: number;
    minThresholdApplied: number;
    countsByEntityType: Record<string, number>;
    topInstitutions: Array<{ name: string; saveCount: number }>;
    topProgrammes: Array<{ name: string; saveCount: number }>;
    topExaminations: Array<{ name: string; saveCount: number }>;
  };
  comparisonAnalytics?: {
    totalSavedComparisons: number;
    totalStudentsUsingComparisons: number;
    countsByMode: Record<string, number>;
  };
}

export interface AdminCounselorItem {
  userId: string;
  fullName: string | null;
  email: string | null;
  mobileNumber: string | null;
  accountStatus: AccountStatus;
  mobileVerified: boolean;
  emailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  suspendedAt: string | null;
  suspensionReason: string | null;
  activeSessionsCount: number;
  assignedStudentsCount: number;
}

export interface SubscriptionPackageItem {
  id: string;
  name: string;
  durationMinutes: number;
  priceInRupees: number;
  descriptionPoints: string[];
  isPopular: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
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

  getStudentLookups() {
    return apiData<{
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
      examinations: Array<{ id: string; code: string; name: string; categoryId: string | null }>;
      examinationCategories: Array<{ id: string; code: string; name: string }>;
      scoreTypes: Array<{ id: string; code: string; name: string }>;
      rankTypes: Array<{ id: string; code: string; name: string }>;
      studyModes: Array<{ id: string; code: string; name: string }>;
      admissionMethods: Array<{ id: string; code: string; name: string }>;
      institutionTypes: Array<{ id: string; code: string; name: string }>;
      ownerships: Array<{ id: string; code: string; name: string }>;
    }>('/admin/students/lookups');
  },

  getStudentLocationLookups(params: { stateId?: string; districtId?: string }) {
    const qs = new URLSearchParams();
    if (params.stateId) qs.set('stateId', params.stateId);
    if (params.districtId) qs.set('districtId', params.districtId);
    const query = qs.toString();
    return apiData<{
      districts: Array<{ id: string; name: string; stateId: string }>;
      cities: Array<{ id: string; name: string; districtId: string }>;
    }>(`/admin/students/lookups/locations${query ? `?${query}` : ''}`);
  },

  updateStudent(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/students/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteStudent(id: string) {
    return apiData<{ deleted: boolean; userId: string }>(
      `/admin/students/${id}`,
      { method: 'DELETE' },
    );
  },

  addStudentEducation(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/students/${id}/education`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateStudentEducation(
    id: string,
    recordId: string,
    payload: Record<string, unknown>,
  ) {
    return apiData<Record<string, unknown>>(
      `/admin/students/${id}/education/${recordId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
  },

  deleteStudentEducation(id: string, recordId: string) {
    return apiData<Record<string, unknown>>(
      `/admin/students/${id}/education/${recordId}`,
      { method: 'DELETE' },
    );
  },

  upsertStudentPreferences(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(
      `/admin/students/${id}/preferences`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
    );
  },

  deleteStudentPreferences(id: string) {
    return apiData<{ deleted: boolean; id?: string }>(
      `/admin/students/${id}/preferences`,
      { method: 'DELETE' },
    );
  },

  addStudentExamination(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(
      `/admin/students/${id}/examinations`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  updateStudentExamination(
    id: string,
    recordId: string,
    payload: Record<string, unknown>,
  ) {
    return apiData<Record<string, unknown>>(
      `/admin/students/${id}/examinations/${recordId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
  },

  deleteStudentExamination(id: string, recordId: string) {
    return apiData<Record<string, unknown>>(
      `/admin/students/${id}/examinations/${recordId}`,
      { method: 'DELETE' },
    );
  },

  revokeStudentSession(id: string, sessionId: string) {
    return apiData<{ sessionId: string; status: string }>(
      `/admin/students/${id}/sessions/${sessionId}`,
      { method: 'DELETE' },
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

  getGeoDistricts(stateId: string) {
    return apiData<Array<{ id: string; name: string; stateId: string }>>(
      `/admin/geo/districts?stateId=${encodeURIComponent(stateId)}`,
    );
  },

  getGeoCities(params: { stateId?: string; districtId?: string; district?: string }) {
    const qs = new URLSearchParams();
    if (params.stateId) qs.set('stateId', params.stateId);
    if (params.districtId) qs.set('districtId', params.districtId);
    if (params.district) qs.set('district', params.district);
    return apiData<
      Array<{
        name: string;
        pincode: string | null;
        district: string | null;
        source: 'indiapost' | 'countriesnow';
      }>
    >(`/admin/geo/cities?${qs.toString()}`);
  },

  lookupGeoPincode(params: { city: string; state?: string; district?: string }) {
    const qs = new URLSearchParams();
    qs.set('city', params.city);
    if (params.state) qs.set('state', params.state);
    if (params.district) qs.set('district', params.district);
    return apiData<{
      pincode: string | null;
      district: string | null;
      state: string | null;
      postOffices: Array<{
        name: string;
        pincode: string;
        district: string;
        state: string;
      }>;
    }>(`/admin/geo/pincode?${qs.toString()}`);
  },

  autocompleteGeoAddress(params: {
    q: string;
    state?: string;
    district?: string;
    city?: string;
  }) {
    const qs = new URLSearchParams();
    qs.set('q', params.q);
    if (params.state) qs.set('state', params.state);
    if (params.district) qs.set('district', params.district);
    if (params.city) qs.set('city', params.city);
    return apiData<
      Array<{
        displayName: string;
        addressLine1: string;
        city: string | null;
        district: string | null;
        state: string | null;
        pincode: string | null;
        lat: number;
        lon: number;
      }>
    >(`/admin/geo/address-autocomplete?${qs.toString()}`);
  },

  getInstitutionLookups() {
    return apiData<{
      institutionTypes: Array<{ id: string; code: string; name: string }>;
      ownerships: Array<{ id: string; code: string; name: string }>;
      countries: Array<{ id: string; iso2: string; name: string }>;
      states: Array<{ id: string; code: string; name: string; countryId: string }>;
      districts: Array<{ id: string; name: string; stateId: string }>;
      authorities: Array<{ id: string; code: string; name: string; shortName?: string | null }>;
      universities: Array<{ id: string; name: string; shortName?: string | null; stateId?: string | null }>;
      academicSessions: Array<{ id: string; code: string; name: string; isCurrent: boolean }>;
      studyModes: Array<{ id: string; code: string; name: string }>;
      learningModes: Array<{ id: string; code: string; name: string }>;
      durations: Array<{ id: string; displayLabel: string; years?: number | null; months?: number | null }>;
      programmes: Array<{
        id: string;
        name: string;
        code: string;
        educationLevel?: { id: string; name: string } | null;
        stream?: { id: string; name: string } | null;
        discipline?: { id: string; name: string } | null;
        qualification?: { id: string; name: string; shortName?: string | null } | null;
      }>;
      institutions: Array<{
        id: string;
        canonicalName: string;
        shortName?: string | null;
        parentUniversityId?: string | null;
        publicationStatus: string;
        state?: { name: string } | null;
      }>;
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

  addInstitutionProgramme(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/institutions/${id}/programmes`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateInstitutionProgramme(id: string, offeringId: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/institutions/${id}/programmes/${offeringId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteInstitutionProgramme(id: string, offeringId: string) {
    return apiData<{ deleted: boolean }>(`/admin/institutions/${id}/programmes/${offeringId}`, {
      method: 'DELETE',
    });
  },

  addInstitutionAffiliation(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/institutions/${id}/affiliations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteInstitutionAffiliation(id: string, affiliationId: string) {
    return apiData<{ deleted: boolean }>(`/admin/institutions/${id}/affiliations/${affiliationId}`, {
      method: 'DELETE',
    });
  },

  addInstitutionAccreditation(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/institutions/${id}/accreditations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteInstitutionAccreditation(id: string, accreditationId: string) {
    return apiData<{ deleted: boolean }>(`/admin/institutions/${id}/accreditations/${accreditationId}`, {
      method: 'DELETE',
    });
  },

  addInstitutionRecognition(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/institutions/${id}/recognitions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteInstitutionRecognition(id: string, recognitionId: string) {
    return apiData<{ deleted: boolean }>(`/admin/institutions/${id}/recognitions/${recognitionId}`, {
      method: 'DELETE',
    });
  },

  addInstitutionFee(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/institutions/${id}/fees`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteInstitutionFee(id: string, feeId: string) {
    return apiData<{ deleted: boolean }>(`/admin/institutions/${id}/fees/${feeId}`, {
      method: 'DELETE',
    });
  },

  addInstitutionWebsite(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/institutions/${id}/websites`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteInstitutionWebsite(id: string, websiteId: string) {
    return apiData<{ deleted: boolean }>(`/admin/institutions/${id}/websites/${websiteId}`, {
      method: 'DELETE',
    });
  },

  manualVerifyInstitution(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/institutions/${id}/verify`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  addInstitutionRanking(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/institutions/${id}/rankings`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteInstitutionRanking(id: string, rankingId: string) {
    return apiData<{ deleted: boolean }>(`/admin/institutions/${id}/rankings/${rankingId}`, {
      method: 'DELETE',
    });
  },

  addInstitutionFacility(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/institutions/${id}/facilities`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteInstitutionFacility(id: string, facilityId: string) {
    return apiData<{ deleted: boolean }>(`/admin/institutions/${id}/facilities/${facilityId}`, {
      method: 'DELETE',
    });
  },

  addInstitutionPlacement(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/institutions/${id}/placements`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteInstitutionPlacement(id: string, placementId: string) {
    return apiData<{ deleted: boolean }>(`/admin/institutions/${id}/placements/${placementId}`, {
      method: 'DELETE',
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

  getUniversityDetail(id: string) {
    return apiData<Record<string, unknown>>(`/admin/universities/${id}`);
  },

  linkUniversityConstituent(id: string, institutionId: string) {
    return apiData<Record<string, unknown>>(`/admin/universities/${id}/constituents`, {
      method: 'POST',
      body: JSON.stringify({ institutionId }),
    });
  },

  unlinkUniversityConstituent(id: string, institutionId: string) {
    return apiData<{ unlinked: boolean }>(`/admin/universities/${id}/constituents/${institutionId}`, {
      method: 'DELETE',
    });
  },

  linkUniversityAffiliation(id: string, payload: Record<string, unknown>) {
    return apiData<Record<string, unknown>>(`/admin/universities/${id}/affiliations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  unlinkUniversityAffiliation(id: string, affiliationId: string) {
    return apiData<{ deleted: boolean }>(`/admin/universities/${id}/affiliations/${affiliationId}`, {
      method: 'DELETE',
    });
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
      fallbackUsed?: boolean;
      providerMessage?: string;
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
      qualifications: Array<{
        id: string;
        code: string;
        name: string;
        shortName?: string | null;
        educationLevelId: string;
        qualificationCategoryId?: string;
      }>;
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
    resource: 'cutoffs' | 'seat-matrices' | 'fee-structures' | 'cycles' | 'authorities',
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
    resource: 'cutoffs' | 'seat-matrices' | 'fee-structures' | 'cycles' | 'authorities',
    payload: Record<string, unknown>,
  ) {
    return apiData<Record<string, unknown>>(`/admin/admissions/${resource}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateAdmissionItem(
    resource: 'cutoffs' | 'seat-matrices' | 'fee-structures' | 'cycles' | 'authorities',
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
    const res = await fetch(`${getApiBaseUrl()}/admin/imports/ai/upload`, {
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

  // ── Phase 3: Academic Taxonomy & Programme Intelligence ──────────────────

  getAcademicAiStats() {
    return apiData<{
      educationLevels: number;
      streams: number;
      disciplines: number;
      qualifications: number;
      totalProgrammes: number;
      publishedProgrammes: number;
      pendingAiReview: number;
      unmappedOfferings: number;
      potentialDuplicates: number;
    }>('/admin/academics/ai/stats');
  },

  discoverProgrammeAi(payload: {
    programmeName: string;
    country?: string;
    officialUrl?: string;
    educationLevelId?: string;
    streamId?: string;
  }) {
    return apiData<Record<string, unknown>>(
      '/admin/academics/ai/discover-programme',
      { method: 'POST', body: JSON.stringify(payload) },
    );
  },

  bulkDiscoverProgrammesAi(payload: {
    educationLevelName: string;
    streamName: string;
    country?: string;
    maxCount?: number;
  }) {
    return apiData<Record<string, unknown>>(
      '/admin/academics/ai/bulk-discover',
      { method: 'POST', body: JSON.stringify(payload) },
    );
  },

  classifyProgrammeAi(payload: {
    programmeName: string;
    description?: string;
  }) {
    return apiData<Record<string, unknown>>('/admin/academics/ai/classify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getAcademicDataQuality() {
    return apiData<{
      totalChecked: number;
      issues: Array<{
        programmeId: string;
        code: string;
        name: string;
        missingFields: string[];
      }>;
    }>('/admin/academics/ai/data-quality');
  },

  scanAcademicDuplicates() {
    return apiData<{
      groups: Array<{
        normalizedName: string;
        programmes: Array<{ id: string; code: string; name: string }>;
      }>;
    }>('/admin/academics/ai/duplicates/scan', { method: 'POST' });
  },

  resolveAcademicDuplicate(payload: {
    primaryProgrammeId: string;
    duplicateProgrammeId: string;
    action: 'MERGE' | 'DISMISS';
  }) {
    return apiData<Record<string, unknown>>(
      '/admin/academics/ai/duplicates/resolve',
      { method: 'POST', body: JSON.stringify(payload) },
    );
  },

  listUnmappedOfferings() {
    return apiData<Array<Record<string, unknown>>>(
      '/admin/academics/ai/offering-mappings',
    );
  },

  resolveOfferingMappings(payload: {
    offeringId: string;
    programmeId: string;
  }) {
    return apiData<Record<string, unknown>>(
      '/admin/academics/ai/offering-mappings/resolve',
      { method: 'POST', body: JSON.stringify(payload) },
    );
  },

  getProgrammeAiDetails(id: string) {
    return apiData<Record<string, unknown>>(
      `/admin/academics/programmes/${id}/details`,
    );
  },

  runProgrammeAiAction(
    id: string,
    actionType:
      | 'ENRICH'
      | 'VERIFY'
      | 'ELIGIBILITY'
      | 'SPECIALIZATIONS'
      | 'PATHWAYS'
      | 'EXAMINATIONS',
  ) {
    return apiData<Record<string, unknown>>(
      `/admin/academics/ai/programmes/${id}/actions`,
      { method: 'POST', body: JSON.stringify({ actionType }) },
    );
  },

  listProgrammeEligibilities(programmeId: string) {
    return apiData<Array<Record<string, unknown>>>(
      `/admin/academics/programmes/${programmeId}/eligibilities`,
    );
  },

  createProgrammeEligibility(
    programmeId: string,
    payload: {
      entryQualificationLevelId: string;
      pathwayType: string;
      requiredStreamId?: string;
      minPercentage?: number;
      isLateralEntry?: boolean;
      isAlternativePathway?: boolean;
      notes?: string;
    },
  ) {
    return apiData<Record<string, unknown>>(
      `/admin/academics/programmes/${programmeId}/eligibilities`,
      { method: 'POST', body: JSON.stringify(payload) },
    );
  },

  listProgrammeExams(programmeId: string) {
    return apiData<Array<Record<string, unknown>>>(
      `/admin/academics/programmes/${programmeId}/examinations`,
    );
  },

  mapProgrammeExam(
    programmeId: string,
    payload: { examinationId: string; isMandatory?: boolean },
  ) {
    return apiData<Record<string, unknown>>(
      `/admin/academics/programmes/${programmeId}/examinations`,
      { method: 'POST', body: JSON.stringify(payload) },
    );
  },

  listProgrammePathways(programmeId: string) {
    return apiData<Array<Record<string, unknown>>>(
      `/admin/academics/programmes/${programmeId}/pathways`,
    );
  },

  createProgrammePathway(
    programmeId: string,
    payload: {
      pathwayName: string;
      targetProgrammeId?: string;
      targetEducationLevelId?: string;
      isLateralEntry?: boolean;
      description?: string;
    },
  ) {
    return apiData<Record<string, unknown>>(
      `/admin/academics/programmes/${programmeId}/pathways`,
      { method: 'POST', body: JSON.stringify(payload) },
    );
  },

  publishProgramme(programmeId: string) {
    return apiData<Record<string, unknown>>(
      `/admin/academics/programmes/${programmeId}/publish`,
      { method: 'POST' },
    );
  },

  unpublishProgramme(programmeId: string) {
    return apiData<Record<string, unknown>>(
      `/admin/academics/programmes/${programmeId}/unpublish`,
      { method: 'POST' },
    );
  },

  // ── Phase 4: Examination Intelligence ──────────────────────────────────

  getExaminationAiStats() {
    return apiData<{
      totalExaminations: number;
      activeExaminations: number;
      publishedExaminations: number;
      sessionsCount: number;
      schedulesCount: number;
      missingWebsiteCount: number;
      unverifiedCount: number;
    }>('/admin/examinations/ai/stats');
  },

  discoverExaminationAi(payload: {
    examinationName: string;
    country: string;
    state?: string;
    academicYear?: string;
    officialUrl?: string;
  }) {
    return apiData<Record<string, unknown>>('/admin/examinations/ai/discover', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  bulkDiscoverExaminationsAi(payload: {
    country: string;
    state?: string;
    categoryName?: string;
    academicYear?: string;
    maxCount?: number;
  }) {
    return apiData<Record<string, unknown>>(
      '/admin/examinations/ai/bulk-discover',
      { method: 'POST', body: JSON.stringify(payload) },
    );
  },

  getExaminationCalendar(examinationId?: string) {
    const qs = examinationId ? `?examinationId=${examinationId}` : '';
    return apiData<Array<Record<string, unknown>>>(
      `/admin/examinations/calendar${qs}`,
    );
  },

  getExaminationDataQuality() {
    return apiData<{
      totalChecked: number;
      issues: Array<{
        examinationId: string;
        code: string;
        name: string;
        missingFields: string[];
      }>;
    }>('/admin/examinations/ai/data-quality');
  },

  scanExaminationDuplicates() {
    return apiData<{
      groups: Array<{
        normalizedName: string;
        examinations: Array<{ id: string; code: string; name: string }>;
      }>;
    }>('/admin/examinations/ai/duplicates/scan', { method: 'POST' });
  },

  getExaminationDetail(id: string) {
    return apiData<Record<string, unknown>>(`/admin/examinations/${id}/detail`);
  },

  runExaminationAiAction(
    id: string,
    actionType: 'ENRICH' | 'VERIFY' | 'FETCH_UPDATES' | 'SYLLABUS',
  ) {
    return apiData<Record<string, unknown>>(
      `/admin/examinations/${id}/ai/action`,
      { method: 'POST', body: JSON.stringify({ actionType }) },
    );
  },

  publishExamination(id: string) {
    return apiData<Record<string, unknown>>(`/admin/examinations/${id}/publish`, {
      method: 'POST',
    });
  },

  unpublishExamination(id: string) {
    return apiData<Record<string, unknown>>(
      `/admin/examinations/${id}/unpublish`,
      { method: 'POST' },
    );
  },

  // ── Phase 5: Admissions & Cutoff Intelligence ──────────────────────────

  getAdmissionAiStats() {
    return apiData<{
      totalCutoffs: number;
      totalSeatMatrices: number;
      admissionAuthorities: number;
      activeCycles: number;
      counsellingRounds: number;
      feeStructures: number;
      pendingReviewRows: number;
    }>('/admin/admissions/ai/stats');
  },

  discoverAdmissionAi(payload: {
    examinationName: string;
    academicYear: string;
    country?: string;
    state?: string;
    importType?: string;
    officialUrl?: string;
  }) {
    return apiData<Record<string, unknown>>('/admin/admissions/ai/discover', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getAdmissionCutoffTrends(params?: {
    examinationId?: string;
    academicSessionId?: string;
  }) {
    const qs = new URLSearchParams();
    if (params?.examinationId) qs.set('examinationId', params.examinationId);
    if (params?.academicSessionId) {
      qs.set('academicSessionId', params.academicSessionId);
    }
    const query = qs.toString();
    return apiData<{
      observations: number;
      minClosingRank: number | null;
      maxClosingRank: number | null;
      medianClosingRank: number | null;
    }>(`/admin/admissions/analytics/cutoff-trends${query ? `?${query}` : ''}`);
  },

  getAdmissionDataCoverage() {
    return apiData<{
      cutoffsCount: number;
      seatMatricesCount: number;
      feeStructuresCount: number;
    }>('/admin/admissions/analytics/coverage');
  },

  getAdmissionDataQuality() {
    return apiData<{
      missingSourceCutoffs: number;
      zeroSeatMatrices: number;
      totalIssues: number;
    }>('/admin/admissions/ai/data-quality');
  },

  // ── Phase 6: Global AI Admin Assistant ─────────────────────────────────

  getAssistantCapabilities() {
    return apiData<{
      tools: Array<{
        name: string;
        description: string;
        module: string;
        riskLevel: number;
        requiresConfirmation: boolean;
      }>;
    }>('/admin/ai/assistant/capabilities');
  },

  sendAssistantMessage(payload: {
    message: string;
    conversationId?: string;
    context?: { module?: string; recordId?: string };
  }) {
    return apiData<{
      conversationId: string;
      mode: string;
      providerStatus: string;
      providerMessage?: string | null;
      reply: string;
      structuredData: Record<string, unknown> | null;
      confirmationRequired: {
        confirmationId: string;
        toolName: string;
        riskLevel: number;
        summary: string;
      } | null;
    }>('/admin/ai/assistant/messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  confirmAssistantAction(payload: {
    confirmationId: string;
    decision: 'APPROVE' | 'REJECT';
  }) {
    return apiData<{
      confirmationId: string;
      decision: string;
      status: string;
    }>('/admin/ai/assistant/confirmations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  listCounselors(params: Record<string, string | number | undefined>) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') {
        qs.set(k, String(v));
      }
    }
    const query = qs.toString();
    return apiPaginated<AdminCounselorItem>(
      `/admin/counselors${query ? `?${query}` : ''}`,
    );
  },

  createCounselor(payload: {
    fullName: string;
    mobileNumber: string;
    email: string;
    password: string;
  }) {
    return apiData<AdminCounselorItem>('/admin/counselors', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateCounselor(
    id: string,
    payload: {
      fullName?: string;
      mobileNumber?: string;
      email?: string;
    },
  ) {
    return apiData<AdminCounselorItem>(`/admin/counselors/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  resetCounselorPassword(
    id: string,
    payload: { password: string; revokeSessions?: boolean },
  ) {
    return apiData<{ userId: string; revokedSessions: number }>(
      `/admin/counselors/${id}/reset-password`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  suspendCounselor(id: string, reason: string) {
    return apiData<{
      userId: string;
      accountStatus: AccountStatus;
      revokedSessions: number;
    }>(`/admin/counselors/${id}/suspend`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  reactivateCounselor(id: string, reason?: string) {
    return apiData<{ userId: string; accountStatus: AccountStatus }>(
      `/admin/counselors/${id}/reactivate`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      },
    );
  },

  deactivateCounselor(id: string, reason?: string) {
    return apiData<{
      userId: string;
      accountStatus: AccountStatus;
      revokedSessions: number;
    }>(`/admin/counselors/${id}/deactivate`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  reassignCounselorStudents(
    id: string,
    payload: { targetCounselorUserId: string; reason?: string },
  ) {
    return apiData<{
      sourceCounselorUserId: string;
      targetCounselorUserId: string;
      reassignedCount: number;
    }>(`/admin/counselors/${id}/reassign-students`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  revokeCounselorSessions(id: string, reason?: string) {
    return apiData<{ userId: string; revokedSessions: number }>(
      `/admin/counselors/${id}/revoke-sessions`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      },
    );
  },

  deleteCounselor(id: string) {
    return apiData<{ userId: string; deleted: boolean }>(
      `/admin/counselors/${id}`,
      {
        method: 'DELETE',
      },
    );
  },

  listSubscriptionPackages() {
    return apiData<SubscriptionPackageItem[]>('/admin/subscriptions');
  },

  createSubscriptionPackage(payload: {
    name: string;
    durationMinutes: number;
    priceInRupees: number;
    descriptionPoints: string[];
    isPopular?: boolean;
    isActive?: boolean;
    sortOrder?: number;
  }) {
    return apiData<SubscriptionPackageItem>('/admin/subscriptions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateSubscriptionPackage(
    id: string,
    payload: {
      name?: string;
      durationMinutes?: number;
      priceInRupees?: number;
      descriptionPoints?: string[];
      isPopular?: boolean;
      isActive?: boolean;
      sortOrder?: number;
    },
  ) {
    return apiData<SubscriptionPackageItem>(`/admin/subscriptions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteSubscriptionPackage(id: string) {
    return apiData<{ id: string; deleted: boolean }>(
      `/admin/subscriptions/${id}`,
      {
        method: 'DELETE',
      },
    );
  },

  deleteEducationItem(basePath: string, id: string) {
    return apiData<{ id: string; deleted: boolean }>(`${basePath}/${id}`, {
      method: 'DELETE',
    });
  },

  bulkDeleteEducationItems(basePath: string, ids: string[]) {
    return apiData<{ deletedCount: number }>(`${basePath}/bulk-delete`, {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },
};
