import { Injectable, Logger } from '@nestjs/common';
import { Type, type Schema } from '@google/genai';
import { createHash } from 'node:crypto';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { RedisService } from '../../../infrastructure/redis/redis.service';
import {
  GeminiProvider,
  type GroundedSourceChunk,
} from '../../ai/providers/gemini.provider';
import { UrlSecurityService } from '../../ai/services/url-security.service';
import { type CreatePredictionDto } from '../dto/predictors.dto';
import {
  COUNSELLING_AUTHORITIES,
  EXAMINATIONS_REGISTRY,
  OFFICIAL_PORTALS_BY_CATEGORY,
  PREDICTOR_CACHE_TTLS,
  SUPPORTED_PROGRAMMES_REGISTRY,
} from '../predictors.constants';
import {
  AdmissionSourceVerificationService,
  type CandidateCutoffRecord,
  type VerifiedSourceRecord,
} from './admission-source-verification.service';
import { type EligibilityCheckResult } from './predictor-eligibility.service';

export interface ResearchDatasetResult {
  records: CandidateCutoffRecord[];
  sources: VerifiedSourceRecord[];
  dbRecordCount: number;
  aiRecordCount: number;
  rejectedAiCount: number;
  geminiUsed: boolean;
  fallbackUsed: boolean;
  cacheHit: boolean;
  dataFreshnessAt: Date;
  researchNote: string | null;
}

const CUTOFF_EXTRACTION_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    records: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          institutionName: { type: Type.STRING },
          city: { type: Type.STRING, nullable: true },
          state: { type: Type.STRING, nullable: true },
          institutionType: { type: Type.STRING, nullable: true },
          ownershipType: { type: Type.STRING, nullable: true },
          specialization: { type: Type.STRING, nullable: true },
          counsellingAuthority: { type: Type.STRING, nullable: true },
          counsellingRound: { type: Type.STRING, nullable: true },
          quota: { type: Type.STRING, nullable: true },
          category: { type: Type.STRING, nullable: true },
          rankType: { type: Type.STRING, nullable: true },
          admissionYear: { type: Type.INTEGER },
          openingRank: { type: Type.INTEGER, nullable: true },
          closingRank: { type: Type.INTEGER, nullable: true },
          openingScore: { type: Type.NUMBER, nullable: true },
          closingScore: { type: Type.NUMBER, nullable: true },
          cutoffPercentile: { type: Type.NUMBER, nullable: true },
          annualTuitionFee: { type: Type.NUMBER, nullable: true },
          seatIntake: { type: Type.INTEGER, nullable: true },
          sourceUrl: { type: Type.STRING },
          sourceTitle: { type: Type.STRING, nullable: true },
          publicationDate: { type: Type.STRING, nullable: true },
        },
        required: ['institutionName', 'admissionYear', 'sourceUrl'],
      },
    },
  },
  required: ['records'],
};

