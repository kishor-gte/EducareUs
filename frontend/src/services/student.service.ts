import { apiData } from '@/lib/api-client';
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
};
