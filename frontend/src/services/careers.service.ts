import { apiData } from '@/lib/api-client';

export interface OfficialPortalRef {
  id: string;
  name: string;
  shortName: string;
  category: string;
  url: string;
  description: string;
}

export interface CareersOverview {
  counts: {
    careers: number;
    categories: number;
    streams: number;
    educationLevels: number;
    entryQualificationLevels: number;
    skills: number;
    certifications: number;
    programmes: number;
    examinations: number;
    institutions: number;
    universities: number;
    internships: number;
  };
  categories: Array<{
    id: string;
    code: string;
    name: string;
    slug: string;
    description?: string | null;
    _count: { careerRoles: number };
  }>;
  streams: Array<{ id: string; code: string; name: string; slug: string }>;
  educationLevels: Array<{ id: string; code: string; name: string }>;
  entryQualificationLevels: Array<{ id: string; code: string; name: string }>;
  skills: Array<{
    id: string;
    code: string;
    name: string;
    slug: string;
    skillType: string;
  }>;
  certifications: Array<{
    id: string;
    code: string;
    name: string;
    shortName?: string | null;
    issuingBody: string;
    officialUrl?: string | null;
    description?: string | null;
  }>;
  internships: Array<{
    id: string;
    title: string;
    sector?: string | null;
    isMandatory: boolean;
    typicalDurationWeeks?: number | null;
    institution?: { canonicalName: string; slug: string } | null;
    programme?: { name: string; slug: string } | null;
  }>;
  officialPortals: OfficialPortalRef[];
}

export interface CareerListItem {
  id: string;
  code: string;
  title: string;
  slug: string;
  summary?: string | null;
  isVerifiedRecord: boolean;
  category: { id: string; name: string; slug: string };
  pathways?: Array<{
    id: string;
    pathwayTitle: string;
    typicalTimeline?: string | null;
    entryQualificationLevel?: { id: string; name: string } | null;
  }>;
  programmeMappings?: Array<{
    programme: {
      id: string;
      name: string;
      slug: string;
      stream?: { id: string; name: string; slug: string } | null;
    };
  }>;
}

export interface CareerListResponse {
  items: CareerListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  aiSearchIntent: {
    interpretedIntent: string;
    keywords: string[];
    suggestedStreams: string[];
    suggestedRoles: Array<{
      title: string;
      slug: string;
      stream: string;
      summary: string;
    }>;
    aiStatus: string;
  } | null;
}

export interface AiMeta {
  aiStatus: 'LIVE' | 'CACHED' | 'FALLBACK';
  model: string | null;
  fallbackReason?: string;
}

export interface CareerExploratoryProfile {
  careerTitle: string;
  categoryName: string;
  overview: string;
  responsibilities: string[];
  educationalRequirements: string[];
  relevantProgrammes: string[];
  entranceExaminations: string[];
  requiredSkills: string[];
  professionalCertifications: string[];
  employmentSectors: string[];
  higherEducationOpportunities: string[];
  careerProgression: string[];
  alternativeCareers: string[];
  officialPortals: Array<{ name: string; url: string }>;
  disclaimer: string;
}

export interface CareerDetailResponse {
  isVerifiedRecord: boolean;
  isAiExploratory: boolean;
  aiMeta?: AiMeta;
  career: {
    id: string | null;
    slug: string;
    title: string;
    summary?: string | null;
    category?: { name: string; slug?: string } | null;
    pathways: Array<{
      id: string;
      pathwayTitle: string;
      typicalTimeline?: string | null;
      description: string;
      entryQualificationLevel?: { name: string } | null;
    }>;
  };
  relatedProgrammes: Array<{
    id: string;
    name: string;
    slug: string;
    code: string;
    stream?: string | null;
    educationLevel?: string | null;
    relevanceLevel?: string;
  }>;
  relatedExaminations: Array<{
    id: string;
    name: string;
    slug: string;
    code: string;
  }>;
  relatedInstitutions: Array<{
    id: string;
    canonicalName: string;
    slug: string;
    state?: string | null;
    university?: { id: string; name: string; slug: string } | null;
  }>;
  skills: Array<{
    id: string;
    name: string;
    slug: string;
    skillType: string;
    isCore?: boolean;
  }>;
  officialPortals: OfficialPortalRef[];
  aiExploratoryProfile: CareerExploratoryProfile | null;
}

export interface CareerGuidanceOutput {
  isEducationalScope: boolean;
  answer: string;
  recommendedPathways: string[];
  suggestedProgrammes: string[];
  suggestedExams: string[];
  skillsToDevelop: string[];
  alternativeCareers: string[];
  nextSteps: string[];
  officialSources: Array<{ name: string; url: string }>;
  disclaimer: string;
}