@Injectable()
export class AdmissionDataResearchService {
  private readonly logger = new Logger(AdmissionDataResearchService.name);
  private readonly inFlightResearch = new Map<
    string,
    Promise<ResearchDatasetResult>
  >();

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly gemini: GeminiProvider,
    private readonly sourceVerification: AdmissionSourceVerificationService,
    private readonly urlSecurity: UrlSecurityService,
  ) {}

  async gatherAdmissionData(
    dto: CreatePredictionDto,
    eligibility: EligibilityCheckResult,
  ): Promise<ResearchDatasetResult> {
    const cacheKey = this.buildResearchCacheKey(dto, eligibility);

    // 1. Check Redis cache first
    try {
      const cached = await this.redis.get('predictor-research', cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as ResearchDatasetResult;
        return {
          ...parsed,
          cacheHit: true,
          dataFreshnessAt: new Date(parsed.dataFreshnessAt),
        };
      }
    } catch (err) {
      this.logger.warn(
        `Redis read failed for predictor research: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    // 2. Deduplicate simultaneous identical research requests
    const existingFlight = this.inFlightResearch.get(cacheKey);
    if (existingFlight) {
      return existingFlight;
    }

    const promise = this.executeResearchPipeline(
      dto,
      eligibility,
      cacheKey,
    ).finally(() => {
      this.inFlightResearch.delete(cacheKey);
    });
    this.inFlightResearch.set(cacheKey, promise);
    return promise;
  }

  private async executeResearchPipeline(
    dto: CreatePredictionDto,
    eligibility: EligibilityCheckResult,
    cacheKey: string,
  ): Promise<ResearchDatasetResult> {
    const dbRecords = await this.fetchVerifiedDatabaseRecords(dto, eligibility);

    let aiRecords: CandidateCutoffRecord[] = [];
    let verifiedSources: VerifiedSourceRecord[] = [];
    let rejectedAiCount = 0;
    let geminiUsed = false;
    let fallbackUsed = false;
    let researchNote: string | null = null;

    // Trigger Gemini Google Search grounding when DB has < 5 institutions for these filters
    if (dbRecords.length < 5 && this.gemini.isConfigured()) {
      try {
        const grounded = await this.runGeminiGroundedResearch(dto, eligibility);
        geminiUsed = true;
        aiRecords = grounded.accepted;
        verifiedSources = grounded.verifiedSources;
        rejectedAiCount = grounded.rejectedCount;
        if (aiRecords.length === 0 && dbRecords.length === 0) {
          researchNote =
            'Google Search grounding did not return verified official cutoff figures matching your exact filters.';
        }
      } catch (err) {
        fallbackUsed = true;
        const msg =
          err instanceof Error ? err.message : 'Gemini research error';
        this.logger.warn(`Gemini grounded research fallback triggered: ${msg}`);
        researchNote =
          dbRecords.length > 0
            ? `Live AI research unavailable (${msg}). Using verified historical database records.`
            : `Live AI research unavailable (${msg}) and no verified historical database records matched these filters.`;
      }
    } else if (dbRecords.length === 0 && !this.gemini.isConfigured()) {
      fallbackUsed = true;
      researchNote =
        'Gemini AI grounding is disabled and no verified historical cutoff records exist in the database for these filters.';
    }

    const mergedRecords = [...dbRecords, ...aiRecords];
    const result: ResearchDatasetResult = {
      records: mergedRecords,
      sources: verifiedSources,
      dbRecordCount: dbRecords.length,
      aiRecordCount: aiRecords.length,
      rejectedAiCount,
      geminiUsed,
      fallbackUsed,
      cacheHit: false,
      dataFreshnessAt: new Date(),
      researchNote,
    };

    // Cache non-empty or DB-backed datasets in Redis
    if (mergedRecords.length > 0) {
      const ttl =
        aiRecords.length > 0
          ? PREDICTOR_CACHE_TTLS.LATEST_RESEARCH_SEC
          : PREDICTOR_CACHE_TTLS.HISTORICAL_DATA_SEC;
      try {
        await this.redis.set(
          'predictor-research',
          cacheKey,
          JSON.stringify(result),
          ttl,
        );
      } catch (err) {
        this.logger.warn(
          `Redis write failed for predictor research: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    return result;
  }

  private async fetchVerifiedDatabaseRecords(
    dto: CreatePredictionDto,
    eligibility: EligibilityCheckResult,
  ): Promise<CandidateCutoffRecord[]> {
    const programme = SUPPORTED_PROGRAMMES_REGISTRY[dto.programmeCode];
    const targetYears = [
      dto.admissionYear,
      dto.admissionYear - 1,
      dto.admissionYear - 2,
      dto.admissionYear - 3,
    ];

    const cutoffs = await this.prisma.historicalCutoff.findMany({
      where: {
        academicSession: {
          startYear: { in: targetYears },
        },
        offering: {
          isActive: true,
          publicationStatus: 'PUBLISHED',
          institution: {
            isActive: true,
            publicationStatus: 'PUBLISHED',
          },
          programme: {
            OR: [
              { code: { equals: dto.programmeCode, mode: 'insensitive' } },
              {
                shortName: { equals: programme.shortName, mode: 'insensitive' },
              },
            ],
          },
        },
      },
      include: {
        academicSession: { select: { startYear: true } },
        examination: {
          select: {
            code: true,
            rankType: { select: { code: true } },
          },
        },
        counsellingRound: {
          select: {
            roundName: true,
            counsellingScheme: {
              select: {
                admissionCycle: {
                  select: {
                    authority: { select: { code: true, name: true } },
                  },
                },
              },
            },
          },
        },
        quota: { select: { code: true, name: true } },
        reservationCategory: { select: { code: true, name: true } },
        offering: {
          include: {
            programme: {
              select: {
                code: true,
                name: true,
                specialisation: { select: { name: true } },
              },
            },
            institution: {
              select: {
                id: true,
                canonicalName: true,
                state: { select: { name: true } },
                district: { select: { name: true } },
                institutionType: { select: { name: true } },
                ownership: { select: { name: true } },
              },
            },
            feeStructures: {
              take: 1,
              orderBy: { createdAt: 'desc' },
              select: { totalAnnualAmount: true },
            },
            seatMatrices: {
              take: 1,
              orderBy: { createdAt: 'desc' },
              select: { totalApprovedSeats: true },
            },
          },
        },
      },
      take: 250,
    });

    return cutoffs
      .filter((c) => {
        if (
          c.examination?.code &&
          c.examination.code.toUpperCase() !== dto.examinationCode.toUpperCase()
        ) {
          return false;
        }
        if (
          eligibility.resolvedCategory &&
          c.reservationCategory?.code &&
          c.reservationCategory.code.toUpperCase() !==
            eligibility.resolvedCategory.toUpperCase()
        ) {
          return false;
        }
        return true;
      })
      .map((c) => ({
        institutionId: c.offering.institution.id,
        institutionName: c.offering.institution.canonicalName,
        city: c.offering.institution.district?.name ?? null,
        state: c.offering.institution.state?.name ?? null,
        institutionType: c.offering.institution.institutionType?.name ?? null,
        ownershipType: c.offering.institution.ownership?.name ?? null,
        programmeCode: dto.programmeCode,
        programmeName: c.offering.programme.name,
        specialization: c.offering.programme.specialisation?.name ?? null,
        examinationCode: dto.examinationCode,
        counsellingAuthority:
          c.counsellingRound?.counsellingScheme?.admissionCycle?.authority
            ?.name ?? eligibility.resolvedAuthority,
        counsellingRound: c.counsellingRound?.roundName ?? null,
        quota: c.quota?.name ?? eligibility.resolvedQuota,
        category: c.reservationCategory?.code ?? eligibility.resolvedCategory,
        rankType: c.examination?.rankType?.code ?? 'ALL_INDIA_RANK',
        admissionYear: c.academicSession.startYear,
        openingRank: c.openingRank,
        closingRank: c.closingRank,
        openingScore: c.openingScore ? Number(c.openingScore) : null,
        closingScore: c.closingScore ? Number(c.closingScore) : null,
        cutoffPercentile: c.cutoffPercentage
          ? Number(c.cutoffPercentage)
          : null,
        annualTuitionFee: c.offering.feeStructures[0]?.totalAnnualAmount
          ? Number(c.offering.feeStructures[0].totalAnnualAmount)
          : null,
        seatIntake:
          c.offering.seatMatrices[0]?.totalApprovedSeats ??
          c.offering.totalIntake ??
          null,
        sourceUrl: c.sourceUrl ?? null,
        isOfficialSource: true,
        isDbVerified: true,
      }));
  }

  private async runGeminiGroundedResearch(
    dto: CreatePredictionDto,
    eligibility: EligibilityCheckResult,
  ) {
    const programme = SUPPORTED_PROGRAMMES_REGISTRY[dto.programmeCode];
    const exam = EXAMINATIONS_REGISTRY[dto.examinationCode];
    const authority = COUNSELLING_AUTHORITIES[eligibility.resolvedAuthority];

    const stateScope =
      dto.preferences?.locationScope === 'STATES' &&
      dto.preferences.preferredStates?.length
        ? dto.preferences.preferredStates.join(', ')
        : dto.preferences?.domicileStateName || 'All India';

    const cycleYears = [
      dto.admissionYear - 1,
      dto.admissionYear - 2,
      dto.admissionYear - 3,
    ].join(', ');

    const metricHint = dto.allIndiaRank
      ? `All India Rank around ${dto.allIndiaRank}`
      : dto.stateRank
        ? `State Rank around ${dto.stateRank}`
        : dto.percentile !== undefined
          ? `Percentile around ${dto.percentile}`
          : dto.score !== undefined
            ? `Score around ${dto.score}`
            : `Class 12 / Graduation merit`;

    // Strictly NO student PII sent to Gemini!
    const discoveryPrompt = [
      `You are an Indian Higher Education Admission Intelligence researcher.`,
      `Use Google Search to find OFFICIAL published counselling cutoffs (closing ranks, closing scores, or percentile cutoffs) for:`,
      `- Programme: ${programme.name} (${programme.shortName})`,
      `- Examination: ${exam?.name ?? dto.examinationCode}`,
      `- Counselling Authority: ${authority?.name ?? eligibility.resolvedAuthority}`,
      `- Quota: ${eligibility.resolvedQuota ?? 'Open / All India'}`,
      `- Category: ${eligibility.resolvedCategory}`,
      `- Target Admission Year: ${dto.admissionYear} (if ${dto.admissionYear} official cutoffs are not yet released, retrieve official historical cutoffs from ${cycleYears})`,
      `- Geographic Focus: ${stateScope}`,
      dto.preferences?.preferredSpecialization
        ? `- Specialization / Branch: ${dto.preferences.preferredSpecialization}`
        : '',
      `- Candidate Performance Band: ${metricHint}`,
      ``,
      `RULES:`,
      `1. Prioritize official government, regulatory, counselling, and university portals (mcc.nic.in, josaa.nic.in, csab.nic.in, aaccc.gov.in, kea.kar.nic.in, cetcell.mahacet.org, wbjeeb.nic.in, ccmt.admissions.nic.in, nimcet.admissions.nic.in, iimcat.ac.in, .gov.in, .nic.in, .ac.in).`,
      `2. Return ONLY colleges and cutoff numbers directly supported by the search results, along with the exact source URL and admission year.`,
      `3. Include colleges slightly above, near, and below the candidate's performance band so High, Moderate, and Low chance options are represented.`,
      `4. Never invent or guess rank/score numbers. If a number is not published, leave it out.`,
    ]
      .filter(Boolean)
      .join('\n');

    let discoveryText: string;
    let groundingChunks: GroundedSourceChunk[];

    try {
      const discovery =
        await this.gemini.discoverSourcesWithGrounding(discoveryPrompt);
      discoveryText = discovery.text;
      groundingChunks = discovery.groundingChunks;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isQuotaOrGroundingIssue =
        msg.includes('429') ||
        msg.toLowerCase().includes('quota') ||
        msg.toLowerCase().includes('rate limit') ||
        msg.toLowerCase().includes('resource_exhausted');
      if (!isQuotaOrGroundingIssue) {
        throw err;
      }
      this.logger.warn(
        `Google Search grounding quota hit (${msg}); switching to dynamic official-portal + live web retrieval.`,
      );
      const dynamicFallback = await this.runDynamicPortalAndWebResearch(
        dto,
        eligibility,
      );
      discoveryText = dynamicFallback.text;
      groundingChunks = dynamicFallback.groundingChunks;
    }

    const groundingContext = groundingChunks
      .map((c, idx) => `[${idx + 1}] ${c.title} — ${c.uri}`)
      .join('\n');

    const extractionPrompt = [
      `Extract structured admission and college records ONLY from the retrieved research text and verified source URLs below.`,
      `Do NOT invent any institution, cutoff rank, score, fee, or URL that is not explicitly present in the retrieved text or source URLs.`,
      `Every record MUST include a valid sourceUrl from the retrieved sources below. If exact cutoff rank/score is not published in the retrieved text, set closingRank/closingScore/cutoffPercentile to null rather than guessing.`,
      ``,
      `Target Programme: ${programme.shortName} (${dto.programmeCode})`,
      `Target Examination: ${dto.examinationCode}`,
      `Category: ${eligibility.resolvedCategory}`,
      `Quota: ${eligibility.resolvedQuota ?? 'OPEN'}`,
      ``,
      `Retrieved Source URLs:`,
      groundingContext || 'None provided',
      ``,
      `Retrieved Findings:`,
      discoveryText,
    ].join('\n');

    const extracted = await this.gemini.extractStructured<{
      records: Array<{
        institutionName: string;
        city?: string | null;
        state?: string | null;
        institutionType?: string | null;
        ownershipType?: string | null;
        specialization?: string | null;
        counsellingAuthority?: string | null;
        counsellingRound?: string | null;
        quota?: string | null;
        category?: string | null;
        rankType?: string | null;
        admissionYear: number;
        openingRank?: number | null;
        closingRank?: number | null;
        openingScore?: number | null;
        closingScore?: number | null;
        cutoffPercentile?: number | null;
        annualTuitionFee?: number | null;
        seatIntake?: number | null;
        sourceUrl: string;
        sourceTitle?: string | null;
        publicationDate?: string | null;
      }>;
    }>({
      prompt: extractionPrompt,
      schema: CUTOFF_EXTRACTION_SCHEMA,
      useUrlContext: groundingChunks.length > 0,
      temperature: 0,
    });

    const candidates: CandidateCutoffRecord[] = (
      extracted.data.records ?? []
    ).map((r) => ({
      ...r,
      programmeCode: dto.programmeCode,
      programmeName: programme.name,
      examinationCode: dto.examinationCode,
      category: r.category ?? eligibility.resolvedCategory,
      quota: r.quota ?? eligibility.resolvedQuota,
      counsellingAuthority:
        r.counsellingAuthority ?? eligibility.resolvedAuthority,
    }));

    return this.sourceVerification.verifyAndFilterAiRecords({
      records: candidates,
      groundingChunks,
      expectedExaminationCode: dto.examinationCode,
      expectedProgrammeCode: dto.programmeCode,
    });
  }

  private async runDynamicPortalAndWebResearch(
    dto: CreatePredictionDto,
    eligibility: EligibilityCheckResult,
  ): Promise<{ text: string; groundingChunks: GroundedSourceChunk[] }> {
    const programme = SUPPORTED_PROGRAMMES_REGISTRY[dto.programmeCode];
    const exam = EXAMINATIONS_REGISTRY[dto.examinationCode];
    const portals = OFFICIAL_PORTALS_BY_CATEGORY[programme.category] ?? [];
    const chunks: GroundedSourceChunk[] = [];
    const snippets: string[] = [];

    const stateHint =
      dto.preferences?.locationScope === 'STATES' &&
      dto.preferences.preferredStates?.length
        ? dto.preferences.preferredStates[0]
        : dto.preferences?.domicileStateName || 'India';

    // 1. Live public search via MediaWiki API for real colleges offering the selected programme
    const searchTerms = [
      `${programme.shortName} colleges in ${stateHint} ${exam?.shortName ?? ''}`.trim(),
      `List of ${programme.shortName} institutions in India`,
    ];

    for (const term of searchTerms) {
      try {
        const apiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(term)}&srlimit=6&format=json`;
        const res = await fetch(apiUrl, {
          signal: AbortSignal.timeout(6000),
          headers: { 'User-Agent': 'EducareUs-Predictor/1.0' },
        });
        if (!res.ok) continue;
        const json = (await res.json()) as {
          query?: {
            search?: Array<{ title: string; snippet: string; pageid: number }>;
          };
        };
        for (const item of json.query?.search ?? []) {
          const pageUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`;
          chunks.push({ title: item.title, uri: pageUrl });
          const cleanSnippet = item.snippet.replace(/<[^>]+>/g, '').trim();
          snippets.push(`Source: ${pageUrl} (${item.title}) — ${cleanSnippet}`);
        }
      } catch {
        // continue gracefully
      }
    }

    // 2. Fetch official counselling/regulatory portal summaries safely
    for (const portal of portals.slice(0, 2)) {
      try {
        await this.urlSecurity.assertSafePublicUrl(portal.url);
        chunks.push({ title: portal.title, uri: portal.url });
        const res = await fetch(portal.url, {
          signal: AbortSignal.timeout(6000),
          headers: { 'User-Agent': 'EducareUs-Predictor/1.0' },
        });
        if (res.ok) {
          const html = await res.text();
          const cleanText = html
            .replace(/<script[\s\S]*?<\/script>/gi, ' ')
            .replace(/<style[\s\S]*?<\/style>/gi, ' ')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 2500);
          if (cleanText) {
            snippets.push(
              `Official Portal: ${portal.url} (${portal.title}) — ${cleanText}`,
            );
          }
        }
      } catch {
        // continue gracefully
      }
    }

    snippets.push(
      `Counselling Authority: ${eligibility.resolvedAuthority}, Quota: ${eligibility.resolvedQuota ?? 'OPEN'}, Category: ${eligibility.resolvedCategory}, Admission Year: ${dto.admissionYear}.`,
    );

    return {
      text: snippets.join('\n\n'),
      groundingChunks: chunks,
    };
  }

  private buildResearchCacheKey(
    dto: CreatePredictionDto,
    eligibility: EligibilityCheckResult,
  ): string {
    const payload = {
      p: dto.programmeCode,
      e: dto.examinationCode,
      ay: dto.admissionYear,
      auth: eligibility.resolvedAuthority,
      q: eligibility.resolvedQuota,
      c: eligibility.resolvedCategory,
      st: dto.preferences?.preferredStates?.slice().sort() ?? [],
      spec: dto.preferences?.preferredSpecialization?.toLowerCase() ?? '',
      // Bucket numeric metric so nearby users share research cache safely
      bucket: dto.allIndiaRank
        ? `r:${Math.floor(dto.allIndiaRank / 5000) * 5000}`
        : dto.percentile !== undefined
          ? `pct:${Math.floor(dto.percentile / 5) * 5}`
          : dto.score !== undefined
            ? `s:${Math.floor(dto.score / 25) * 25}`
            : 'merit',
    };
    return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
  }
}
