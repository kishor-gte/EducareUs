import { apiData, apiPaginated } from '@/lib/api-client';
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

  getAcademicLookups() {
    return apiData<{
      educationLevels: Array<{ id: string; code: string; name: string }>;
      streams: Array<{ id: string; code: string; name: string }>;
      disciplines: Array<{ id: string; code: string; name: string }>;
      qualifications: Array<{ id: string; code: string; name: string; educationLevelId: string }>;
    }>('/admin/academics/lookups');
  },

  listAcademicItems(
    resource: 'levels' | 'streams' | 'disciplines' | 'programmes',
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
    resource: 'levels' | 'streams' | 'disciplines' | 'programmes',
    payload: Record<string, unknown>,
  ) {
    return apiData<Record<string, unknown>>(`/admin/academics/${resource}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateAcademicItem(
    resource: 'levels' | 'streams' | 'disciplines' | 'programmes',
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
};