export interface CareerRoadmapData {
  careerTitle: string;
  startingStage: string;
  summary: string;
  routes: Array<{
    routeName: string;
    routeSummary: string;
    stages: Array<{
      stageOrder: number;
      phase: string;
      title: string;
      description: string;
      prerequisites: string[];
      exams: string[];
      programmes: string[];
      skills: string[];
      certifications: string[];
      durationHint: string;
    }>;
  }>;
  higherEducationOptions: string[];
  alternativePathways: string[];
  disclaimer: string;
}

export interface SavedCareerItem {
  id: string;
  careerRoleId?: string | null;
  careerSlug: string;
  careerTitle: string;
  categoryName?: string | null;
  isVerifiedRecord: boolean;
  notes?: string | null;
  savedAt: string;
}

export interface SavedRoadmapItem {
  id: string;
  careerSlug: string;
  careerTitle: string;
  currentStage: string;
  roadmapJson: CareerRoadmapData;
  model?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type CareerActionTaskStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'SKIPPED';

export interface CareerActionTask {
  id: string;
  title: string;
  category: string;
  description?: string | null;
  status: CareerActionTaskStatus;
  targetDate?: string | null;
  sortOrder: number;
  completedAt?: string | null;
}

export interface CareerActionPlan {
  id: string;
  roadmapId?: string | null;
  careerSlug: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  tasks: CareerActionTask[];
}

export interface CareerRecommendationsData {
  summary: string;
  recommendations: Array<{
    careerTitle: string;
    careerSlug: string;
    streamName: string;
    whySuitable: string;
    educationRequirements: string;
    eligiblePathways: string[];
    suggestedExams: string[];
    skillsToDevelop: string[];
    certificationsToExplore: string[];
    eligibilityConsiderations: string;
    nextSteps: string[];
  }>;
  learningPlan: string[];
  alternativeOptions: string[];
  disclaimer: string;
}

export interface CareerAssessmentData {
  summary: string;
  careerAreas: Array<{
    careerTitle: string;
    careerSlug: string;
    streamName: string;
    explanation: string;
    suitablePathways: string[];
    suggestedSkills: string[];
  }>;
  strengthsToDevelop: string[];
  alternativePossibilities: string[];
  nextSteps: string[];
  disclaimer: string;
}

export interface CareerComparisonResponse {
  careersCompared: Array<{
    slug: string;
    title: string;
    isVerifiedRecord: boolean;
  }>;
  comparison: {
    summary: string;
    keyDifferences: Array<{ dimension: string; comparisonNote: string }>;
    careers: Array<{
      careerTitle: string;
      careerSlug: string;
      educationalRequirements: string;
      relevantCourses: string[];
      entranceExaminations: string[];
      requiredSkills: string[];
      professionalQualifications: string[];
      employmentSectors: string[];
      higherEducationOptions: string[];
      responsibilities: string;
      progression: string;
    }>;
    alignmentNotes: string;
    disclaimer: string;
  };
  aiMeta: AiMeta;
}

export const careersService = {
  getOverview() {
    return apiData<CareersOverview>('/careers/overview');
  },

  listCareers(params: {
    search?: string;
    categoryId?: string;
    streamId?: string;
    educationLevelId?: string;
    entryQualificationLevelId?: string;
    skillId?: string;
    page?: number;
    limit?: number;
  }) {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        sp.set(k, String(v));
      }
    });
    const qs = sp.toString();
    return apiData<CareerListResponse>(`/careers${qs ? `?${qs}` : ''}`);
  },

  getCareerBySlug(slug: string, title?: string) {
    const qs = title ? `?title=${encodeURIComponent(title)}` : '';
    return apiData<CareerDetailResponse>(
      `/careers/${encodeURIComponent(slug)}${qs}`,
    );
  },

  getCareerRoadmapPublic(slug: string, stage?: string) {
    const qs = stage ? `?stage=${encodeURIComponent(stage)}` : '';
    return apiData<{
      isVerifiedRecord: boolean;
      careerSlug: string;
      careerTitle: string;
      roadmap: CareerRoadmapData;
      aiMeta: AiMeta;
    }>(`/careers/${encodeURIComponent(slug)}/roadmap${qs}`);
  },

  getCareerOpportunities(slug: string) {
    return apiData<{
      careerSlug: string;
      verifiedInternships: CareersOverview['internships'];
      officialPortals: OfficialPortalRef[];
      notice: string | null;
    }>(`/careers/${encodeURIComponent(slug)}/opportunities`);
  },

  compareCareers(payload: {
    careerSlugs: string[];
    careerTitles?: string[];
  }) {
    return apiData<CareerComparisonResponse>('/careers/compare', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Student-authenticated endpoints
  askGuidance(payload: {
    question: string;
    conversationId?: string;
    careerSlug?: string;
  }) {
    return apiData<{
      conversationId: string;
      guidance: CareerGuidanceOutput;
      aiMeta: AiMeta;
    }>('/student/careers/ai/guidance', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  listConversations() {
    return apiData<
      Array<{
        id: string;
        title: string;
        careerSlug?: string | null;
        updatedAt: string;
        messages: Array<{ content: string; role: string; createdAt: string }>;
      }>
    >('/student/careers/ai/conversations');
  },

  getConversation(id: string) {
    return apiData<{
      id: string;
      title: string;
      messages: Array<{
        id: string;
        role: string;
        content: string;
        structuredJson?: CareerGuidanceOutput | null;
        isAiGenerated: boolean;
        createdAt: string;
      }>;
    }>(`/student/careers/ai/conversations/${id}`);
  },

  deleteConversation(id: string) {
    return apiData<{ deleted: boolean }>(
      `/student/careers/ai/conversations/${id}`,
      { method: 'DELETE' },
    );
  },

  getRecommendations() {
    return apiData<{
      recommendation: {
        id: string;
        recommendationJson: CareerRecommendationsData;
        model?: string | null;
        createdAt: string;
      } | null;
      isStale: boolean;
      profileCompletionPercentage: number;
    }>('/student/careers/ai/recommendations');
  },

  generateRecommendations(forceRegenerate = false) {
    return apiData<{
      recommendation: {
        id: string;
        recommendationJson: CareerRecommendationsData;
        model?: string | null;
        createdAt: string;
      };
      isStale: boolean;
      profileCompletionPercentage: number;
      aiMeta: AiMeta;
    }>('/student/careers/ai/recommendations', {
      method: 'POST',
      body: JSON.stringify({ forceRegenerate }),
    });
  },

  getLatestAssessment() {
    return apiData<{
      assessment: {
        id: string;
        answersJson: Record<string, unknown>;
        resultJson: CareerAssessmentData;
        createdAt: string;
      } | null;
    }>('/student/careers/assessment');
  },

  submitAssessment(payload: {
    interests: string[];
    preferredSubjects: string[];
    strengths: string[];
    preferredActivities: string[];
    workStyle: string;
    educationGoal: string;
    additionalNotes?: string;
  }) {
    return apiData<{
      assessment: {
        id: string;
        resultJson: CareerAssessmentData;
        createdAt: string;
      };
      aiMeta: AiMeta;
    }>('/student/careers/assessment', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  generateAndSaveRoadmap(payload: {
    careerSlug: string;
    careerTitle: string;
    currentStage?: string;
    preferredStream?: string;
    save?: boolean;
  }) {
    return apiData<{
      roadmap: SavedRoadmapItem | null;
      roadmapData: CareerRoadmapData;
      aiMeta: AiMeta;
    }>('/student/careers/ai/roadmap', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  listRoadmaps() {
    return apiData<SavedRoadmapItem[]>('/student/careers/roadmaps');
  },

  deleteRoadmap(id: string) {
    return apiData<{ deleted: boolean }>(`/student/careers/roadmaps/${id}`, {
      method: 'DELETE',
    });
  },

  listSavedCareers() {
    return apiData<SavedCareerItem[]>('/student/careers/saved');
  },

  saveCareer(payload: {
    careerSlug: string;
    careerTitle: string;
    categoryName?: string;
    notes?: string;
  }) {
    return apiData<SavedCareerItem>('/student/careers/saved', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  unsaveCareer(slugOrId: string) {
    return apiData<{ deleted: boolean }>(
      `/student/careers/saved/${encodeURIComponent(slugOrId)}`,
      { method: 'DELETE' },
    );
  },

  listActionPlans() {
    return apiData<CareerActionPlan[]>('/student/careers/action-plans');
  },

  createActionPlan(payload: {
    roadmapId?: string;
    careerSlug: string;
    title: string;
    tasks: Array<{
      title: string;
      category: string;
      description?: string;
      targetDate?: string;
    }>;
  }) {
    return apiData<CareerActionPlan>('/student/careers/action-plans', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateActionTask(
    planId: string,
    taskId: string,
    payload: { status?: CareerActionTaskStatus; targetDate?: string | null },
  ) {
    return apiData<CareerActionTask>(
      `/student/careers/action-plans/${planId}/tasks/${taskId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    );
  },

  deleteActionPlan(planId: string) {
    return apiData<{ deleted: boolean }>(
      `/student/careers/action-plans/${planId}`,
      { method: 'DELETE' },
    );
  },

  requestCounselorGuidance(payload: {
    careerSlug: string;
    careerTitle: string;
    shareRoadmapId?: string;
    shareRecommendationId?: string;
    message?: string;
    consentConfirmed: boolean;
  }) {
    return apiData<{
      counselor: {
        counselorUserId: string;
        fullName: string;
        email: string | null;
        mobileNumber: string | null;
      };
      redirectUrl: string;
    }>('/student/careers/counselor-guidance', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
