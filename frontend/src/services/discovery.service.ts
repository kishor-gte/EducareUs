import { apiData } from '@/lib/api-client';

export interface DiscoveryFilterOptions {
  states: Array<{ id: string; code: string; name: string }>;
  institutionTypes: Array<{ id: string; code: string; name: string }>;
  ownerships: Array<{ id: string; code: string; name: string }>;
  streams: Array<{ id: string; code: string; name: string }>;
  studyModes: Array<{ id: string; code: string; name: string }>;
  educationLevels: Array<{ id: string; code: string; name: string }>;
}

export interface PublicInstitutionItem {
  id: string;
  canonicalName: string;
  shortName?: string | null;
  slug: string;
  establishedYear?: number | null;
  description?: string | null;
  isInstituteOfNationalImportance: boolean;
  verificationStatus: string;
  publicationStatus: string;
  institutionType?: { id: string; code: string; name: string } | null;
  ownership?: { id: string; code: string; name: string } | null;
  state?: { id: string; name: string } | null;
  district?: { id: string; name: string } | null;
  parentUniversity?: { id: string; name: string } | null;
  websites?: Array<{ url: string; isPrimary: boolean }>;
  accreditations?: Array<{
    id: string;
    gradeOrRating?: string | null;
    authority?: { code: string; name: string } | null;
  }>;
  programmeOfferings?: Array<{
    id: string;
    programme?: { id: string; name: string } | null;
  }>;
}

export interface PublicUniversityItem {
  id: string;
  name: string;
  shortName?: string | null;
  slug: string;
  universityType?: string | null;
  establishedYear?: number | null;
  websiteUrl?: string | null;
  state?: { id: string; name: string } | null;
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

  listUniversities(search?: string, stateId?: string) {
    const sp = new URLSearchParams();
    if (search) sp.set('search', search);
    if (stateId) sp.set('stateId', stateId);
    const qs = sp.toString();
    return apiData<PublicUniversityItem[]>(
      `/public/universities${qs ? `?${qs}` : ''}`,
    );
  },

  listProgrammes(params: {
    search?: string;
    educationLevelId?: string;
    streamId?: string;
  }) {
    const sp = new URLSearchParams();
    if (params.search) sp.set('search', params.search);
    if (params.educationLevelId)
      sp.set('educationLevelId', params.educationLevelId);
    if (params.streamId) sp.set('streamId', params.streamId);
    const qs = sp.toString();
    return apiData<
      Array<{
        id: string;
        code: string;
        name: string;
        shortName?: string | null;
        educationLevel?: { id: string; name: string } | null;
        qualification?: { id: string; name: string } | null;
        stream?: { id: string; name: string } | null;
        discipline?: { id: string; name: string } | null;
      }>
    >(`/public/programmes${qs ? `?${qs}` : ''}`);
  },

  listExaminations(params: { search?: string; categoryId?: string }) {
    const sp = new URLSearchParams();
    if (params.search) sp.set('search', params.search);
    if (params.categoryId) sp.set('categoryId', params.categoryId);
    const qs = sp.toString();
    return apiData<
      Array<{
        id: string;
        code: string;
        name: string;
        shortName?: string | null;
        officialWebsite?: string | null;
        category?: { id: string; name: string } | null;
        authority?: { id: string; name: string } | null;
      }>
    >(`/public/examinations${qs ? `?${qs}` : ''}`);
  },
};
