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

  getProfileDraft() {
    return apiData<{
      lastStep: number;
      noEntranceExamsYet: boolean;
      noPreviousAcademicRecords: boolean;
      lastSavedAt: string | null;
      data: Record<string, unknown>;
    } | null>('/students/me/profile-draft');
  },

  saveProfileDraft(payload: {
    lastStep?: number;
    noEntranceExamsYet?: boolean;
    noPreviousAcademicRecords?: boolean;
    data?: Record<string, unknown>;
  }) {
    return apiData<{
      lastStep: number;
      noEntranceExamsYet: boolean;
      noPreviousAcademicRecords: boolean;
      lastSavedAt: string | null;
      data: Record<string, unknown>;
    }>('/students/me/profile-draft', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  completeProfile() {
    return apiData<ProfileCompletionReport>('/students/me/complete-profile', {
      method: 'POST',
    });
  },

  listCountries() {
    return apiData<Array<{ id: string; iso2: string; name: string }>>(
      '/students/me/master-data/countries',
    );
  },

  listStates(countryId?: string) {
    const q = countryId ? `?countryId=${encodeURIComponent(countryId)}` : '';
    return apiData<
      Array<{ id: string; code: string; name: string; countryId: string }>
    >(`/students/me/master-data/states${q}`);
  },

  listDistricts(stateId?: string) {
    const q = stateId ? `?stateId=${encodeURIComponent(stateId)}` : '';
    return apiData<Array<{ id: string; name: string; stateId: string }>>(
      `/students/me/master-data/districts${q}`,
    );
  },

  listSubDistricts(districtId?: string) {
    const q = districtId ? `?districtId=${encodeURIComponent(districtId)}` : '';
    return apiData<Array<{ id: string; name: string; districtId: string }>>(
      `/students/me/master-data/sub-districts${q}`,
    );
  },

  listCities(districtId?: string) {
    const q = districtId ? `?districtId=${encodeURIComponent(districtId)}` : '';
    return apiData<Array<{ id: string; name: string; districtId: string }>>(
      `/students/me/master-data/cities${q}`,
    );
  },

  listEducationLevels() {
    return apiData<Array<{ id: string; code: string; name: string }>>(
      '/students/me/master-data/education-levels',
    );
  },

  listQualifications(educationLevelId?: string) {
    const q = educationLevelId
      ? `?educationLevelId=${encodeURIComponent(educationLevelId)}`
      : '';
    return apiData<
      Array<{
        id: string;
        code: string;
        name: string;
        educationLevelId: string;
      }>
    >(`/students/me/master-data/qualifications${q}`);
  },

  listStreams() {
    return apiData<Array<{ id: string; code: string; name: string }>>(
      '/students/me/master-data/streams',
    );
  },

  listExaminationsMaster(categoryId?: string) {
    const q = categoryId ? `?categoryId=${encodeURIComponent(categoryId)}` : '';
    return apiData<
      Array<{
        id: string;
        code: string;
        name: string;
        shortName?: string | null;
        categoryId?: string | null;
      }>
    >(`/students/me/master-data/examinations${q}`);
  },

  listExaminationCategories() {
    return apiData<
      Array<{
        id: string;
        code: string;
        name: string;
        sortOrder: number;
      }>
    >('/students/me/master-data/examination-categories');
  },

  async uploadProfilePhoto(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/v1/students/me/profile-photo', {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });
    const json = (await res.json()) as {
      data?: { profileImageUrl: string };
      message?: string;
    };
    if (!res.ok) {
      throw new Error(json.message ?? 'Image upload failed. Please try again.');
    }
    return json.data!;
  },

  removeProfilePhoto() {
    return apiData<{ removed: boolean }>('/students/me/profile-photo', {
      method: 'DELETE',
    });
  },

  requestMobileChangeOtp(mobileNumber: string) {
    return apiData<{ sent: boolean; expiresInSeconds: number }>(
      '/students/me/contact/mobile/request-otp',
      {
        method: 'POST',
        body: JSON.stringify({ mobileNumber }),
      },
    );
  },

  verifyMobileChangeOtp(mobileNumber: string, otp: string) {
    return apiData<Record<string, unknown>>(
      '/students/me/contact/mobile/verify',
      {
        method: 'POST',
        body: JSON.stringify({ mobileNumber, otp }),
      },
    );
  },

  requestEmailChangeOtp(email: string) {
    return apiData<{ sent: boolean; expiresInSeconds: number }>(
      '/students/me/contact/email/request-otp',
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      },
    );
  },

  verifyEmailChangeOtp(email: string, otp: string) {
    return apiData<Record<string, unknown>>(
      '/students/me/contact/email/verify',
      {
        method: 'POST',
        body: JSON.stringify({ email, otp }),
      },
    );
  },
};
