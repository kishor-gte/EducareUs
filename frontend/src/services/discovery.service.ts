import { apiData } from '@/lib/api-client';

export interface DiscoveryFilterOptions {
  states: Array<{ id: string; code: string; name: string }>;
  institutionTypes: Array<{ id: string; code: string; name: string }>;
  ownerships: Array<{ id: string; code: string; name: string }>;
  streams: Array<{ id: string; code: string; name: string }>;
  studyModes: Array<{ id: string; code: string; name: string }>;
  educationLevels: Array<{ id: string; code: string; name: string }>;
  regulatoryAuthorities?: Array<{ id: string; code: string; name: string }>;
  universities?: Array<{ id: string; name: string; shortName?: string | null }>;
  disciplines?: Array<{ id: string; code: string; name: string }>;
  qualifications?: Array<{ id: string; code: string; name: string }>;
  examinationCategories?: Array<{ id: string; code: string; name: string }>;
  examinationAuthorities?: Array<{
    id: string;
    code: string;
    name: string;
    shortName?: string | null;
  }>;
  academicSessions?: Array<{ id: string; code: string; name: string }>;
  admissionAuthorities?: Array<{
    id: string;
    code: string;
    name: string;
    shortName?: string | null;
  }>;
  admissionQuotas?: Array<{
    id: string;
    code: string;
    name: string;
    scope: string;
  }>;
  reservationCategories?: Array<{ id: string; code: string; name: string }>;
}

export interface PublicAdmissionItem {
  id: string;
  cycleCode: string;
  cycleName: string;
  academicSession?: { id: string; name: string } | null;
  authority?: {
    id: string;
    name: string;
    shortName?: string | null;
    websiteUrl?: string | null;
  } | null;
  state?: { id: string; name: string } | null;
  counsellingSchemes?: Array<{
    id: string;
    schemeCode: string;
    schemeName: string;
    officialUrl?: string | null;
    rounds?: Array<{
      id: string;
      roundNumber: number;
      roundName: string;
      roundType: string;
      startDate?: string | null;
      endDate?: string | null;
    }>;
  }>;
  seatMatrices?: Array<{
    id: string;
    totalApprovedSeats: number;
    offering?: {
      id: string;
      institution?: {
        id: string;
        canonicalName: string;
        slug: string;
      } | null;
      programme?: {
        id: string;
        name: string;
        slug?: string | null;
        code: string;
      } | null;
    } | null;
  }>;
}

export interface PublicCutoffItem {
  id: string;
  cutoffType: string;
  openingRank?: number | null;
  closingRank?: number | null;
  openingScore?: number | string | null;
  closingScore?: number | string | null;
  cutoffPercentage?: number | string | null;
  sourceUrl?: string | null;
  academicSession?: { id: string; name: string } | null;
  examination?: {
    id: string;
    code: string;
    slug?: string | null;
    name: string;
    shortName?: string | null;
  } | null;
  counsellingRound?: {
    id: string;
    roundNumber: number;
    roundName: string;
  } | null;
  quota?: { id: string; code: string; name: string } | null;
  reservationCategory?: { id: string; code: string; name: string } | null;
  offering?: {
    id: string;
    institution?: {
      id: string;
      canonicalName: string;
      shortName?: string | null;
      slug: string;
      state?: { id: string; name: string } | null;
    } | null;
    programme?: {
      id: string;
      code: string;
      slug?: string | null;
      name: string;
      shortName?: string | null;
    } | null;
  } | null;
}

export interface PublicCutoffTrendItem {
  session: string;
  cutoffType: string;
  sampleSize: number;
  minClosingRank: number | null;
  medianClosingRank: number | null;
  maxClosingRank: number | null;
}

export interface PublicExaminationItem {
  id: string;
  code: string;
  slug: string;
  name: string;
  shortName?: string | null;
  examPurpose?: string | null;
  scopeLevel?: string | null;
  officialUrl?: string | null;
  description?: string | null;
  state?: { id: string; name: string } | null;
  category?: { id: string; name: string } | null;
  authority?: { id: string; name: string; shortName?: string | null } | null;
  sessions?: Array<{
    id: string;
    sessionLabel: string;
    schedules?: Array<{
      id: string;
      eventType: string;
      eventName: string;
      startDate?: string | null;
      endDate?: string | null;
      isTentative: boolean;
    }>;
  }>;
}

export interface PublicExamCalendarEvent {
  id: string;
  eventType: string;
  eventName: string;
  startDate?: string | null;
  endDate?: string | null;
  isTentative: boolean;
  notes?: string | null;
  examSession: {
    id: string;
    sessionLabel: string;
    academicSession?: { id: string; name: string } | null;
    examination: {
      id: string;
      code: string;
      slug: string;
      name: string;
      shortName?: string | null;
      officialUrl?: string | null;
      category?: { id: string; name: string } | null;
      authority?: { id: string; name: string; shortName?: string | null } | null;
    };
  };
}

