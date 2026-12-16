import { createHash } from 'node:crypto';
import { type Schema } from '@google/genai';
import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { AppException, ErrorCode } from '../../common';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { GeminiProvider } from '../ai/providers/gemini.provider';
import { AiUsageService } from '../ai/services/ai-usage.service';
import {
  AI_DISCLAIMER,
  CAREER_ASSESSMENT_SCHEMA,
  CAREER_COMPARISON_SCHEMA,
  CAREER_GUIDANCE_SCHEMA,
  CAREER_PROFILE_EXPLORE_SCHEMA,
  CAREER_RECOMMENDATIONS_SCHEMA,
  CAREER_ROADMAP_SCHEMA,
  SEARCH_INTENT_SCHEMA,
  SYSTEM_RULES,
} from './careers.prompts';

export interface AiExecutionMeta {
  aiStatus: 'LIVE' | 'CACHED' | 'FALLBACK';
  model: string | null;
  fallbackReason?: string;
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

export interface CareerRecommendationItem {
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
}

export interface CareerRecommendationsOutput {
  summary: string;
  recommendations: CareerRecommendationItem[];
  learningPlan: string[];
  alternativeOptions: string[];
  disclaimer: string;
}

export interface CareerAssessmentOutput {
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

export interface CareerRoadmapStage {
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
}

export interface CareerRoadmapOutput {
  careerTitle: string;
  startingStage: string;
  summary: string;
  routes: Array<{
    routeName: string;
    routeSummary: string;
    stages: CareerRoadmapStage[];
  }>;
  higherEducationOptions: string[];
  alternativePathways: string[];
  disclaimer: string;
}

export interface CareerComparisonOutput {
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
}

export interface CareerProfileExploreOutput {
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

export interface SearchIntentOutput {
  interpretedIntent: string;
  keywords: string[];
  suggestedStreams: string[];
  suggestedRoles: Array<{
    title: string;
    slug: string;
    stream: string;
    summary: string;
  }>;
}

const RATE_LIMIT_WINDOW_SEC = 15 * 60;
const RATE_LIMIT_MAX_CALLS = 30;

@Injectable()
export class CareersAiService {
  private readonly logger = new Logger(CareersAiService.name);
  private readonly inFlight = new Map<string, Promise<unknown>>();

  constructor(
    private readonly gemini: GeminiProvider,
    private readonly aiUsage: AiUsageService,
    private readonly redis: RedisService,
  ) {}

  sanitizeUntrustedInput(input: string, maxLen = 1000): string {
    return input
      .replace(/<\/?USER_INPUT>/gi, '')
      .replace(/```[\s\S]*?```/g, (m) => m.slice(0, 200))
      .replace(/\p{Cc}/gu, ' ')
      .trim()
      .slice(0, maxLen);
  }

  private hashKey(prefix: string, payload: unknown): string {
    const digest = createHash('sha256')
      .update(JSON.stringify(payload))
      .digest('hex')
      .slice(0, 32);
    return `careers:ai:${prefix}:${digest}`;
  }

