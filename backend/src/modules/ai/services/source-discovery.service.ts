import { Inject, Injectable, Logger } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { aiConfig } from '../../../config/ai.config';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { RedisService } from '../../../infrastructure/redis/redis.service';
import { buildSourceDiscoveryPrompt } from '../prompts/extraction.prompts';
import { GeminiProvider } from '../providers/gemini.provider';
import { type DiscoveredSourceItem } from '../schemas/extraction.schemas';
import { AiUsageService } from './ai-usage.service';
import { UrlSecurityService } from './url-security.service';

export interface VerifiedDiscoveredSource {
  title: string;
  authorityName: string | null;
  url: string;
  domain: string;
  documentType: string;
  academicYear: string | null;
  counsellingRound: string | null;
  publicationDate: string | null;
  verificationStatus:
    | 'VERIFIED_OFFICIAL'
    | 'PENDING_VERIFICATION'
    | 'UNAVAILABLE'
    | 'DUPLICATE'
    | 'IRRELEVANT';
  dataSourceId: string | null;
  relevanceSummary: string | null;
}

const UNOFFICIAL_DOMAINS = new Set([
  'shiksha.com',
  'collegedunia.com',
  'careers360.com',
  'getmyuni.com',
  'vedantu.com',
  'byjus.com',
  'allen.ac.in',
  'aakash.ac.in',
  'medadmit.in',
  'youtube.com',
  'facebook.com',
  'instagram.com',
  'quora.com',
  'reddit.com',
]);

@Injectable()
export class SourceDiscoveryService {
  private readonly logger = new Logger(SourceDiscoveryService.name);

  constructor(
    @Inject(aiConfig.KEY)
    private readonly cfg: ConfigType<typeof aiConfig>,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly geminiProvider: GeminiProvider,
    private readonly usageService: AiUsageService,
    private readonly urlSecurity: UrlSecurityService,
  ) {}

  async discoverOfficialSources(params: {
    importType: string;
    examinationId?: string;
    academicSessionId: string;
    stateId?: string;
    counsellingRound?: string;
    actorId: string;
  }): Promise<{
    sources: VerifiedDiscoveredSource[];
    cached: boolean;
    model: string;
    searchQueries: string[];
  }> {
    const [exam, session, state, activeSources] = await Promise.all([
      params.examinationId
        ? this.prisma.examination.findUnique({
            where: { id: params.examinationId },
            select: {
              code: true,
              name: true,
              shortName: true,
              officialUrl: true,
            },
          })
        : null,
      this.prisma.academicSession.findUnique({
        where: { id: params.academicSessionId },
        select: { code: true, name: true, startYear: true },
      }),
      params.stateId
        ? this.prisma.stateUnionTerritory.findUnique({
            where: { id: params.stateId },
            select: { code: true, name: true },
          })
        : null,
      this.prisma.dataSource.findMany({
        where: { isActive: true, isOfficial: true },
        select: {
          id: true,
          name: true,
          organisationName: true,
          officialDomain: true,
          officialUrl: true,
        },
      }),
    ]);

    const academicYear = session ? String(session.startYear) : '2026';
    const cacheKey = `ai:discover:${params.importType}:${params.examinationId ?? 'none'}:${academicYear}:${params.stateId ?? 'all'}:${params.counsellingRound ?? 'all'}`;

    try {
      const cachedRaw = await this.redis.get('ai-discover', cacheKey);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as {
          sources: VerifiedDiscoveredSource[];
          model: string;
          searchQueries: string[];
        };
        return { ...parsed, cached: true };
      }
    } catch {
      // Redis cache miss / unavailable is non-fatal
    }

    const trustedDomains = activeSources
      .map((s) => s.officialDomain?.toLowerCase().replace(/^www\./, ''))
      .filter((d): d is string => Boolean(d));

    const prompt = buildSourceDiscoveryPrompt({
      importType: params.importType,
      examinationName: exam?.name,
      examinationCode: exam?.code,
      academicYear,
      stateName: state?.name,
      counsellingRound: params.counsellingRound,
      trustedDomains,
    });