export interface PublicInstitutionItem {
  id: string;
  canonicalName: string;
  shortName?: string | null;
  slug: string;
  establishedYear?: number | null;
  description?: string | null;
  isInstituteOfNationalImportance: boolean;
  isOpenEducation?: boolean;
  isOnlineEducation?: boolean;
  verificationStatus: string;
  publicationStatus: string;
  institutionType?: { id: string; code: string; name: string } | null;
  ownership?: { id: string; code: string; name: string } | null;
  state?: { id: string; name: string } | null;
  district?: { id: string; name: string } | null;
  parentUniversity?: { id: string; name: string } | null;
  websites?: Array<{ url: string; isPrimary: boolean }>;
  media?: Array<{ url: string; mediaType?: string | null }>;
  accreditations?: Array<{
    id: string;
    gradeOrRating?: string | null;
    authority?: { code: string; name: string } | null;
  }>;
  approvals?: Array<{
    id: string;
    authority?: { code: string; name: string } | null;
  }>;
  rankings?: Array<{
    id: string;
    rank?: number | null;
    rankingYear?: number | null;
    rankingOrganisation?: string | null;
  }>;
  programmeOfferings?: Array<{
    id: string;
    programme?: {
      id: string;
      name: string;
      educationLevel?: { id: string; name: string } | null;
      stream?: { id: string; name: string } | null;
    } | null;
  }>;
  _count?: { programmeOfferings: number };
}

export interface PublicUniversityItem {
  id: string;
  name: string;
  shortName?: string | null;
  slug: string;
  universityType?: string | null;
  universityCategory?: string | null;
  establishedYear?: number | null;
  websiteUrl?: string | null;
  state?: { id: string; name: string } | null;
}

export interface PublicUniversityDetail extends PublicUniversityItem {
  aisheCode?: string | null;
  ugcId?: string | null;
  district?: { id: string; name: string } | null;
  ownedInstitutions?: Array<{
    id: string;
    canonicalName: string;
    shortName?: string | null;
    slug: string;
    institutionType?: { name: string } | null;
    state?: { name: string } | null;
    district?: { name: string } | null;
  }>;
  affiliations?: Array<{
    affiliationType: string;
    institution: {
      id: string;
      canonicalName: string;
      shortName?: string | null;
      slug: string;
      institutionType?: { name: string } | null;
      state?: { name: string } | null;
      district?: { name: string } | null;
    };
  }>;
}

