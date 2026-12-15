import { apiData, apiPaginated } from '@/lib/api-client';

export type ComparisonMode =
  | 'INSTITUTION'
  | 'UNIVERSITY'
  | 'PROGRAMME'
  | 'PROGRAMME_OFFERING';

export type CellStatus =
  | 'AVAILABLE'
  | 'NOT_AVAILABLE'
  | 'NOT_APPLICABLE'
  | 'NOT_COMPARABLE'
  | 'AWAITING_VERIFICATION'
  | 'UNAVAILABLE';

export type CellHighlight =
  | 'LOWER_FEE'
  | 'SHORTER_DURATION'
  | 'HIGHER_PLACEMENT'
  | 'MORE_COMPETITIVE_RANK';

export interface ComparisonCell {
  display: string;
  status: CellStatus;
  numericValue?: number | null;
  comparableGroupKey?: string | null;
  highlight?: CellHighlight | null;
  highlightReason?: string | null;
  sourceUrl?: string | null;
  note?: string | null;
}

export interface ComparisonRow {
  key: string;
  label: string;
  hint?: string;
  cells: ComparisonCell[];
  isIdentical: boolean;
  hasDifference: boolean;
}

export interface ComparisonSection {
  id: string;
  title: string;
  description?: string;
  rows: ComparisonRow[];
}

export interface ComparisonEntityHeader {
  id: string;
  mode: ComparisonMode;
  availability: 'AVAILABLE' | 'UNAVAILABLE';
  title: string;
  shortTitle: string | null;
  subtitle: string | null;
  slug: string | null;
  detailUrl: string | null;
  badges: string[];
}

export interface ComparisonContextParams {
  academicSessionId?: string;
  programmeId?: string;
  examinationId?: string;
  quotaId?: string;
  reservationCategoryId?: string;
  counsellingRoundId?: string;
  feePeriod?: 'ALL' | 'ANNUAL' | 'TOTAL';
}

export interface ComparisonPayload {
  mode: ComparisonMode;
  minItems: number;
  maxItems: number;
  entities: ComparisonEntityHeader[];
  availableFilters: {
    academicSessions: Array<{ id: string; name: string }>;
    examinations: Array<{ id: string; name: string }>;
    quotas: Array<{ id: string; name: string }>;
    reservationCategories: Array<{ id: string; name: string }>;
    counsellingRounds: Array<{ id: string; name: string }>;
    programmes: Array<{ id: string; name: string }>;
  };
  appliedContext: ComparisonContextParams;
  sections: ComparisonSection[];
}

export interface PublicOfferingChoice {
  id: string;
  totalIntake?: number | null;
  institution: {
    id: string;
    canonicalName: string;
    shortName?: string | null;
    slug: string;
    state?: { name: string } | null;
  };
  programme: {
    id: string;
    name: string;
    shortName?: string | null;
    educationLevel?: { name: string } | null;
    stream?: { name: string } | null;
  };
  studyMode: { name: string };
  academicSession: { name: string };
}

export interface SavedComparisonSummary {
  id: string;
  name: string;
  mode: ComparisonMode;
  context: Record<string, unknown>;
  itemCount: number;
  entityIds: string[];
  items: Array<{
    entityId: string;
    label: string;
    availability: 'AVAILABLE' | 'UNAVAILABLE';
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface SavedComparisonDetail {
  id: string;
  name: string;
  mode: ComparisonMode;
  entityIds: string[];
  context: ComparisonContextParams & { showDifferencesOnly?: boolean };
  createdAt: string;
  updatedAt: string;
  comparison: ComparisonPayload | null;
}

export const comparisonService = {
  comparePublic(
    payload: ComparisonContextParams & {
      mode: ComparisonMode;
      entityIds: string[];
    },
  ) {
    return apiData<ComparisonPayload>('/public/compare', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  searchOfferings(params: {
    search?: string;
    institutionId?: string;
    programmeId?: string;
    educationLevelId?: string;
    streamId?: string;
    studyModeId?: string;
    page?: number;
    limit?: number;
  }) {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') sp.set(k, String(v));
    });
    const qs = sp.toString();
    return apiPaginated<PublicOfferingChoice>(
      `/public/compare/offerings${qs ? `?${qs}` : ''}`,
    );
  },

  getSavedCount() {
    return apiData<{ total: number }>('/students/me/comparisons/count');
  },

  listSaved() {
    return apiData<SavedComparisonSummary[]>('/students/me/comparisons');
  },

  getSaved(id: string) {
    return apiData<SavedComparisonDetail>(`/students/me/comparisons/${id}`);
  },

  createSaved(payload: {
    name: string;
    mode: ComparisonMode;
    entityIds: string[];
    context?: Record<string, unknown>;
  }) {
    return apiData<{
      id: string;
      name: string;
      mode: ComparisonMode;
      entityIds: string[];
    }>('/students/me/comparisons', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateSaved(
    id: string,
    payload: {
      name?: string;
      entityIds?: string[];
      context?: Record<string, unknown>;
    },
  ) {
    return apiData<{
      id: string;
      name: string;
      mode: ComparisonMode;
      entityIds: string[];
    }>(`/students/me/comparisons/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteSaved(id: string) {
    return apiData<{ removed: boolean; id: string }>(
      `/students/me/comparisons/${id}`,
      { method: 'DELETE' },
    );
  },
};