    let discovery;
    try {
      discovery =
        await this.geminiProvider.discoverSourcesWithGrounding(prompt);
      await this.usageService.recordUsage({
        operation: 'SOURCE_DISCOVERY',
        model: discovery.model,
        status: 'SUCCESS',
        inputTokens: discovery.usage.inputTokens,
        outputTokens: discovery.usage.outputTokens,
        totalTokens: discovery.usage.totalTokens,
        latencyMs: discovery.usage.latencyMs,
        createdBy: params.actorId,
      });
    } catch (error) {
      await this.usageService.recordUsage({
        operation: 'SOURCE_DISCOVERY',
        model: this.cfg.discoveryModel,
        status: 'FAILED',
        errorCode: 'DISCOVERY_FAILED',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
        createdBy: params.actorId,
      });
      throw error;
    }

    const modelItems = this.tryParseDiscoveryJson(discovery.text);
    const seenUrls = new Set<string>();
    const results: VerifiedDiscoveredSource[] = [];

    // Prioritize actual Google Search Grounding chunks returned by Gemini API
    const candidates: Array<
      Partial<DiscoveredSourceItem> & { url: string; title: string }
    > = [
      ...discovery.groundingChunks.map((c) => {
        const matched = modelItems.find((m) => m.url === c.uri);
        return {
          title: matched?.title || c.title,
          url: c.uri,
          authorityName: matched?.authorityName ?? null,
          documentType: matched?.documentType ?? this.inferDocType(c.uri),
          academicYear: matched?.academicYear ?? academicYear,
          counsellingRound:
            matched?.counsellingRound ?? params.counsellingRound ?? null,
          publicationDate: matched?.publicationDate ?? null,
          relevanceSummary: matched?.relevanceSummary ?? null,
        };
      }),
    ];

    for (const item of candidates) {
      if (!item.url || seenUrls.has(item.url)) continue;
      seenUrls.add(item.url);

      const domain = this.urlSecurity.extractDomain(item.url);
      if (!domain || UNOFFICIAL_DOMAINS.has(domain)) {
        continue;
      }

      const matchedSource = activeSources.find((s) => {
        const registered = s.officialDomain
          ?.toLowerCase()
          .replace(/^www\./, '');
        return (
          registered &&
          (domain === registered || domain.endsWith(`.${registered}`))
        );
      });

      const isGovOrNic =
        domain.endsWith('.gov.in') ||
        domain.endsWith('.nic.in') ||
        domain.endsWith('.ac.in');

      const verificationStatus: VerifiedDiscoveredSource['verificationStatus'] =
        matchedSource || isGovOrNic
          ? 'VERIFIED_OFFICIAL'
          : 'PENDING_VERIFICATION';

      results.push({
        title: item.title,
        authorityName:
          item.authorityName ?? matchedSource?.organisationName ?? null,
        url: item.url,
        domain,
        documentType: item.documentType ?? this.inferDocType(item.url),
        academicYear: item.academicYear ?? academicYear,
        counsellingRound: item.counsellingRound ?? null,
        publicationDate: item.publicationDate ?? null,
        verificationStatus,
        dataSourceId: matchedSource?.id ?? null,
        relevanceSummary: item.relevanceSummary ?? null,
      });
    }

    const payload = {
      sources: results,
      model: discovery.model,
      searchQueries: discovery.webSearchQueries,
    };

    try {
      await this.redis.set(
        'ai-discover',
        cacheKey,
        JSON.stringify(payload),
        1800,
      );
    } catch {
      this.logger.debug('Redis unavailable for discovery cache');
    }

    return { ...payload, cached: false };
  }

  private tryParseDiscoveryJson(text: string): DiscoveredSourceItem[] {
    try {
      const match = text.match(/\[[\s\S]*\]/);
      if (!match) return [];
      const parsed: unknown = JSON.parse(match[0]);
      return Array.isArray(parsed) ? (parsed as DiscoveredSourceItem[]) : [];
    } catch {
      return [];
    }
  }

  private inferDocType(url: string): string {
    const lower = url.toLowerCase();
    if (lower.endsWith('.pdf') || lower.includes('.pdf?')) return 'PDF';
    if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) return 'XLSX';
    if (lower.endsWith('.csv')) return 'CSV';
    return 'HTML';
  }
}
