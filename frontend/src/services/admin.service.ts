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
};
