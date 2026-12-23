import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Type, type Schema } from '@google/genai';
import { AuditOutcome, Prisma } from '../../../generated/prisma/client';
import { createPaginatedResult } from '../../../common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import {
  BulkDiscoverInstitutionsDto,
  DiscoverAffiliatedCollegesDto,
  DiscoverBoardsDto,
  DiscoverSingleInstitutionDto,
  DiscoverUniversitiesDto,
  EnrichInstitutionDto,
  ExtractCompleteInstitutionDto,
  InstitutionAiListQueryDto,
  ResolveDuplicateGroupDto,
  ReviewChangeProposalDto,
  SaveAffiliatedCollegesDto,
  SaveAiInstitutionDto,
  SaveDiscoveredBoardsDto,
  SaveDiscoveredProgrammesDto,
  SaveDiscoveredUniversitiesDto,
} from '../dto/institution-ai.dto';
import {
  buildAffiliatedCollegesPrompt,
  buildBoardDiscoveryPrompt,
  buildBulkInstitutionDiscoveryPrompt,
  buildCompleteInstitutionExtractPrompt,
  buildProgrammeOfferingDiscoveryPrompt,
  buildSingleInstitutionDiscoveryPrompt,
  buildUniversityDiscoveryPrompt,
} from '../prompts/institution.prompts';
import { GeminiProvider } from '../providers/gemini.provider';
import {
  AFFILIATED_COLLEGES_SCHEMA,
  BOARD_LIST_SCHEMA,
  BULK_INSTITUTIONS_SCHEMA,
  INSTITUTION_DETAIL_SCHEMA,
  PROGRAMME_OFFERINGS_SCHEMA,
  UNIVERSITY_LIST_SCHEMA,
} from '../schemas/institution.schemas';
import { AiUsageService } from './ai-usage.service';
import { UrlSecurityService } from './url-security.service';

const SINGLE_DISCOVERY_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    matches: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          officialName: { type: Type.STRING },
          shortName: { type: Type.STRING, nullable: true },
          stateName: { type: Type.STRING, nullable: true },
          districtName: { type: Type.STRING, nullable: true },
          institutionType: { type: Type.STRING, nullable: true },
          institutionCode: { type: Type.STRING, nullable: true },
          aisheCode: { type: Type.STRING, nullable: true },
          officialWebsite: { type: Type.STRING, nullable: true },
          affiliatedUniversity: { type: Type.STRING, nullable: true },
          recognitionSummary: { type: Type.STRING, nullable: true },
          sourceUrl: { type: Type.STRING, nullable: true },
          confidenceNote: { type: Type.STRING, nullable: true },
        },
        required: ['officialName'],
      },
    },
  },
  required: ['matches'],
};

export interface ExtractedInstitutionDetail {
  canonicalName: string;
  shortName?: string | null;
  institutionCode?: string | null;
  aisheCode?: string | null;
  establishedYear?: number | null;
  institutionType?: string | null;
  ownership?: string | null;
  autonomyStatus?: string | null;
  description?: string | null;
  officialWebsite?: string | null;
  officialEmail?: string | null;
  admissionEmail?: string | null;
  officialPhone?: string | null;
  stateName?: string | null;
  districtName?: string | null;
  cityName?: string | null;
  fullAddress?: string | null;
  pincode?: string | null;
  affiliatedUniversity?: string | null;
  recognizingAuthority?: string | null;
  accreditationBody?: string | null;
  accreditationGrade?: string | null;
  accreditationValidTo?: string | null;
  sourceUrl?: string | null;
}

function asStr(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') {
    return `${value}`;
  }
  return '';
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
}

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/\b(the|of|and|for|in|at)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

