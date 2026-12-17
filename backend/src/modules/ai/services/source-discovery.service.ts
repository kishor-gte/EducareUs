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
      const errMsg = error instanceof Error ? error.message : 'Unknown error';
      const isQuotaError =
        errMsg.includes('429') ||
        errMsg.toLowerCase().includes('quota') ||
        errMsg.toLowerCase().includes('rate limit') ||
        errMsg.toLowerCase().includes('resource_exhausted');

      await this.usageService.recordUsage({
        operation: 'SOURCE_DISCOVERY',
        model: this.cfg.discoveryModel,
        status: 'FAILED',
        errorCode: isQuotaError
          ? 'GROUNDING_QUOTA_FALLBACK'
          : 'DISCOVERY_FAILED',
        errorMessage: errMsg,
        createdBy: params.actorId,
      });

      if (!isQuotaError) {
        throw error;
      }

      this.logger.warn(
        `Google Search grounding quota hit (${errMsg}); falling back to registered official DataSources and exam portals.`,
      );
      discovery = await this.buildOfficialRegistryFallback({
        importType: params.importType,
        exam,
        state,
        academicYear,
        counsellingRound: params.counsellingRound,
        activeSources,
      });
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

  private async buildOfficialRegistryFallback(params: {
    importType: string;
    exam: {
      code: string;
      name: string;
      shortName: string | null;
      officialUrl: string | null;
    } | null;
    state: { code: string; name: string } | null;
    academicYear: string;
    counsellingRound?: string;
    activeSources: Array<{
      id: string;
      name: string;
      organisationName: string | null;
      officialDomain: string | null;
      officialUrl: string | null;
    }>;
  }) {
    const chunks: Array<{ title: string; uri: string }> = [];
    const items: DiscoveredSourceItem[] = [];

    if (params.exam?.officialUrl) {
      chunks.push({
        title: `${params.exam.shortName ?? params.exam.name} Official Portal`,
        uri: params.exam.officialUrl,
      });
      items.push({
        title: `${params.exam.name} Official Portal`,
        authorityName: params.exam.shortName ?? params.exam.name,
        url: params.exam.officialUrl,
        documentType: this.inferDocType(params.exam.officialUrl),
        academicYear: params.academicYear,
        counsellingRound: params.counsellingRound ?? null,
        publicationDate: null,
        relevanceSummary: `Official examination portal for ${params.exam.name}`,
      });
    }

    const keywords = [
      params.exam?.code,
      params.exam?.shortName,
      params.exam?.name,
      params.state?.name,
      params.importType,
    ]
      .filter((v): v is string => Boolean(v))
      .join(' ')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3);

    const scoredSources = params.activeSources
      .map((src) => {
        const hay =
          `${src.name} ${src.organisationName ?? ''} ${src.officialDomain ?? ''}`.toLowerCase();
        const score = keywords.reduce(
          (acc, kw) => (hay.includes(kw) ? acc + 1 : acc),
          0,
        );
        return { src, score };
      })
      .sort((a, b) => b.score - a.score);

    const relevantSources = scoredSources
      .filter((s) => s.score > 0)
      .slice(0, 4)
      .map((s) => s.src);

    const fallbackPool =
      relevantSources.length > 0
        ? relevantSources
        : params.exam?.officialUrl
          ? []
          : params.activeSources.slice(0, 3);

    const portalUrlsToScan: Array<{
      url: string;
      title: string;
      authority: string;
    }> = [];
    if (params.exam?.officialUrl) {
      portalUrlsToScan.push({
        url: params.exam.officialUrl,
        title: `${params.exam.name} Official Portal`,
        authority: params.exam.shortName ?? params.exam.name,
      });
    }
    for (const src of fallbackPool) {
      const url =
        src.officialUrl ??
        (src.officialDomain ? `https://${src.officialDomain}` : null);
      if (!url) continue;
      portalUrlsToScan.push({
        url,
        title: src.name,
        authority: src.organisationName ?? src.name,
      });
    }

    const linkKeywordRegex =
      /(cutoff|cut-off|closing.?rank|opening.?rank|allotment|seat.?matrix|counselling.?schedule|exam.?schedule|important.?dates|rank.?list)/i;
    const excludeLinkRegex =
      /(option\s*entry|application\s*link|apply\s*online|login|sign\s*in|mentorship|registration|admit\s*card|hall\s*ticket|mock\s*test|presentation|annual\s*report)/i;

    for (const portal of portalUrlsToScan.slice(0, 3)) {
      let foundSubLinks = 0;
      try {
        await this.urlSecurity.assertSafePublicUrl(portal.url);
        const res = await fetch(portal.url, {
          signal: AbortSignal.timeout(5000),
          headers: { 'User-Agent': 'EducareUs-Importer/1.0' },
        });
        if (
          res.ok &&
          (res.headers.get('content-type') ?? '').includes('html')
        ) {
          const html = await res.text();
          const anchorMatches = html.matchAll(
            /<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
          );
          for (const m of anchorMatches) {
            if (foundSubLinks >= 4) break;
            const rawHref = m[1].trim();
            const linkText = m[2]
              .replace(/<[^>]+>/g, ' ')
              .replace(/\s+/g, ' ')
              .trim();
            if (
              !rawHref ||
              rawHref.startsWith('#') ||
              rawHref.startsWith('javascript:')
            ) {
              continue;
            }
            if (
              excludeLinkRegex.test(rawHref) ||
              excludeLinkRegex.test(linkText)
            ) {
              continue;
            }
            if (
              !linkKeywordRegex.test(rawHref) &&
              !linkKeywordRegex.test(linkText)
            ) {
              continue;
            }
            try {
              const resolved = new URL(rawHref, portal.url).toString();
              await this.urlSecurity.assertSafePublicUrl(resolved);
              if (chunks.some((c) => c.uri === resolved)) continue;
              const docTitle =
                linkText.length >= 4 ? linkText.slice(0, 200) : portal.title;
              chunks.push({ title: docTitle, uri: resolved });
              items.push({
                title: docTitle,
                authorityName: portal.authority,
                url: resolved,
                documentType: this.inferDocType(resolved),
                academicYear: params.academicYear,
                counsellingRound: params.counsellingRound ?? null,
                publicationDate: null,
                relevanceSummary: `Discovered on ${portal.title} for ${params.importType}`,
              });
              foundSubLinks++;
            } catch {
              // ignore unsafe or invalid href
            }
          }
        }
      } catch {
        // ignore portal fetch failure and still include portal URL
      }

      if (foundSubLinks === 0 && !chunks.some((c) => c.uri === portal.url)) {
        chunks.push({ title: portal.title, uri: portal.url });
        items.push({
          title: portal.title,
          authorityName: portal.authority,
          url: portal.url,
          documentType: this.inferDocType(portal.url),
          academicYear: params.academicYear,
          counsellingRound: params.counsellingRound ?? null,
          publicationDate: null,
          relevanceSummary: `Official portal for ${params.importType}`,
        });
      }
    }

    return {
      text: JSON.stringify(items),
      groundingChunks: chunks,
      webSearchQueries: [
        `${params.exam?.shortName ?? params.importType} ${params.state?.name ?? 'India'} ${params.academicYear}`.trim(),
      ],
      model: `${this.cfg.discoveryModel} (official-registry-fallback)`,
      usage: {
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        latencyMs: 0,
      },
    };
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