export const discoveryService = {
  getFilterOptions() {
    return apiData<DiscoveryFilterOptions>('/public/filters');
  },

  listDistricts(stateId: string) {
    return apiData<Array<{ id: string; name: string; stateId: string }>>(
      `/public/districts?stateId=${encodeURIComponent(stateId)}`,
    );
  },

  listInstitutions(params: Record<string, string | number | undefined>) {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') sp.set(k, String(v));
    });
    const qs = sp.toString();
    return apiData<{
      items: PublicInstitutionItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/public/institutions${qs ? `?${qs}` : ''}`);
  },

  getInstitutionBySlug(slug: string) {
    return apiData<Record<string, unknown>>(
      `/public/institutions/${encodeURIComponent(slug)}`,
    );
  },

  listUniversities(
    search?: string,
    stateId?: string,
    universityCategory?: string,
  ) {
    const sp = new URLSearchParams();
    if (search) sp.set('search', search);
    if (stateId) sp.set('stateId', stateId);
    if (universityCategory) sp.set('universityCategory', universityCategory);
    const qs = sp.toString();
    return apiData<PublicUniversityItem[]>(
      `/public/universities${qs ? `?${qs}` : ''}`,
    );
  },

  getUniversityBySlug(slug: string) {
    return apiData<PublicUniversityDetail>(
      `/public/universities/${encodeURIComponent(slug)}`,
    );
  },

  listProgrammes(params: {
    search?: string;
    educationLevelId?: string;
    level?: string;
    streamId?: string;
    disciplineId?: string;
    qualificationId?: string;
    studyModeId?: string;
    page?: number;
    limit?: number;
  }) {
    const sp = new URLSearchParams();
    if (params.search) sp.set('search', params.search);
    if (params.educationLevelId)
      sp.set('educationLevelId', params.educationLevelId);
    if (params.level) sp.set('level', params.level);
    if (params.streamId) sp.set('streamId', params.streamId);
    if (params.disciplineId) sp.set('disciplineId', params.disciplineId);
    if (params.qualificationId)
      sp.set('qualificationId', params.qualificationId);
    if (params.studyModeId) sp.set('studyModeId', params.studyModeId);
    if (params.page) sp.set('page', String(params.page));
    if (params.limit) sp.set('limit', String(params.limit));
    const qs = sp.toString();
    return apiData<{
      items: Array<{
        id: string;
        code: string;
        slug?: string | null;
        name: string;
        shortName?: string | null;
        description?: string | null;
        educationLevel?: { id: string; code?: string; name: string } | null;
        qualification?: { id: string; name: string } | null;
        stream?: { id: string; name: string } | null;
        discipline?: { id: string; name: string } | null;
        branch?: { id: string; name: string } | null;
        specialisation?: { id: string; name: string } | null;
        _count?: { offerings: number };
      }>;
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/public/programmes${qs ? `?${qs}` : ''}`);
  },

  getProgrammeBySlug(slug: string) {
    return apiData<Record<string, unknown>>(
      `/public/programmes/${encodeURIComponent(slug)}`,
    );
  },

  listExaminations(params: {
    search?: string;
    categoryId?: string;
    authorityId?: string;
    scopeLevel?: string;
    stateId?: string;
    competitiveOnly?: boolean;
    sort?: string;
    page?: number;
    limit?: number;
  }) {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') sp.set(k, String(v));
    });
    const qs = sp.toString();
    return apiData<{
      items: PublicExaminationItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/public/examinations${qs ? `?${qs}` : ''}`);
  },

  getExaminationBySlug(slug: string) {
    return apiData<Record<string, unknown>>(
      `/public/examinations/${encodeURIComponent(slug)}`,
    );
  },

  listExamCalendar(params: {
    month?: string;
    eventType?: string;
    examinationId?: string;
    examinationIds?: string;
    categoryId?: string;
  }) {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') sp.set(k, String(v));
    });
    const qs = sp.toString();
    return apiData<PublicExamCalendarEvent[]>(
      `/public/exam-calendar${qs ? `?${qs}` : ''}`,
    );
  },

  listAdmissions(params: {
    search?: string;
    academicSessionId?: string;
    authorityId?: string;
    stateId?: string;
    sort?: string;
    page?: number;
    limit?: number;
  }) {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') sp.set(k, String(v));
    });
    const qs = sp.toString();
    return apiData<{
      items: PublicAdmissionItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/public/admissions${qs ? `?${qs}` : ''}`);
  },

  listCutoffs(params: {
    search?: string;
    examinationId?: string;
    academicSessionId?: string;
    institutionId?: string;
    programmeId?: string;
    quotaId?: string;
    reservationCategoryId?: string;
    cutoffType?: string;
    sort?: string;
    page?: number;
    limit?: number;
  }) {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') sp.set(k, String(v));
    });
    const qs = sp.toString();
    return apiData<{
      items: PublicCutoffItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/public/cutoffs${qs ? `?${qs}` : ''}`);
  },

  getCutoffTrends(params: {
    examinationId?: string;
    programmeId?: string;
    quotaId?: string;
    reservationCategoryId?: string;
    institutionId?: string;
  }) {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') sp.set(k, String(v));
    });
    const qs = sp.toString();
    return apiData<PublicCutoffTrendItem[]>(
      `/public/cutoffs/trends${qs ? `?${qs}` : ''}`,
    );
  },

  listStreams() {
    return apiData<
      Array<{
        id: string;
        code: string;
        name: string;
        slug: string;
        description?: string | null;
        _count?: { programmes: number; disciplines: number };
      }>
    >('/public/streams');
  },

  getStreamBySlug(slug: string, params?: { page?: number; limit?: number }) {
    const sp = new URLSearchParams();
    if (params?.page) sp.set('page', String(params.page));
    if (params?.limit) sp.set('limit', String(params.limit));
    const qs = sp.toString();
    return apiData<{
      id: string;
      code: string;
      name: string;
      slug: string;
      description?: string | null;
      programmes: Array<{
        id: string;
        code: string;
        slug: string;
        name: string;
        shortName?: string | null;
        educationLevel?: { id: string; name: string } | null;
        qualification?: { id: string; name: string } | null;
        discipline?: { id: string; name: string } | null;
      }>;
      programmesTotal: number;
      programmesPage: number;
      programmesLimit: number;
      programmesTotalPages: number;
      disciplines: Array<{
        discipline: { id: string; code: string; name: string; slug: string };
      }>;
    }>(`/public/streams/${encodeURIComponent(slug)}${qs ? `?${qs}` : ''}`);
  },

  listUpdates() {
    return apiData<{
      examSchedules: Array<{
        id: string;
        eventType: string;
        eventName: string;
        startDate?: string | null;
        endDate?: string | null;
        isTentative: boolean;
        notes?: string | null;
        updatedAt: string;
        examSession: {
          sessionLabel: string;
          examination: {
            id: string;
            name: string;
            shortName?: string | null;
            slug: string;
            officialUrl?: string | null;
          };
        };
      }>;
      admissionCycles: Array<{
        id: string;
        cycleCode: string;
        cycleName: string;
        updatedAt: string;
        academicSession?: { name: string } | null;
        authority?: {
          name: string;
          shortName?: string | null;
          websiteUrl?: string | null;
        } | null;
        state?: { name: string } | null;
      }>;
    }>('/public/updates');
  },
};