  private async getCached<T>(key: string): Promise<T | null> {
    try {
      const client = this.redis.getClient();
      if (client.status !== 'ready') return null;
      const raw = await client.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  private async setCached(
    key: string,
    value: unknown,
    ttlSec: number,
  ): Promise<void> {
    try {
      const client = this.redis.getClient();
      if (client.status !== 'ready') return;
      await client.set(key, JSON.stringify(value), 'EX', ttlSec);
    } catch {
      // Cache write failure is non-fatal
    }
  }

  private async enforceUserRateLimit(userId: string): Promise<void> {
    try {
      const client = this.redis.getClient();
      if (client.status !== 'ready') return;
      const key = `careers:rl:${userId}`;
      const count = await client.incr(key);
      if (count === 1) {
        await client.expire(key, RATE_LIMIT_WINDOW_SEC);
      }
      if (count > RATE_LIMIT_MAX_CALLS) {
        throw new AppException(
          'You have reached the temporary AI career guidance request limit. Please wait a few minutes or continue exploring verified database records.',
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            code: ErrorCode.RATE_LIMIT_EXCEEDED,
          },
        );
      }
    } catch (error) {
      if (error instanceof AppException) throw error;
    }
  }

  private async runDeduplicatedStructured<T>(params: {
    cacheKey?: string;
    cacheTtlSec?: number;
    dedupKey: string;
    operation: string;
    userId?: string;
    prompt: string;
    schema: Schema;
    temperature?: number;
    validate: (raw: unknown) => T;
    fallback: (reason: string) => T;
  }): Promise<{ data: T; meta: AiExecutionMeta }> {
    if (params.cacheKey) {
      const cached = await this.getCached<{ data: T; model: string | null }>(
        params.cacheKey,
      );
      if (cached) {
        return {
          data: cached.data,
          meta: { aiStatus: 'CACHED', model: cached.model },
        };
      }
    }

    if (!this.gemini.isConfigured()) {
      return {
        data: params.fallback(
          'Gemini AI is currently unconfigured or disabled.',
        ),
        meta: {
          aiStatus: 'FALLBACK',
          model: null,
          fallbackReason: 'Gemini AI provider is not active.',
        },
      };
    }

    if (params.userId) {
      await this.enforceUserRateLimit(params.userId);
    }

    const existing = this.inFlight.get(params.dedupKey) as
      Promise<{ data: T; meta: AiExecutionMeta }> | undefined;
    if (existing) {
      return existing;
    }

    const promise = (async (): Promise<{ data: T; meta: AiExecutionMeta }> => {
      try {
        const result = await Promise.race([
          this.gemini.extractStructured<unknown>({
            prompt: params.prompt,
            schema: params.schema,
            temperature: params.temperature,
          }),
          new Promise<never>((_, reject) =>
            setTimeout(
              () => reject(new Error('Gemini interactive request timed out')),
              18000,
            ),
          ),
        ]);

        const validated = params.validate(result.data);

        await this.aiUsage.recordUsage({
          operation: params.operation,
          model: result.model,
          status: 'SUCCESS',
          inputTokens: result.usage.inputTokens,
          outputTokens: result.usage.outputTokens,
          totalTokens: result.usage.totalTokens,
          latencyMs: result.usage.latencyMs,
          createdBy: params.userId ?? null,
        });

        if (params.cacheKey && params.cacheTtlSec) {
          await this.setCached(
            params.cacheKey,
            { data: validated, model: result.model },
            params.cacheTtlSec,
          );
        }

        return {
          data: validated,
          meta: { aiStatus: 'LIVE', model: result.model },
        };
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : 'AI provider error';
        const code =
          error instanceof AppException ? error.code : 'AI_EXECUTION_ERROR';

        await this.aiUsage.recordUsage({
          operation: params.operation,
          model: 'gemini',
          status: 'FAILED',
          errorCode: String(code),
          errorMessage: msg.slice(0, 500),
          createdBy: params.userId ?? null,
        });

        this.logger.warn(
          `Careers AI ${params.operation} fallback triggered: ${msg}`,
        );

        const friendlyReason =
          String(code) === String(ErrorCode.RATE_LIMIT_EXCEEDED)
            ? 'AI provider quota or rate limit temporarily reached. Showing verified guidance fallback.'
            : 'AI service is temporarily unavailable. Showing verified guidance fallback.';

        return {
          data: params.fallback(friendlyReason),
          meta: {
            aiStatus: 'FALLBACK',
            model: null,
            fallbackReason: friendlyReason,
          },
        };
      } finally {
        this.inFlight.delete(params.dedupKey);
      }
    })();

    this.inFlight.set(params.dedupKey, promise);
    return promise;
  }

  async generateCareerGuidance(params: {
    userId: string;
    question: string;
    history: Array<{ role: string; content: string }>;
    studentContext: Record<string, unknown>;
    verifiedDbContext: Record<string, unknown>;
    careerSlug?: string;
  }): Promise<{ data: CareerGuidanceOutput; meta: AiExecutionMeta }> {
    const cleanQuestion = this.sanitizeUntrustedInput(params.question, 1000);
    const historyBlock = params.history
      .slice(-6)
      .map(
        (m) =>
          `${m.role.toUpperCase()}: ${this.sanitizeUntrustedInput(m.content, 400)}`,
      )
      .join('\n');

    const prompt = `${SYSTEM_RULES}

Task: Respond to the student's message as a warm, insightful Indian Career Mentor.
- If the message is an education, course, exam, stream, skill, or career question (even a brief one), set isEducationalScope=true and provide a detailed, personalised, actionable response (2-3 clear paragraphs in "answer") plus relevant recommendedPathways, suggestedProgrammes, suggestedExams, skillsToDevelop, alternativeCareers, nextSteps, and officialSources.
- If the message is a greeting, casual remark, or unrelated to education/careers, set isEducationalScope=false, reply warmly and naturally in 1-2 sentences (do NOT repeat "Hello! I am EducareUs Career Intelligence..."), and invite them to ask about their stream, exams, or career goals; leave the arrays empty except 1-2 helpful nextSteps if appropriate.

Focus Career Slug (if any): ${params.careerSlug ?? 'General'}
Student Profile Context (JSON): ${JSON.stringify(params.studentContext)}
Verified Database Context (JSON): ${JSON.stringify(params.verifiedDbContext)}
Recent Conversation History:
${historyBlock || 'None'}

<USER_INPUT>
${cleanQuestion}
</USER_INPUT>

Return structured JSON matching the schema. Include "${AI_DISCLAIMER}" in disclaimer.`;

    return this.runDeduplicatedStructured<CareerGuidanceOutput>({
      dedupKey: `guidance:${params.userId}:${cleanQuestion.slice(0, 80)}`,
      operation: 'CAREER_AI_GUIDANCE',
      userId: params.userId,
      prompt,
      schema: CAREER_GUIDANCE_SCHEMA,
      temperature: 0.45,
      validate: (raw) => {
        const obj = raw as Partial<CareerGuidanceOutput>;
        if (!obj || typeof obj.answer !== 'string' || !obj.answer.trim()) {
          throw new Error('Invalid empty AI guidance response');
        }
        return {
          isEducationalScope: obj.isEducationalScope ?? true,
          answer: obj.answer.trim(),
          recommendedPathways: Array.isArray(obj.recommendedPathways)
            ? obj.recommendedPathways
            : [],
          suggestedProgrammes: Array.isArray(obj.suggestedProgrammes)
            ? obj.suggestedProgrammes
            : [],
          suggestedExams: Array.isArray(obj.suggestedExams)
            ? obj.suggestedExams
            : [],
          skillsToDevelop: Array.isArray(obj.skillsToDevelop)
            ? obj.skillsToDevelop
            : [],
          alternativeCareers: Array.isArray(obj.alternativeCareers)
            ? obj.alternativeCareers
            : [],
          nextSteps: Array.isArray(obj.nextSteps) ? obj.nextSteps : [],
          officialSources: Array.isArray(obj.officialSources)
            ? obj.officialSources.filter((s) => s?.name && s?.url)
            : [],
          disclaimer: obj.disclaimer || AI_DISCLAIMER,
        };
      },
      fallback: (reason) => ({
        isEducationalScope: true,
        answer: `${reason} You can still explore verified academic streams, education levels, courses, colleges, and entrance examinations across EducareUs, or connect with your assigned counsellor for personalised guidance.`,
        recommendedPathways: [
          'Review your current qualification stage in Education Pathways',
          'Shortlist verified programmes and entrance exams matching your stream',
        ],
        suggestedProgrammes: [],
        suggestedExams: [],
        skillsToDevelop: [],
        alternativeCareers: [],
        nextSteps: [
          'Browse Academic Streams and Education Levels on /careers',
          'Update your Student Profile preferences for tailored guidance',
          'Message your assigned counsellor in /student/messages',
        ],
        officialSources: [
          { name: 'National Career Service', url: 'https://www.ncs.gov.in/' },
          { name: 'SWAYAM', url: 'https://swayam.gov.in/' },
        ],
        disclaimer: AI_DISCLAIMER,
      }),
    });
  }

  async generateRecommendations(params: {
    userId: string;
    studentContext: Record<string, unknown>;
    verifiedDbContext: Record<string, unknown>;
  }): Promise<{ data: CareerRecommendationsOutput; meta: AiExecutionMeta }> {
    const prompt = `${SYSTEM_RULES}

Task: Generate personalised Indian career recommendations for this student based on their profile, academic history, examination records, and preferences.
Do NOT invent numerical match percentages.
Student Profile Context (JSON): ${JSON.stringify(params.studentContext)}
Verified Database Context (JSON): ${JSON.stringify(params.verifiedDbContext)}

Return 4-6 well-reasoned career recommendations with slug-safe lowercase kebab-case careerSlug, plus a practical learningPlan and alternativeOptions.`;

    return this.runDeduplicatedStructured<CareerRecommendationsOutput>({
      dedupKey: `reco:${params.userId}`,
      operation: 'CAREER_AI_RECOMMENDATIONS',
      userId: params.userId,
      prompt,
      schema: CAREER_RECOMMENDATIONS_SCHEMA,
      validate: (raw) => {
        const obj = raw as Partial<CareerRecommendationsOutput>;
        if (
          !obj ||
          !Array.isArray(obj.recommendations) ||
          obj.recommendations.length === 0
        ) {
          throw new Error('Invalid empty recommendations response');
        }
        return {
          summary:
            obj.summary ||
            'Personalised career recommendations based on your profile.',
          recommendations: obj.recommendations,
          learningPlan: Array.isArray(obj.learningPlan) ? obj.learningPlan : [],
          alternativeOptions: Array.isArray(obj.alternativeOptions)
            ? obj.alternativeOptions
            : [],
          disclaimer: obj.disclaimer || AI_DISCLAIMER,
        };
      },
      fallback: (reason) => ({
        summary: reason,
        recommendations: [],
        learningPlan: [
          'Complete your 7-step student profile so recommendations reflect your exact subjects and preferences.',
          'Explore Indian academic streams and programmes in the EducareUs directory.',
        ],
        alternativeOptions: [],
        disclaimer: AI_DISCLAIMER,
      }),
    });
  }

  async analyzeAssessment(params: {
    userId: string;
    answers: Record<string, unknown>;
    studentContext: Record<string, unknown>;
  }): Promise<{ data: CareerAssessmentOutput; meta: AiExecutionMeta }> {
    const prompt = `${SYSTEM_RULES}

Task: Analyze this student's exploratory career assessment responses alongside their existing profile context.
Important: Frame this strictly as exploratory educational guidance, NOT a psychological or aptitude diagnosis.
Student Profile Context (JSON): ${JSON.stringify(params.studentContext)}
<USER_INPUT>
Assessment Answers (JSON): ${JSON.stringify(params.answers)}
</USER_INPUT>

Return 4-6 relevant career areas with lowercase kebab-case careerSlug, explanation, suitablePathways, suggestedSkills, strengthsToDevelop, alternativePossibilities, and nextSteps.`;

    return this.runDeduplicatedStructured<CareerAssessmentOutput>({
      dedupKey: `assess:${params.userId}`,
      operation: 'CAREER_AI_ASSESSMENT',
      userId: params.userId,
      prompt,
      schema: CAREER_ASSESSMENT_SCHEMA,
      validate: (raw) => {
        const obj = raw as Partial<CareerAssessmentOutput>;
        if (
          !obj ||
          !Array.isArray(obj.careerAreas) ||
          obj.careerAreas.length === 0
        ) {
          throw new Error('Invalid assessment response');
        }
        return {
          summary: obj.summary || 'Exploratory career assessment summary.',
          careerAreas: obj.careerAreas,
          strengthsToDevelop: Array.isArray(obj.strengthsToDevelop)
            ? obj.strengthsToDevelop
            : [],
          alternativePossibilities: Array.isArray(obj.alternativePossibilities)
            ? obj.alternativePossibilities
            : [],
          nextSteps: Array.isArray(obj.nextSteps) ? obj.nextSteps : [],
          disclaimer:
            obj.disclaimer ||
            `Exploratory educational guidance only (not a psychological diagnosis). ${AI_DISCLAIMER}`,
        };
      },
      fallback: (reason) => ({
        summary: reason,
        careerAreas: [],
        strengthsToDevelop: ['Foundational communication', 'Problem solving'],
        alternativePossibilities: [
          'Explore interdisciplinary pathways across Science, Commerce, Arts, and Skill India.',
        ],
        nextSteps: [
          'Retry assessment analysis once AI quota is available.',
          'Browse streams and courses on EducareUs.',
        ],
        disclaimer: AI_DISCLAIMER,
      }),
    });
  }

  async generateRoadmap(params: {
    userId?: string;
    careerSlug: string;
    careerTitle: string;
    currentStage: string;
    preferredStream?: string;
    studentContext?: Record<string, unknown>;
  }): Promise<{ data: CareerRoadmapOutput; meta: AiExecutionMeta }> {
    const cleanTitle = this.sanitizeUntrustedInput(params.careerTitle, 180);
    const cleanStage = this.sanitizeUntrustedInput(params.currentStage, 120);
    const cacheKey = this.hashKey('roadmap', {
      slug: params.careerSlug,
      stage: cleanStage,
      stream: params.preferredStream ?? '',
    });

    const prompt = `${SYSTEM_RULES}

Task: Generate a detailed, realistic Indian educational & career roadmap for becoming a "${cleanTitle}" starting from "${cleanStage}"${params.preferredStream ? ` (preferred stream: ${params.preferredStream})` : ''}.
Student Context: ${JSON.stringify(params.studentContext ?? {})}
Include 1-2 distinct routes (e.g., Mainstream Degree Route and Alternative/Diploma/Lateral Route where applicable in India), each with ordered stages (stageOrder 1..N) covering prerequisites, Indian entrance exams, academic programmes, skills, certifications, and durationHint.`;

    return this.runDeduplicatedStructured<CareerRoadmapOutput>({
      cacheKey,
      cacheTtlSec: 12 * 3600,
      dedupKey: `roadmap:${params.careerSlug}:${cleanStage}`,
      operation: 'CAREER_AI_ROADMAP',
      userId: params.userId,
      prompt,
      schema: CAREER_ROADMAP_SCHEMA,
      validate: (raw) => {
        const obj = raw as Partial<CareerRoadmapOutput>;
        if (!obj || !Array.isArray(obj.routes) || obj.routes.length === 0) {
          throw new Error('Invalid roadmap response');
        }
        return {
          careerTitle: obj.careerTitle || cleanTitle,
          startingStage: obj.startingStage || cleanStage,
          summary: obj.summary || `Career roadmap for ${cleanTitle}`,
          routes: obj.routes,
          higherEducationOptions: Array.isArray(obj.higherEducationOptions)
            ? obj.higherEducationOptions
            : [],
          alternativePathways: Array.isArray(obj.alternativePathways)
            ? obj.alternativePathways
            : [],
          disclaimer: obj.disclaimer || AI_DISCLAIMER,
        };
      },
      fallback: (reason) => ({
        careerTitle: cleanTitle,
        startingStage: cleanStage,
        summary: reason,
        routes: [],
        higherEducationOptions: [],
        alternativePathways: [],
        disclaimer: AI_DISCLAIMER,
      }),
    });
  }

  async compareCareers(params: {
    userId?: string;
    careers: Array<{ slug: string; title: string; dbRecord?: unknown }>;
    studentContext?: Record<string, unknown>;
  }): Promise<{ data: CareerComparisonOutput; meta: AiExecutionMeta }> {
    const cacheKey = this.hashKey('compare', {
      slugs: params.careers.map((c) => c.slug).sort(),
      hasProfile: Boolean(
        params.studentContext && Object.keys(params.studentContext).length > 0,
      ),
    });

    const prompt = `${SYSTEM_RULES}

Task: Compare these Indian career pathways objectively: ${params.careers.map((c) => c.title).join(' vs ')}.
Verified DB records (if any): ${JSON.stringify(params.careers.map((c) => ({ slug: c.slug, title: c.title, db: c.dbRecord ?? null })))}
Student Profile Context: ${JSON.stringify(params.studentContext ?? {})}
Important: Do NOT claim one career is universally better. Do NOT invent salary ranges or demand statistics.`;

    return this.runDeduplicatedStructured<CareerComparisonOutput>({
      cacheKey,
      cacheTtlSec: 6 * 3600,
      dedupKey: `compare:${params.careers
        .map((c) => c.slug)
        .sort()
        .join('|')}`,
      operation: 'CAREER_AI_COMPARISON',
      userId: params.userId,
      prompt,
      schema: CAREER_COMPARISON_SCHEMA,
      validate: (raw) => {
        const obj = raw as Partial<CareerComparisonOutput>;
        if (!obj || !Array.isArray(obj.careers) || obj.careers.length < 2) {
          throw new Error('Invalid comparison response');
        }
        return {
          summary:
            obj.summary || 'Objective comparison of selected career pathways.',
          keyDifferences: Array.isArray(obj.keyDifferences)
            ? obj.keyDifferences
            : [],
          careers: obj.careers,
          alignmentNotes: obj.alignmentNotes || '',
          disclaimer: obj.disclaimer || AI_DISCLAIMER,
        };
      },
      fallback: (reason) => ({
        summary: reason,
        keyDifferences: [],
        careers: params.careers.map((c) => ({
          careerTitle: c.title,
          careerSlug: c.slug,
          educationalRequirements:
            'Check verified academic programmes in EducareUs.',
          relevantCourses: [],
          entranceExaminations: [],
          requiredSkills: [],
          professionalQualifications: [],
          employmentSectors: [],
          higherEducationOptions: [],
          responsibilities: 'Verified details pending dataset activation.',
          progression: 'Discuss progression with a career counsellor.',
        })),
        alignmentNotes: '',
        disclaimer: AI_DISCLAIMER,
      }),
    });
  }

  async exploreCareerProfile(params: {
    slug: string;
    titleHint: string;
  }): Promise<{ data: CareerProfileExploreOutput; meta: AiExecutionMeta }> {
    const cleanTitle = this.sanitizeUntrustedInput(params.titleHint, 180);
    const cacheKey = this.hashKey('profile', { slug: params.slug });

    const prompt = `${SYSTEM_RULES}

Task: Provide an accurate, structured exploratory career profile for "${cleanTitle}" in the Indian education & employment ecosystem.
Do NOT invent salary numbers, job counts, or fake certifications.`;

    return this.runDeduplicatedStructured<CareerProfileExploreOutput>({
      cacheKey,
      cacheTtlSec: 24 * 3600,
      dedupKey: `explore:${params.slug}`,
      operation: 'CAREER_AI_PROFILE_EXPLORE',
      prompt,
      schema: CAREER_PROFILE_EXPLORE_SCHEMA,
      validate: (raw) => {
        const obj = raw as Partial<CareerProfileExploreOutput>;
        if (!obj || !obj.overview) {
          throw new Error('Invalid career profile response');
        }
        return {
          careerTitle: obj.careerTitle || cleanTitle,
          categoryName: obj.categoryName || 'Career Pathway',
          overview: obj.overview,
          responsibilities: Array.isArray(obj.responsibilities)
            ? obj.responsibilities
            : [],
          educationalRequirements: Array.isArray(obj.educationalRequirements)
            ? obj.educationalRequirements
            : [],
          relevantProgrammes: Array.isArray(obj.relevantProgrammes)
            ? obj.relevantProgrammes
            : [],
          entranceExaminations: Array.isArray(obj.entranceExaminations)
            ? obj.entranceExaminations
            : [],
          requiredSkills: Array.isArray(obj.requiredSkills)
            ? obj.requiredSkills
            : [],
          professionalCertifications: Array.isArray(
            obj.professionalCertifications,
          )
            ? obj.professionalCertifications
            : [],
          employmentSectors: Array.isArray(obj.employmentSectors)
            ? obj.employmentSectors
            : [],
          higherEducationOpportunities: Array.isArray(
            obj.higherEducationOpportunities,
          )
            ? obj.higherEducationOpportunities
            : [],
          careerProgression: Array.isArray(obj.careerProgression)
            ? obj.careerProgression
            : [],
          alternativeCareers: Array.isArray(obj.alternativeCareers)
            ? obj.alternativeCareers
            : [],
          officialPortals: Array.isArray(obj.officialPortals)
            ? obj.officialPortals
            : [],
          disclaimer: obj.disclaimer || AI_DISCLAIMER,
        };
      },
      fallback: (reason) => ({
        careerTitle: cleanTitle,
        categoryName: 'Exploratory Pathway',
        overview: reason,
        responsibilities: [],
        educationalRequirements: [],
        relevantProgrammes: [],
        entranceExaminations: [],
        requiredSkills: [],
        professionalCertifications: [],
        employmentSectors: [],
        higherEducationOpportunities: [],
        careerProgression: [],
        alternativeCareers: [],
        officialPortals: [
          { name: 'National Career Service', url: 'https://www.ncs.gov.in/' },
        ],
        disclaimer: AI_DISCLAIMER,
      }),
    });
  }

  async interpretSearchIntent(params: {
    query: string;
    availableStreams: string[];
  }): Promise<{ data: SearchIntentOutput; meta: AiExecutionMeta }> {
    const cleanQuery = this.sanitizeUntrustedInput(params.query, 200);
    const cacheKey = this.hashKey('search-intent', {
      q: cleanQuery.toLowerCase(),
    });

    const prompt = `${SYSTEM_RULES}

Task: Interpret the student's career search query and suggest relevant Indian career roles and matching streams from this list: ${params.availableStreams.join(', ')}.
<USER_INPUT>
${cleanQuery}
</USER_INPUT>
Return 3-6 relevant career roles with lowercase kebab-case slug, title, stream, and a 1-sentence summary.`;

    return this.runDeduplicatedStructured<SearchIntentOutput>({
      cacheKey,
      cacheTtlSec: 12 * 3600,
      dedupKey: `search:${cleanQuery.toLowerCase()}`,
      operation: 'CAREER_AI_SEARCH_INTENT',
      prompt,
      schema: SEARCH_INTENT_SCHEMA,
      validate: (raw) => {
        const obj = raw as Partial<SearchIntentOutput>;
        return {
          interpretedIntent: obj?.interpretedIntent || cleanQuery,
          keywords: Array.isArray(obj?.keywords) ? obj.keywords : [cleanQuery],
          suggestedStreams: Array.isArray(obj?.suggestedStreams)
            ? obj.suggestedStreams
            : [],
          suggestedRoles: Array.isArray(obj?.suggestedRoles)
            ? obj.suggestedRoles
            : [],
        };
      },
      fallback: () => ({
        interpretedIntent: cleanQuery,
        keywords: cleanQuery.split(/\s+/).filter(Boolean),
        suggestedStreams: [],
        suggestedRoles: [],
      }),
    });
  }
}