@Injectable()
export class InstitutionIntelligenceService {
  private readonly logger = new Logger(InstitutionIntelligenceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly geminiProvider: GeminiProvider,
    private readonly urlSecurity: UrlSecurityService,
    private readonly aiUsage: AiUsageService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async getDashboardStats() {
    const [
      totalInstitutions,
      verifiedInstitutions,
      publishedInstitutions,
      universitiesCount,
      boardsCount,
      pendingProposals,
      pendingDuplicates,
      incompleteRecords,
      lastVerification,
    ] = await Promise.all([
      this.prisma.educationalInstitution.count({ where: { isActive: true } }),
      this.prisma.educationalInstitution.count({
        where: { isActive: true, verificationStatus: 'VERIFIED' },
      }),
      this.prisma.educationalInstitution.count({
        where: { isActive: true, publicationStatus: 'PUBLISHED' },
      }),
      this.prisma.university.count({ where: { isActive: true } }),
      this.prisma.educationBoard.count({ where: { isActive: true } }),
      this.prisma.institutionChangeProposal.count({
        where: { status: 'PENDING' },
      }),
      this.prisma.institutionDuplicateGroup.count({
        where: { status: 'PENDING' },
      }),
      this.prisma.educationalInstitution.count({
        where: {
          isActive: true,
          completenessStatus: { in: ['STUB', 'PARTIAL'] },
        },
      }),
      this.prisma.institutionVerificationHistory.findFirst({
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      }),
    ]);

    return {
      totalInstitutions,
      verifiedInstitutions,
      publishedInstitutions,
      universitiesCount,
      boardsCount,
      pendingAiReview: pendingProposals + pendingDuplicates,
      pendingProposals,
      pendingDuplicates,
      incompleteRecords,
      lastDataSyncAt: lastVerification?.createdAt ?? null,
    };
  }

  async getInstitutionDetail(institutionId: string) {
    const institution = await this.prisma.educationalInstitution.findUnique({
      where: { id: institutionId },
      include: {
        institutionType: true,
        ownership: true,
        country: true,
        state: true,
        district: true,
        parentUniversity: true,
        identifiers: { where: { isActive: true } },
        addresses: true,
        contacts: true,
        websites: true,
        facilities: true,
        affiliations: { include: { university: true } },
        boardAffiliations: { include: { board: true } },
        recognitions: { include: { authority: true } },
        approvals: { include: { authority: true, academicSession: true } },
        accreditations: true,
        rankings: true,
        programmeOfferings: {
          include: {
            programme: {
              include: {
                educationLevel: true,
                stream: true,
                qualification: true,
              },
            },
            academicSession: true,
            studyMode: true,
            feeStructures: { take: 20 },
          },
          take: 100,
        },
        hostelFees: { take: 50 },
        assistanceSchemes: { take: 50 },
        placementStats: {
          include: { academicSession: true },
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
      },
    });

    if (!institution) {
      throw new NotFoundException('Educational institution not found');
    }

    const [verificationHistory, changeProposals] = await Promise.all([
      this.prisma.institutionVerificationHistory.findMany({
        where: { institutionId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.institutionChangeProposal.findMany({
        where: { institutionId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    return {
      ...institution,
      verificationHistory,
      changeProposals,
      completenessReport: this.computeCompleteness(institution),
    };
  }

  async discoverSingleInstitution(
    dto: DiscoverSingleInstitutionDto,
    actorId: string,
  ) {
    const [country, state, institutionType] = await Promise.all([
      this.prisma.country.findUnique({ where: { id: dto.countryId } }),
      dto.stateId
        ? this.prisma.stateUnionTerritory.findUnique({
            where: { id: dto.stateId },
          })
        : null,
      dto.institutionTypeId
        ? this.prisma.institutionType.findUnique({
            where: { id: dto.institutionTypeId },
          })
        : null,
    ]);

    if (!country) {
      throw new BadRequestException('Selected country not found');
    }

    if (dto.officialWebsite) {
      await this.urlSecurity.assertSafePublicUrl(dto.officialWebsite);
    }

    const prompt = buildSingleInstitutionDiscoveryPrompt({
      institutionName: dto.institutionName,
      countryName: country.name,
      stateName: state?.name,
      institutionType: institutionType?.name,
      officialWebsite: dto.officialWebsite,
    });

    const start = Date.now();
    try {
      const grounding =
        await this.geminiProvider.discoverSourcesWithGrounding(prompt);
      const structured = await this.geminiProvider.extractStructured<{
        matches: Array<Record<string, unknown>>;
      }>({
        prompt: `${prompt}\n\nGrounded context:\n${grounding.text}`,
        schema: SINGLE_DISCOVERY_SCHEMA,
      });

      await this.aiUsage.recordUsage({
        operation: 'INSTITUTION_SINGLE_DISCOVERY',
        model: structured.model,
        status: 'SUCCESS',
        inputTokens: structured.usage.inputTokens,
        outputTokens: structured.usage.outputTokens,
        totalTokens: structured.usage.totalTokens,
        latencyMs: Date.now() - start,
        createdBy: actorId,
      });

      return {
        matches: structured.data.matches ?? [],
        groundingSources: grounding.groundingChunks,
        webSearchQueries: grounding.webSearchQueries,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Discovery failed';
      await this.aiUsage.recordUsage({
        operation: 'INSTITUTION_SINGLE_DISCOVERY',
        model: 'gemini-3.8-flash',
        status: 'FAILED',
        latencyMs: Date.now() - start,
        errorMessage,
        createdBy: actorId,
      });

      const isQuotaOrUnavailable =
        errorMessage.toLowerCase().includes('429') ||
        errorMessage.toLowerCase().includes('quota') ||
        errorMessage.toLowerCase().includes('resource_exhausted') ||
        errorMessage.toLowerCase().includes('rate limit') ||
        errorMessage.toLowerCase().includes('unavailable');

      if (!isQuotaOrUnavailable) {
        throw error;
      }

      this.logger.warn(
        `AI single institution discovery fallback triggered: ${errorMessage}`,
      );

      const fallback = await this.fallbackDiscoverSingleInstitution({
        institutionName: dto.institutionName,
        countryName: country.name,
        stateName: state?.name ?? undefined,
        institutionType: institutionType?.name ?? undefined,
        officialWebsite: dto.officialWebsite ?? undefined,
      });

      return {
        matches: fallback.matches,
        groundingSources: fallback.groundingSources,
        webSearchQueries: [
          [dto.institutionName, state?.name, country.name]
            .filter(Boolean)
            .join(' '),
        ],
        fallbackUsed: true,
        providerMessage:
          'Gemini API quota is currently exhausted; showing results from live public directories.',
      };
    }
  }

  private async fallbackDiscoverSingleInstitution(params: {
    institutionName: string;
    countryName: string;
    stateName?: string;
    institutionType?: string;
    officialWebsite?: string;
  }): Promise<{
    matches: Array<Record<string, unknown>>;
    groundingSources: Array<{ title: string; uri: string }>;
  }> {
    const query = [params.institutionName, params.stateName, params.countryName]
      .filter(Boolean)
      .join(', ');

    const matches: Array<Record<string, unknown>> = [];
    const groundingSources: Array<{ title: string; uri: string }> = [];
    const seenNames = new Set<string>();

    // 1. Live OpenStreetMap Nominatim lookup (real campus name, state, district, address)
    try {
      const osmUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        query,
      )}&format=json&addressdetails=1&limit=5`;
      const res = await fetch(osmUrl, {
        headers: { 'User-Agent': 'EducareUs-Platform/1.0' },
        signal: AbortSignal.timeout(7000),
      });
      if (res.ok) {
        const rows = (await res.json()) as Array<{
          name?: string;
          display_name: string;
          address?: {
            amenity?: string;
            city?: string;
            town?: string;
            state_district?: string;
            county?: string;
            state?: string;
          };
          osm_id?: number;
        }>;
        for (const row of rows) {
          const officialName = (
            row.name ||
            row.address?.amenity ||
            row.display_name.split(',')[0]
          ).trim();
          const key = officialName.toLowerCase();
          if (!officialName || seenNames.has(key)) continue;
          seenNames.add(key);
          const osmLink = row.osm_id
            ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(officialName)}`
            : 'https://www.openstreetmap.org';
          matches.push({
            officialName,
            institutionType: params.institutionType ?? 'Institution',
            stateName: row.address?.state ?? params.stateName ?? '',
            districtName:
              row.address?.state_district ??
              row.address?.county ??
              row.address?.city ??
              row.address?.town ??
              '',
            cityName: row.address?.city ?? row.address?.town ?? '',
            address: row.display_name,
            officialWebsite: params.officialWebsite ?? '',
            sourceUrl: osmLink,
            confidence: 'MEDIUM',
          });
          groundingSources.push({ title: officialName, uri: osmLink });
        }
      }
    } catch {
      // Continue to Wikipedia fallback below
    }

    // 2. Live Wikipedia Search API fallback for canonical institution name/info
    if (matches.length < 3) {
      try {
        const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
          `${params.institutionName} ${params.stateName ?? ''} ${params.countryName}`.trim(),
        )}&format=json&srlimit=3`;
        const res = await fetch(wikiUrl, {
          headers: { 'User-Agent': 'EducareUs-Platform/1.0' },
          signal: AbortSignal.timeout(7000),
        });
        if (res.ok) {
          const json = (await res.json()) as {
            query?: {
              search?: Array<{ title: string; snippet?: string }>;
            };
          };
          for (const item of json.query?.search ?? []) {
            const title = item.title?.trim();
            if (!title || seenNames.has(title.toLowerCase())) continue;
            seenNames.add(title.toLowerCase());
            const pageUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(
              title.replace(/\s+/g, '_'),
            )}`;
            matches.push({
              officialName: title,
              institutionType: params.institutionType ?? 'Institution',
              stateName: params.stateName ?? '',
              officialWebsite: params.officialWebsite ?? '',
              sourceUrl: pageUrl,
              description: (item.snippet ?? '')
                .replace(/<[^>]+>/g, '')
                .trim(),
              confidence: 'MEDIUM',
            });
            groundingSources.push({ title, uri: pageUrl });
          }
        }
      } catch {
        // Ignore
      }
    }

    // 3. Always include the user-entered candidate if external APIs returned nothing
    if (matches.length === 0) {
      matches.push({
        officialName: params.institutionName.trim(),
        institutionType: params.institutionType ?? 'Institution',
        stateName: params.stateName ?? '',
        officialWebsite: params.officialWebsite ?? '',
        confidence: 'LOW',
      });
    }

    return { matches, groundingSources };
  }

  async extractCompleteInstitution(
    dto: ExtractCompleteInstitutionDto,
    actorId: string,
  ) {
    await this.urlSecurity.assertSafePublicUrl(dto.sourceUrl);
    const state = dto.stateId
      ? await this.prisma.stateUnionTerritory.findUnique({
          where: { id: dto.stateId },
        })
      : null;

    const prompt = buildCompleteInstitutionExtractPrompt({
      institutionName: dto.institutionName,
      sourceUrl: dto.sourceUrl,
      stateName: state?.name,
      missingFieldsOnly: dto.missingFieldsOnly,
    });

    const start = Date.now();
    try {
      const result =
        await this.geminiProvider.extractStructured<ExtractedInstitutionDetail>(
          {
            prompt,
            schema: INSTITUTION_DETAIL_SCHEMA,
            useUrlContext: true,
          },
        );

      await this.aiUsage.recordUsage({
        operation: 'INSTITUTION_COMPLETE_EXTRACTION',
        model: result.model,
        status: 'SUCCESS',
        inputTokens: result.usage.inputTokens,
        outputTokens: result.usage.outputTokens,
        totalTokens: result.usage.totalTokens,
        latencyMs: Date.now() - start,
        createdBy: actorId,
      });

      const potentialDuplicates = await this.findCandidateDuplicates(
        result.data.canonicalName,
        dto.stateId ?? null,
        result.data.aisheCode ?? null,
        result.data.institutionCode ?? null,
      );

      return {
        extracted: result.data,
        sourceUrl: dto.sourceUrl,
        sourceDomain: this.urlSecurity.extractDomain(dto.sourceUrl),
        potentialDuplicates,
      };
    } catch (error) {
      await this.aiUsage.recordUsage({
        operation: 'INSTITUTION_COMPLETE_EXTRACTION',
        model: 'gemini-3.8-flash',
        status: 'FAILED',
        latencyMs: Date.now() - start,
        errorMessage:
          error instanceof Error ? error.message : 'Extraction failed',
        createdBy: actorId,
      });
      throw error;
    }
  }

  async saveAiInstitution(
    dto: SaveAiInstitutionDto,
    actorId: string,
    correlationId?: string,
  ) {
    if (dto.officialWebsite) {
      await this.urlSecurity.assertSafePublicUrl(dto.officialWebsite);
    }
    if (dto.sourceUrl) {
      await this.urlSecurity.assertSafePublicUrl(dto.sourceUrl);
    }

    const mode = dto.mode ?? 'DRAFT';
    if (mode === 'PUBLISHED' && !dto.sourceUrl && !dto.officialWebsite) {
      throw new BadRequestException(
        'An official sourceUrl or officialWebsite is required before publishing',
      );
    }
    const verificationStatus =
      mode === 'PUBLISHED' || mode === 'VERIFIED' ? 'VERIFIED' : 'UNVERIFIED';
    const publicationStatus = mode === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';

    const ownershipId = await this.resolveOwnershipId(dto.ownershipId);
    const baseSlug = slugify(dto.canonicalName);
    const uniqueSlug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

    const created = await this.prisma.$transaction(async (tx) => {
      const institution = await tx.educationalInstitution.create({
        data: {
          canonicalName: dto.canonicalName.trim(),
          shortName: dto.shortName?.trim() || null,
          slug: uniqueSlug,
          institutionTypeId: dto.institutionTypeId,
          ownershipId,
          parentUniversityId: dto.universityId ?? null,
          autonomyStatus: dto.autonomyStatus?.trim() || 'NON_AUTONOMOUS',
          countryId: dto.countryId,
          stateId: dto.stateId ?? null,
          districtId: dto.districtId ?? null,
          establishedYear: dto.establishedYear ?? null,
          description: dto.description?.trim() || null,
          verificationStatus,
          completenessStatus:
            dto.fullAddress || dto.officialEmail ? 'PARTIAL' : 'STUB',
          publicationStatus,
          lastVerifiedAt: verificationStatus === 'VERIFIED' ? new Date() : null,
        },
      });

      if (dto.institutionCode) {
        await tx.institutionIdentifier.create({
          data: {
            institutionId: institution.id,
            identifierType: 'INSTITUTION_CODE',
            identifierValue: dto.institutionCode.trim(),
            isPrimary: true,
          },
        });
      }

      if (dto.aisheCode) {
        await tx.institutionIdentifier.create({
          data: {
            institutionId: institution.id,
            identifierType: 'AISHE',
            identifierValue: dto.aisheCode.trim(),
            issuingAuthority: 'MoE AISHE',
            isPrimary: !dto.institutionCode,
          },
        });
      }

      if (dto.officialWebsite) {
        await tx.institutionWebsite.create({
          data: {
            institutionId: institution.id,
            websiteType: 'OFFICIAL',
            url: dto.officialWebsite.trim(),
            isPrimary: true,
            isVerified: verificationStatus === 'VERIFIED',
          },
        });
      }

      if (dto.officialEmail || dto.officialPhone) {
        await tx.institutionContact.create({
          data: {
            institutionId: institution.id,
            contactType: 'GENERAL',
            email: dto.officialEmail?.trim() || null,
            phone: dto.officialPhone?.trim() || null,
            isPrimary: true,
          },
        });
      }

      if (dto.admissionEmail) {
        await tx.institutionContact.create({
          data: {
            institutionId: institution.id,
            contactType: 'ADMISSIONS',
            email: dto.admissionEmail.trim(),
            isPrimary: false,
          },
        });
      }

      if (dto.fullAddress) {
        await tx.institutionAddress.create({
          data: {
            institutionId: institution.id,
            addressType: 'PRIMARY',
            addressLine1: dto.fullAddress.trim().slice(0, 255),
            countryId: dto.countryId,
            stateId: dto.stateId ?? null,
            districtId: dto.districtId ?? null,
            pincode: dto.pincode?.trim().slice(0, 12) || null,
            isPrimary: true,
          },
        });
      }

      if (dto.accreditationBody && dto.accreditationGrade) {
        await tx.institutionAccreditation.create({
          data: {
            institutionId: institution.id,
            accreditingBody: dto.accreditationBody.trim(),
            gradeOrStatus: dto.accreditationGrade.trim(),
            isCurrent: true,
          },
        });
      }

      await tx.institutionVerificationHistory.create({
        data: {
          institutionId: institution.id,
          verificationType: 'AI_REGISTRATION',
          sourceAuthority: dto.recognizingAuthority ?? 'Official Web Source',
          sourceUrl: dto.sourceUrl ?? dto.officialWebsite ?? null,
          approvedValue: {
            canonicalName: dto.canonicalName,
            mode,
          },
          status: verificationStatus === 'VERIFIED' ? 'VERIFIED' : 'PENDING',
          verifiedBy: actorId,
          verifiedAt: verificationStatus === 'VERIFIED' ? new Date() : null,
          notes: `Saved via AI Institution Discovery (${mode})`,
        },
      });

      return institution;
    });

    await this.auditLogs.recordAudit({
      actorId,
      action: 'ADMIN_AI_INSTITUTION_SAVED',
      targetEntity: 'EducationalInstitution',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: {
        mode,
        sourceUrl: dto.sourceUrl ?? dto.officialWebsite ?? null,
      },
    });

    return created;
  }

  async bulkDiscoverInstitutions(
    dto: BulkDiscoverInstitutionsDto,
    actorId: string,
  ) {
    const [country, state, district, institutionType, ownership] =
      await Promise.all([
        this.prisma.country.findUnique({ where: { id: dto.countryId } }),
        dto.stateId
          ? this.prisma.stateUnionTerritory.findUnique({
              where: { id: dto.stateId },
            })
          : null,
        dto.districtId
          ? this.prisma.district.findUnique({ where: { id: dto.districtId } })
          : null,
        dto.institutionTypeId
          ? this.prisma.institutionType.findUnique({
              where: { id: dto.institutionTypeId },
            })
          : null,
        dto.ownershipId
          ? this.prisma.institutionOwnership.findUnique({
              where: { id: dto.ownershipId },
            })
          : null,
      ]);

    if (!country) {
      throw new BadRequestException('Selected country not found');
    }

    if (dto.sourceUrl) {
      await this.urlSecurity.assertSafePublicUrl(dto.sourceUrl);
    }

    const prompt = buildBulkInstitutionDiscoveryPrompt({
      countryName: country.name,
      stateName: state?.name,
      districtName: district?.name,
      institutionType: institutionType?.name,
      ownership: ownership?.name,
      academicYear: dto.academicYear,
    });

    const start = Date.now();
    const grounding = await this.geminiProvider.discoverSourcesWithGrounding(
      dto.sourceUrl ? `${prompt}\nPrioritize source: ${dto.sourceUrl}` : prompt,
    );

    const structured = await this.geminiProvider.extractStructured<{
      institutions: Array<Record<string, unknown>>;
    }>({
      prompt: `${prompt}\n\nGrounded context:\n${grounding.text}`,
      schema: BULK_INSTITUTIONS_SCHEMA,
      useUrlContext: Boolean(dto.sourceUrl),
    });

    await this.aiUsage.recordUsage({
      operation: 'INSTITUTION_BULK_DISCOVERY',
      model: structured.model,
      status: 'SUCCESS',
      inputTokens: structured.usage.inputTokens,
      outputTokens: structured.usage.outputTokens,
      totalTokens: structured.usage.totalTokens,
      latencyMs: Date.now() - start,
      createdBy: actorId,
    });

    return {
      institutions: structured.data.institutions ?? [],
      groundingSources: grounding.groundingChunks,
    };
  }

  async enrichInstitution(
    institutionId: string,
    dto: EnrichInstitutionDto,
    actorId: string,
    correlationId?: string,
  ) {
    const institution = await this.prisma.educationalInstitution.findUnique({
      where: { id: institutionId },
      include: {
        state: true,
        websites: { where: { isPrimary: true }, take: 1 },
        addresses: { where: { isPrimary: true }, take: 1 },
        contacts: { where: { isPrimary: true }, take: 1 },
        identifiers: { where: { isActive: true } },
        accreditations: { where: { isCurrent: true } },
      },
    });

    if (!institution) {
      throw new NotFoundException('Educational institution not found');
    }

    const targetUrl =
      dto.sourceUrl ?? institution.websites[0]?.url ?? undefined;
    if (targetUrl) {
      await this.urlSecurity.assertSafePublicUrl(targetUrl);
    }

    const missingFields =
      dto.fields && dto.fields.length > 0
        ? dto.fields
        : this.computeCompleteness(institution).missingFields;

    const prompt = targetUrl
      ? buildCompleteInstitutionExtractPrompt({
          institutionName: institution.canonicalName,
          sourceUrl: targetUrl,
          stateName: institution.state?.name,
          missingFieldsOnly: missingFields,
        })
      : buildSingleInstitutionDiscoveryPrompt({
          institutionName: institution.canonicalName,
          countryName: 'India',
          stateName: institution.state?.name,
        });

    const start = Date.now();
    const result =
      await this.geminiProvider.extractStructured<ExtractedInstitutionDetail>({
        prompt,
        schema: INSTITUTION_DETAIL_SCHEMA,
        useUrlContext: Boolean(targetUrl),
      });

    await this.aiUsage.recordUsage({
      operation: 'INSTITUTION_ENRICHMENT',
      model: result.model,
      status: 'SUCCESS',
      inputTokens: result.usage.inputTokens,
      outputTokens: result.usage.outputTokens,
      totalTokens: result.usage.totalTokens,
      latencyMs: Date.now() - start,
      createdBy: actorId,
    });

    const extracted = result.data;
    const candidateProposals: Array<{
      fieldKey: string;
      currentValue: Prisma.InputJsonValue | null;
      proposedValue: Prisma.InputJsonValue;
    }> = [];

    const checkProposal = (
      fieldKey: string,
      currentVal: string | number | null | undefined,
      proposedVal: string | number | null | undefined,
    ) => {
      if (
        proposedVal !== null &&
        proposedVal !== undefined &&
        asStr(proposedVal).trim() !== '' &&
        asStr(currentVal) !== asStr(proposedVal)
      ) {
        candidateProposals.push({
          fieldKey,
          currentValue: currentVal ?? null,
          proposedValue: proposedVal,
        });
      }
    };

    checkProposal(
      'establishedYear',
      institution.establishedYear,
      extracted.establishedYear,
    );
    checkProposal(
      'description',
      institution.description,
      extracted.description,
    );
    checkProposal(
      'officialWebsite',
      institution.websites[0]?.url,
      extracted.officialWebsite,
    );
    checkProposal(
      'officialEmail',
      institution.contacts[0]?.email,
      extracted.officialEmail,
    );
    checkProposal(
      'officialPhone',
      institution.contacts[0]?.phone,
      extracted.officialPhone,
    );
    checkProposal(
      'fullAddress',
      institution.addresses[0]?.addressLine1,
      extracted.fullAddress,
    );
    checkProposal(
      'pincode',
      institution.addresses[0]?.pincode,
      extracted.pincode,
    );
    checkProposal(
      'aisheCode',
      institution.identifiers.find((i) => i.identifierType === 'AISHE')
        ?.identifierValue,
      extracted.aisheCode,
    );
    checkProposal(
      'accreditationGrade',
      institution.accreditations[0]?.gradeOrStatus,
      extracted.accreditationGrade,
    );

    const createdProposals = await this.prisma.$transaction(
      candidateProposals.map((item) =>
        this.prisma.institutionChangeProposal.create({
          data: {
            institutionId,
            proposalType: 'ENRICHMENT',
            fieldKey: item.fieldKey,
            currentValue: item.currentValue ?? Prisma.JsonNull,
            proposedValue: item.proposedValue,
            sourceUrl: extracted.sourceUrl ?? targetUrl ?? null,
            sourceAuthority:
              extracted.recognizingAuthority ?? 'Official Source',
            status: 'PENDING',
          },
        }),
      ),
    );

    await this.auditLogs.recordAudit({
      actorId,
      action: 'ADMIN_AI_INSTITUTION_ENRICH_PROPOSED',
      targetEntity: 'EducationalInstitution',
      targetRecordId: institutionId,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { proposalsCreated: createdProposals.length },
    });

    return {
      proposalsCreated: createdProposals.length,
      proposals: createdProposals,
    };
  }

  async verifyInstitutionOfficialInfo(
    institutionId: string,
    actorId: string,
    correlationId?: string,
  ) {
    const institution = await this.prisma.educationalInstitution.findUnique({
      where: { id: institutionId },
      include: {
        state: true,
        websites: { where: { isPrimary: true }, take: 1 },
      },
    });
    if (!institution) {
      throw new NotFoundException('Educational institution not found');
    }

    const prompt = buildSingleInstitutionDiscoveryPrompt({
      institutionName: institution.canonicalName,
      countryName: 'India',
      stateName: institution.state?.name,
      officialWebsite: institution.websites[0]?.url,
    });

    const start = Date.now();
    const grounding =
      await this.geminiProvider.discoverSourcesWithGrounding(prompt);

    await this.aiUsage.recordUsage({
      operation: 'INSTITUTION_VERIFICATION',
      model: grounding.model,
      status: 'SUCCESS',
      inputTokens: grounding.usage.inputTokens,
      outputTokens: grounding.usage.outputTokens,
      totalTokens: grounding.usage.totalTokens,
      latencyMs: Date.now() - start,
      createdBy: actorId,
    });

    const topSource = grounding.groundingChunks[0];
    const history = await this.prisma.institutionVerificationHistory.create({
      data: {
        institutionId,
        verificationType: 'OFFICIAL_SOURCE_CHECK',
        sourceAuthority: topSource?.title ?? 'Google Search Grounding',
        sourceUrl: topSource?.uri ?? null,
        proposedValue: {
          summary: grounding.text.slice(0, 1200),
          sourcesCount: grounding.groundingChunks.length,
        },
        status: grounding.groundingChunks.length > 0 ? 'VERIFIED' : 'PENDING',
        verifiedBy: actorId,
        verifiedAt: grounding.groundingChunks.length > 0 ? new Date() : null,
        notes: 'Automated official source verification check',
      },
    });

    if (grounding.groundingChunks.length > 0) {
      await this.prisma.educationalInstitution.update({
        where: { id: institutionId },
        data: {
          verificationStatus: 'VERIFIED',
          lastVerifiedAt: new Date(),
        },
      });
    }

    await this.auditLogs.recordAudit({
      actorId,
      action: 'ADMIN_AI_INSTITUTION_VERIFIED',
      targetEntity: 'EducationalInstitution',
      targetRecordId: institutionId,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: {
        sourcesFound: grounding.groundingChunks.length,
      },
    });

    return {
      history,
      groundingSources: grounding.groundingChunks,
      summary: grounding.text,
    };
  }

  async discoverProgrammesForInstitution(
    institutionId: string,
    actorId: string,
  ) {
    const institution = await this.prisma.educationalInstitution.findUnique({
      where: { id: institutionId },
      include: {
        state: true,
        websites: { where: { isPrimary: true }, take: 1 },
      },
    });
    if (!institution) {
      throw new NotFoundException('Educational institution not found');
    }

    const prompt = buildProgrammeOfferingDiscoveryPrompt({
      institutionName: institution.canonicalName,
      officialWebsite: institution.websites[0]?.url,
      stateName: institution.state?.name,
    });

    const start = Date.now();
    const grounding =
      await this.geminiProvider.discoverSourcesWithGrounding(prompt);
    const structured = await this.geminiProvider.extractStructured<{
      programmes: Array<Record<string, unknown>>;
    }>({
      prompt: `${prompt}\n\nGrounded context:\n${grounding.text}`,
      schema: PROGRAMME_OFFERINGS_SCHEMA,
    });

    await this.aiUsage.recordUsage({
      operation: 'INSTITUTION_PROGRAMME_DISCOVERY',
      model: structured.model,
      status: 'SUCCESS',
      inputTokens: structured.usage.inputTokens,
      outputTokens: structured.usage.outputTokens,
      totalTokens: structured.usage.totalTokens,
      latencyMs: Date.now() - start,
      createdBy: actorId,
    });

    return {
      programmes: structured.data.programmes ?? [],
      groundingSources: grounding.groundingChunks,
    };
  }

  async discoverUniversities(dto: DiscoverUniversitiesDto, actorId: string) {
    const [country, state] = await Promise.all([
      this.prisma.country.findUnique({ where: { id: dto.countryId } }),
      dto.stateId
        ? this.prisma.stateUnionTerritory.findUnique({
            where: { id: dto.stateId },
          })
        : null,
    ]);
    if (!country) {
      throw new BadRequestException('Selected country not found');
    }

    const prompt = buildUniversityDiscoveryPrompt({
      universityName: dto.universityName,
      countryName: country.name,
      stateName: state?.name,
      universityType: dto.universityType,
    });

    const start = Date.now();
    const grounding =
      await this.geminiProvider.discoverSourcesWithGrounding(prompt);
    const structured = await this.geminiProvider.extractStructured<{
      universities: Array<Record<string, unknown>>;
    }>({
      prompt: `${prompt}\n\nGrounded context:\n${grounding.text}`,
      schema: UNIVERSITY_LIST_SCHEMA,
    });

    await this.aiUsage.recordUsage({
      operation: 'UNIVERSITY_DISCOVERY',
      model: structured.model,
      status: 'SUCCESS',
      inputTokens: structured.usage.inputTokens,
      outputTokens: structured.usage.outputTokens,
      totalTokens: structured.usage.totalTokens,
      latencyMs: Date.now() - start,
      createdBy: actorId,
    });

    return {
      universities: structured.data.universities ?? [],
      groundingSources: grounding.groundingChunks,
    };
  }

  async saveDiscoveredUniversities(
    dto: SaveDiscoveredUniversitiesDto,
    actorId: string,
    correlationId?: string,
  ) {
    const saved = [];
    for (const item of dto.universities) {
      if (item.websiteUrl) {
        await this.urlSecurity.assertSafePublicUrl(item.websiteUrl);
      }
      const slug = `${slugify(item.name)}-${Date.now().toString(36).slice(-3)}`;
      const existing = await this.prisma.university.findFirst({
        where: {
          OR: [
            ...(item.aisheCode ? [{ aisheCode: item.aisheCode }] : []),
            { name: { equals: item.name.trim(), mode: 'insensitive' } },
          ],
        },
      });
      if (existing) {
        saved.push(existing);
        continue;
      }
      const created = await this.prisma.university.create({
        data: {
          name: item.name.trim(),
          shortName: item.shortName?.trim() || null,
          slug,
          universityCategory: item.universityCategory.trim() || 'STATE_PUBLIC',
          aisheCode: item.aisheCode?.trim() || null,
          ugcId: item.ugcId?.trim() || null,
          countryId: item.countryId,
          stateId: item.stateId ?? null,
          establishedYear: item.establishedYear ?? null,
          websiteUrl: item.websiteUrl?.trim() || null,
          verificationStatus: 'VERIFIED',
          publicationStatus: 'DRAFT',
          lastVerifiedAt: new Date(),
        },
      });
      saved.push(created);
    }

    await this.auditLogs.recordAudit({
      actorId,
      action: 'ADMIN_AI_UNIVERSITIES_SAVED',
      targetEntity: 'University',
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { count: saved.length },
    });

    return { count: saved.length, universities: saved };
  }

  async discoverAffiliatedColleges(
    universityId: string,
    dto: DiscoverAffiliatedCollegesDto,
    actorId: string,
  ) {
    const university = await this.prisma.university.findUnique({
      where: { id: universityId },
      include: { state: true },
    });
    if (!university) {
      throw new NotFoundException('University not found');
    }

    const institutionType = dto.institutionTypeId
      ? await this.prisma.institutionType.findUnique({
          where: { id: dto.institutionTypeId },
        })
      : null;

    const prompt = buildAffiliatedCollegesPrompt({
      universityName: university.name,
      stateName: university.state?.name,
      academicYear: dto.academicYear,
      institutionType: institutionType?.name,
    });

    const start = Date.now();
    const grounding =
      await this.geminiProvider.discoverSourcesWithGrounding(prompt);
    const structured = await this.geminiProvider.extractStructured<{
      colleges: Array<Record<string, unknown>>;
    }>({
      prompt: `${prompt}\n\nGrounded context:\n${grounding.text}`,
      schema: AFFILIATED_COLLEGES_SCHEMA,
    });

    await this.aiUsage.recordUsage({
      operation: 'UNIVERSITY_AFFILIATED_COLLEGES_DISCOVERY',
      model: structured.model,
      status: 'SUCCESS',
      inputTokens: structured.usage.inputTokens,
      outputTokens: structured.usage.outputTokens,
      totalTokens: structured.usage.totalTokens,
      latencyMs: Date.now() - start,
      createdBy: actorId,
    });

    return {
      university: { id: university.id, name: university.name },
      colleges: structured.data.colleges ?? [],
      groundingSources: grounding.groundingChunks,
    };
  }

  async saveAffiliatedColleges(
    universityId: string,
    dto: SaveAffiliatedCollegesDto,
    actorId: string,
    correlationId?: string,
  ) {
    const university = await this.prisma.university.findUnique({
      where: { id: universityId },
    });
    if (!university) {
      throw new NotFoundException('University not found');
    }

    const [defaultType, defaultOwnership] = await Promise.all([
      this.prisma.institutionType.findFirst({
        where: { isActive: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.institutionOwnership.findFirst({
        where: { isActive: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    if (!defaultType || !defaultOwnership) {
      throw new BadRequestException(
        'Institution reference types/ownerships must exist first',
      );
    }

    let mappedCount = 0;
    for (const item of dto.colleges) {
      if (item.officialWebsite) {
        await this.urlSecurity.assertSafePublicUrl(item.officialWebsite);
      }
      if (item.sourceUrl) {
        await this.urlSecurity.assertSafePublicUrl(item.sourceUrl);
      }

      let inst = await this.prisma.educationalInstitution.findFirst({
        where: {
          canonicalName: {
            equals: item.officialName.trim(),
            mode: 'insensitive',
          },
        },
      });

      if (!inst) {
        const slug = `${slugify(item.officialName)}-${Date.now().toString(36).slice(-4)}`;
        inst = await this.prisma.educationalInstitution.create({
          data: {
            canonicalName: item.officialName.trim(),
            slug,
            institutionTypeId: defaultType.id,
            ownershipId: defaultOwnership.id,
            parentUniversityId: university.id,
            countryId: university.countryId,
            stateId: university.stateId,
            verificationStatus: 'VERIFIED',
            publicationStatus: 'DRAFT',
            completenessStatus: 'STUB',
            lastVerifiedAt: new Date(),
          },
        });
      }

      const existingAff = await this.prisma.institutionAffiliation.findFirst({
        where: { institutionId: inst.id, universityId: university.id },
      });
      if (!existingAff) {
        await this.prisma.institutionAffiliation.create({
          data: {
            institutionId: inst.id,
            universityId: university.id,
            affiliationType: item.affiliationType?.trim() || 'AFFILIATED',
            referenceNumber: item.collegeCode?.trim() || null,
            isCurrent: true,
          },
        });
      }
      mappedCount++;
    }

    await this.auditLogs.recordAudit({
      actorId,
      action: 'ADMIN_AI_AFFILIATED_COLLEGES_MAPPED',
      targetEntity: 'University',
      targetRecordId: universityId,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { mappedCount },
    });

    return { mappedCount };
  }

  async saveDiscoveredProgrammes(
    institutionId: string,
    dto: SaveDiscoveredProgrammesDto,
    actorId: string,
    correlationId?: string,
  ) {
    const institution = await this.prisma.educationalInstitution.findUnique({
      where: { id: institutionId },
    });
    if (!institution) {
      throw new NotFoundException('Educational institution not found');
    }

    const [session, studyMode, learningMode] = await Promise.all([
      this.prisma.academicSession.findFirst({
        where: { isActive: true },
        orderBy: { startYear: 'desc' },
      }),
      this.prisma.studyMode.findFirst({ where: { isActive: true } }),
      this.prisma.learningMode.findFirst({ where: { isActive: true } }),
    ]);

    if (!session || !studyMode || !learningMode) {
      throw new BadRequestException(
        'Academic session, study mode, and learning mode reference data are required',
      );
    }

    let campus = await this.prisma.institutionCampus.findFirst({
      where: { institutionId },
    });
    if (!campus) {
      campus = await this.prisma.institutionCampus.create({
        data: {
          institutionId,
          campusName: 'Main Campus',
          isMainCampus: true,
          countryId: institution.countryId,
          stateId: institution.stateId,
          districtId: institution.districtId,
        },
      });
    }

    let mappedCount = 0;
    const unmapped: string[] = [];

    for (const item of dto.programmes) {
      const programme = await this.prisma.programme.findFirst({
        where: {
          OR: [
            {
              name: { equals: item.programmeName.trim(), mode: 'insensitive' },
            },
            ...(item.programmeCode
              ? [
                  {
                    code: {
                      equals: item.programmeCode.trim(),
                      mode: 'insensitive' as const,
                    },
                  },
                ]
              : []),
          ],
        },
      });

      if (!programme) {
        unmapped.push(item.programmeName);
        continue;
      }

      const existing = await this.prisma.programmeOffering.findFirst({
        where: {
          institutionId,
          programmeId: programme.id,
          academicSessionId: session.id,
        },
      });

      if (!existing) {
        await this.prisma.programmeOffering.create({
          data: {
            institutionId,
            campusId: campus.id,
            programmeId: programme.id,
            academicSessionId: session.id,
            studyModeId: studyMode.id,
            learningModeId: learningMode.id,
            offeringCode: item.programmeCode?.trim() || null,
            totalIntake: item.sanctionedIntake ?? null,
            verificationStatus: 'VERIFIED',
            publicationStatus: 'DRAFT',
            lastVerifiedAt: new Date(),
          },
        });
      }
      mappedCount++;
    }

    await this.auditLogs.recordAudit({
      actorId,
      action: 'ADMIN_AI_PROGRAMMES_MAPPED',
      targetEntity: 'EducationalInstitution',
      targetRecordId: institutionId,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { mappedCount, unmappedCount: unmapped.length },
    });

    return { mappedCount, unmapped };
  }

  async discoverBoards(dto: DiscoverBoardsDto, actorId: string) {
    const [country, state] = await Promise.all([
      this.prisma.country.findUnique({ where: { id: dto.countryId } }),
      dto.stateId
        ? this.prisma.stateUnionTerritory.findUnique({
            where: { id: dto.stateId },
          })
        : null,
    ]);
    if (!country) {
      throw new BadRequestException('Selected country not found');
    }

    const prompt = buildBoardDiscoveryPrompt({
      boardName: dto.boardName,
      countryName: country.name,
      stateName: state?.name,
    });

    const start = Date.now();
    const grounding =
      await this.geminiProvider.discoverSourcesWithGrounding(prompt);
    const structured = await this.geminiProvider.extractStructured<{
      boards: Array<Record<string, unknown>>;
    }>({
      prompt: `${prompt}\n\nGrounded context:\n${grounding.text}`,
      schema: BOARD_LIST_SCHEMA,
    });

    await this.aiUsage.recordUsage({
      operation: 'BOARD_DISCOVERY',
      model: structured.model,
      status: 'SUCCESS',
      inputTokens: structured.usage.inputTokens,
      outputTokens: structured.usage.outputTokens,
      totalTokens: structured.usage.totalTokens,
      latencyMs: Date.now() - start,
      createdBy: actorId,
    });

    return {
      boards: structured.data.boards ?? [],
      groundingSources: grounding.groundingChunks,
    };
  }

  async saveDiscoveredBoards(
    dto: SaveDiscoveredBoardsDto,
    actorId: string,
    correlationId?: string,
  ) {
    const saved = [];
    for (const item of dto.boards) {
      if (item.websiteUrl) {
        await this.urlSecurity.assertSafePublicUrl(item.websiteUrl);
      }
      const code = item.code.trim().toUpperCase().slice(0, 64);
      const existing = await this.prisma.educationBoard.findUnique({
        where: { code },
      });
      if (existing) {
        saved.push(existing);
        continue;
      }
      const created = await this.prisma.educationBoard.create({
        data: {
          code,
          name: item.name.trim(),
          shortName: item.shortName?.trim() || null,
          boardScope: item.boardScope.trim() || 'STATE',
          countryId: item.countryId,
          stateId: item.stateId ?? null,
          websiteUrl: item.websiteUrl?.trim() || null,
        },
      });
      saved.push(created);
    }

    await this.auditLogs.recordAudit({
      actorId,
      action: 'ADMIN_AI_BOARDS_SAVED',
      targetEntity: 'EducationBoard',
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { count: saved.length },
    });

    return { count: saved.length, boards: saved };
  }

  async listChangeProposals(query: InstitutionAiListQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.InstitutionChangeProposalWhereInput = query.status
      ? { status: query.status }
      : {};

    const [items, total] = await Promise.all([
      this.prisma.institutionChangeProposal.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.institutionChangeProposal.count({ where }),
    ]);

    const institutionIds = [...new Set(items.map((i) => i.institutionId))];
    const institutions = await this.prisma.educationalInstitution.findMany({
      where: { id: { in: institutionIds } },
      select: { id: true, canonicalName: true },
    });
    const nameMap = new Map(institutions.map((i) => [i.id, i.canonicalName]));

    const enriched = items.map((item) => ({
      ...item,
      institutionName: nameMap.get(item.institutionId) ?? 'Unknown Institution',
    }));

    return createPaginatedResult(enriched, total, page, limit);
  }

  async reviewChangeProposal(
    proposalId: string,
    dto: ReviewChangeProposalDto,
    actorId: string,
    correlationId?: string,
  ) {
    const proposal = await this.prisma.institutionChangeProposal.findUnique({
      where: { id: proposalId },
    });
    if (!proposal) {
      throw new NotFoundException('Change proposal not found');
    }
    if (proposal.status !== 'PENDING') {
      throw new BadRequestException('Proposal has already been reviewed');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.decision === 'APPROVE') {
        await this.applyProposalToInstitution(
          tx,
          proposal.institutionId,
          proposal.fieldKey,
          proposal.proposedValue,
        );
        await tx.institutionVerificationHistory.create({
          data: {
            institutionId: proposal.institutionId,
            verificationType: 'ENRICHMENT_APPLIED',
            sourceAuthority: proposal.sourceAuthority,
            sourceUrl: proposal.sourceUrl,
            previousValue: proposal.currentValue ?? Prisma.JsonNull,
            proposedValue: proposal.proposedValue ?? Prisma.JsonNull,
            approvedValue: proposal.proposedValue ?? Prisma.JsonNull,
            status: 'VERIFIED',
            verifiedBy: actorId,
            verifiedAt: new Date(),
            notes: dto.reviewNotes ?? `Approved field ${proposal.fieldKey}`,
          },
        });
      }

      return tx.institutionChangeProposal.update({
        where: { id: proposalId },
        data: {
          status: dto.decision === 'APPROVE' ? 'APPROVED' : 'REJECTED',
          reviewedBy: actorId,
          reviewedAt: new Date(),
          reviewNotes: dto.reviewNotes ?? null,
        },
      });
    });

    await this.auditLogs.recordAudit({
      actorId,
      action:
        dto.decision === 'APPROVE'
          ? 'ADMIN_INSTITUTION_PROPOSAL_APPROVED'
          : 'ADMIN_INSTITUTION_PROPOSAL_REJECTED',
      targetEntity: 'InstitutionChangeProposal',
      targetRecordId: proposalId,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: {
        institutionId: proposal.institutionId,
        fieldKey: proposal.fieldKey,
      },
    });

    return updated;
  }

  async getDataQualityReport(query: InstitutionAiListQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const [institutions, total] = await Promise.all([
      this.prisma.educationalInstitution.findMany({
        where: { isActive: true },
        include: {
          state: { select: { name: true } },
          websites: { take: 1 },
          addresses: { take: 1 },
          contacts: { take: 1 },
          identifiers: { where: { isActive: true } },
          accreditations: { where: { isCurrent: true } },
          programmeOfferings: { take: 1 },
        },
        orderBy: [{ completenessStatus: 'asc' }, { updatedAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.educationalInstitution.count({ where: { isActive: true } }),
    ]);

    const items = institutions.map((inst) => ({
      id: inst.id,
      canonicalName: inst.canonicalName,
      stateName: inst.state?.name ?? null,
      verificationStatus: inst.verificationStatus,
      publicationStatus: inst.publicationStatus,
      completenessStatus: inst.completenessStatus,
      ...this.computeCompleteness(inst),
    }));

    return createPaginatedResult(items, total, page, limit);
  }

  async scanDuplicates(actorId: string) {
    const institutions = await this.prisma.educationalInstitution.findMany({
      where: { isActive: true },
      select: {
        id: true,
        canonicalName: true,
        stateId: true,
        identifiers: {
          where: { isActive: true },
          select: { identifierType: true, identifierValue: true },
        },
      },
      take: 500,
    });

    let detected = 0;
    for (let i = 0; i < institutions.length; i++) {
      for (let j = i + 1; j < institutions.length; j++) {
        const a = institutions[i];
        const b = institutions[j];
        const reasons: string[] = [];
        let score = 0;

        const normA = normalizeName(a.canonicalName);
        const normB = normalizeName(b.canonicalName);
        if (normA === normB && normA.length > 3) {
          score += 70;
          reasons.push('IDENTICAL_NORMALIZED_NAME');
        }
        if (a.stateId && b.stateId && a.stateId === b.stateId && score > 0) {
          score += 20;
          reasons.push('SAME_STATE');
        }
        const aisheA = a.identifiers.find(
          (id) => id.identifierType === 'AISHE',
        )?.identifierValue;
        const aisheB = b.identifiers.find(
          (id) => id.identifierType === 'AISHE',
        )?.identifierValue;
        if (aisheA && aisheB && aisheA === aisheB) {
          score += 90;
          reasons.push('MATCHING_AISHE_CODE');
        }

        if (score >= 70) {
          await this.prisma.institutionDuplicateGroup.upsert({
            where: {
              primaryInstitutionId_duplicateInstitutionId: {
                primaryInstitutionId: a.id,
                duplicateInstitutionId: b.id,
              },
            },
            update: { matchScore: Math.min(score, 100), matchReasons: reasons },
            create: {
              primaryInstitutionId: a.id,
              duplicateInstitutionId: b.id,
              matchScore: Math.min(score, 100),
              matchReasons: reasons,
              status: 'PENDING',
            },
          });
          detected++;
        }
      }
    }

    await this.auditLogs.recordAudit({
      actorId,
      action: 'ADMIN_INSTITUTION_DUPLICATES_SCANNED',
      targetEntity: 'InstitutionDuplicateGroup',
      outcome: AuditOutcome.SUCCESS,
      metadata: { detected },
    });

    return { scanned: institutions.length, detected };
  }

  async listDuplicateGroups(query: InstitutionAiListQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.InstitutionDuplicateGroupWhereInput = query.status
      ? { status: query.status }
      : { status: 'PENDING' };

    const [items, total] = await Promise.all([
      this.prisma.institutionDuplicateGroup.findMany({
        where,
        orderBy: [{ matchScore: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.institutionDuplicateGroup.count({ where }),
    ]);

    const ids = [
      ...new Set(
        items.flatMap((g) => [
          g.primaryInstitutionId,
          g.duplicateInstitutionId,
        ]),
      ),
    ];
    const institutions = await this.prisma.educationalInstitution.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        canonicalName: true,
        state: { select: { name: true } },
        verificationStatus: true,
      },
    });
    const instMap = new Map(institutions.map((i) => [i.id, i]));

    const enriched = items.map((g) => ({
      ...g,
      primaryInstitution: instMap.get(g.primaryInstitutionId) ?? null,
      duplicateInstitution: instMap.get(g.duplicateInstitutionId) ?? null,
    }));

    return createPaginatedResult(enriched, total, page, limit);
  }

  async resolveDuplicateGroup(
    groupId: string,
    dto: ResolveDuplicateGroupDto,
    actorId: string,
    correlationId?: string,
  ) {
    const group = await this.prisma.institutionDuplicateGroup.findUnique({
      where: { id: groupId },
    });
    if (!group) {
      throw new NotFoundException('Duplicate group not found');
    }

    const primaryId = dto.primaryInstitutionId ?? group.primaryInstitutionId;
    const duplicateId =
      primaryId === group.primaryInstitutionId
        ? group.duplicateInstitutionId
        : group.primaryInstitutionId;

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.action === 'MERGE') {
        const duplicate = await tx.educationalInstitution.findUnique({
          where: { id: duplicateId },
          select: { canonicalName: true },
        });

        await tx.educationalInstitution.update({
          where: { id: duplicateId },
          data: { isActive: false, publicationStatus: 'ARCHIVED' },
        });

        if (duplicate && dto.createAlias !== false) {
          const normalizedAlias = normalizeName(duplicate.canonicalName);
          await tx.referenceAlias.upsert({
            where: {
              entityType_normalizedAlias: {
                entityType: 'INSTITUTION',
                normalizedAlias,
              },
            },
            update: { targetId: primaryId, isActive: true },
            create: {
              entityType: 'INSTITUTION',
              aliasText: duplicate.canonicalName,
              normalizedAlias,
              targetId: primaryId,
              verifiedBy: actorId,
            },
          });
        }

        await tx.institutionVerificationHistory.create({
          data: {
            institutionId: primaryId,
            verificationType: 'DUPLICATE_MERGED',
            previousValue: { duplicateInstitutionId: duplicateId },
            approvedValue: { primaryInstitutionId: primaryId },
            status: 'VERIFIED',
            verifiedBy: actorId,
            verifiedAt: new Date(),
            notes: `Merged duplicate institution ${duplicateId}`,
          },
        });
      }

      return tx.institutionDuplicateGroup.update({
        where: { id: groupId },
        data: {
          status: dto.action === 'MERGE' ? 'MERGED' : 'DISMISSED',
          resolvedBy: actorId,
          resolvedAt: new Date(),
        },
      });
    });

    await this.auditLogs.recordAudit({
      actorId,
      action:
        dto.action === 'MERGE'
          ? 'ADMIN_INSTITUTION_DUPLICATE_MERGED'
          : 'ADMIN_INSTITUTION_DUPLICATE_DISMISSED',
      targetEntity: 'InstitutionDuplicateGroup',
      targetRecordId: groupId,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { primaryId, duplicateId },
    });

    return updated;
  }

  async listVerificationHistory(query: InstitutionAiListQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.InstitutionVerificationHistoryWhereInput = query.status
      ? { status: query.status }
      : {};

    const [items, total] = await Promise.all([
      this.prisma.institutionVerificationHistory.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.institutionVerificationHistory.count({ where }),
    ]);

    const ids = [...new Set(items.map((i) => i.institutionId))];
    const institutions = await this.prisma.educationalInstitution.findMany({
      where: { id: { in: ids } },
      select: { id: true, canonicalName: true },
    });
    const nameMap = new Map(institutions.map((i) => [i.id, i.canonicalName]));

    const enriched = items.map((item) => ({
      ...item,
      institutionName: nameMap.get(item.institutionId) ?? 'Unknown Institution',
    }));

    return createPaginatedResult(enriched, total, page, limit);
  }

  computeCompleteness(institution: {
    establishedYear?: number | null;
    description?: string | null;
    websites?: Array<{ url: string }>;
    addresses?: Array<{ addressLine1: string; pincode?: string | null }>;
    contacts?: Array<{ email?: string | null; phone?: string | null }>;
    identifiers?: Array<{ identifierType: string }>;
    accreditations?: Array<unknown>;
    recognitions?: Array<unknown>;
    approvals?: Array<unknown>;
    programmeOfferings?: Array<unknown>;
  }) {
    const checks: Array<{ key: string; present: boolean }> = [
      { key: 'establishedYear', present: Boolean(institution.establishedYear) },
      { key: 'description', present: Boolean(institution.description) },
      {
        key: 'officialWebsite',
        present: Boolean(
          institution.websites && institution.websites.length > 0,
        ),
      },
      {
        key: 'fullAddress',
        present: Boolean(
          institution.addresses && institution.addresses.length > 0,
        ),
      },
      {
        key: 'officialEmail',
        present: Boolean(institution.contacts?.some((c) => Boolean(c.email))),
      },
      {
        key: 'officialPhone',
        present: Boolean(institution.contacts?.some((c) => Boolean(c.phone))),
      },
      {
        key: 'aisheCode',
        present: Boolean(
          institution.identifiers?.some((i) => i.identifierType === 'AISHE'),
        ),
      },
      {
        key: 'accreditation',
        present: Boolean(
          (institution.accreditations &&
            institution.accreditations.length > 0) ||
          (institution.recognitions && institution.recognitions.length > 0) ||
          (institution.approvals && institution.approvals.length > 0),
        ),
      },
      {
        key: 'programmes',
        present: Boolean(
          institution.programmeOfferings &&
          institution.programmeOfferings.length > 0,
        ),
      },
    ];

    const presentCount = checks.filter((c) => c.present).length;
    const score = Math.round((presentCount / checks.length) * 100);
    const missingFields = checks.filter((c) => !c.present).map((c) => c.key);

    return { score, missingFields };
  }

  private async findCandidateDuplicates(
    canonicalName: string,
    stateId: string | null,
    aisheCode: string | null,
    institutionCode: string | null,
  ) {
    const normalized = normalizeName(canonicalName);
    const candidates = await this.prisma.educationalInstitution.findMany({
      where: {
        isActive: true,
        OR: [
          {
            canonicalName: {
              contains: canonicalName.slice(0, 15),
              mode: 'insensitive',
            },
          },
          ...(stateId ? [{ stateId }] : []),
        ],
      },
      select: {
        id: true,
        canonicalName: true,
        state: { select: { name: true } },
        identifiers: {
          where: { isActive: true },
          select: { identifierType: true, identifierValue: true },
        },
      },
      take: 25,
    });

    return candidates.filter((c) => {
      if (normalizeName(c.canonicalName) === normalized) return true;
      if (
        aisheCode &&
        c.identifiers.some(
          (i) =>
            i.identifierType === 'AISHE' && i.identifierValue === aisheCode,
        )
      ) {
        return true;
      }
      if (
        institutionCode &&
        c.identifiers.some(
          (i) =>
            i.identifierType === 'INSTITUTION_CODE' &&
            i.identifierValue === institutionCode,
        )
      ) {
        return true;
      }
      return false;
    });
  }

  private async resolveOwnershipId(
    ownershipId?: string | null,
  ): Promise<string> {
    if (ownershipId) return ownershipId;
    const fallback = await this.prisma.institutionOwnership.findFirst({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: { id: true },
    });
    if (!fallback) {
      throw new BadRequestException('No active institution ownership found');
    }
    return fallback.id;
  }

  private async applyProposalToInstitution(
    tx: Prisma.TransactionClient,
    institutionId: string,
    fieldKey: string,
    proposedValue: Prisma.JsonValue,
  ) {
    const valStr = asStr(proposedValue).trim();
    if (!valStr) return;

    if (fieldKey === 'establishedYear') {
      const year = Number(valStr);
      if (!Number.isNaN(year) && year >= 1700 && year <= 2100) {
        await tx.educationalInstitution.update({
          where: { id: institutionId },
          data: { establishedYear: year },
        });
      }
      return;
    }

    if (fieldKey === 'description') {
      await tx.educationalInstitution.update({
        where: { id: institutionId },
        data: { description: valStr },
      });
      return;
    }

    if (fieldKey === 'officialWebsite') {
      await this.urlSecurity.assertSafePublicUrl(valStr);
      const existing = await tx.institutionWebsite.findFirst({
        where: { institutionId, isPrimary: true },
      });
      if (existing) {
        await tx.institutionWebsite.update({
          where: { id: existing.id },
          data: { url: valStr, isVerified: true },
        });
      } else {
        await tx.institutionWebsite.create({
          data: {
            institutionId,
            websiteType: 'OFFICIAL',
            url: valStr,
            isPrimary: true,
            isVerified: true,
          },
        });
      }
      return;
    }

    if (fieldKey === 'officialEmail' || fieldKey === 'officialPhone') {
      const existing = await tx.institutionContact.findFirst({
        where: { institutionId, isPrimary: true },
      });
      const patch =
        fieldKey === 'officialEmail' ? { email: valStr } : { phone: valStr };
      if (existing) {
        await tx.institutionContact.update({
          where: { id: existing.id },
          data: patch,
        });
      } else {
        await tx.institutionContact.create({
          data: {
            institutionId,
            contactType: 'GENERAL',
            ...patch,
            isPrimary: true,
          },
        });
      }
      return;
    }

    if (fieldKey === 'aisheCode') {
      await tx.institutionIdentifier.upsert({
        where: {
          identifierType_identifierValue: {
            identifierType: 'AISHE',
            identifierValue: valStr,
          },
        },
        update: { isActive: true },
        create: {
          institutionId,
          identifierType: 'AISHE',
          identifierValue: valStr,
          issuingAuthority: 'MoE AISHE',
        },
      });
    }
  }
}
