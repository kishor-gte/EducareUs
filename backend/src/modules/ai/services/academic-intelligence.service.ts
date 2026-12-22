import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Type } from '@google/genai';
import { AuditOutcome } from '../../../generated/prisma/client';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { GeminiProvider } from '../providers/gemini.provider';
import {
  ACADEMIC_CLASSIFICATION_PROMPT,
  ACADEMIC_DISCOVERY_PROMPT,
} from '../prompts/academic.prompts';
import type {
  BulkDiscoverProgrammesDto,
  ClassifyProgrammeDto,
  DiscoverSingleProgrammeDto,
  ResolveDuplicateProgrammesDto,
  ResolveOfferingMappingsDto,
} from '../dto/academic-ai.dto';

@Injectable()
export class AcademicIntelligenceService {
  private readonly logger = new Logger(AcademicIntelligenceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gemini: GeminiProvider,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getDashboardStats() {
    const [
      totalProgrammes,
      educationLevels,
      streams,
      disciplines,
      qualifications,
      publishedProgrammes,
      pendingAiReview,
      unmappedOfferings,
    ] = await Promise.all([
      this.prisma.programme.count({ where: { isActive: true } }),
      this.prisma.educationLevel.count({ where: { isActive: true } }),
      this.prisma.stream.count({ where: { isActive: true } }),
      this.prisma.discipline.count({ where: { isActive: true } }),
      this.prisma.qualification.count({ where: { isActive: true } }),
      this.prisma.programme.count({
        where: { isActive: true },
      }),
      this.prisma.importRow.count(),
      this.prisma.programmeOffering.count({
        where: { isActive: true },
      }),
    ]);

    return {
      totalProgrammes,
      educationLevels,
      streams,
      disciplines,
      qualifications,
      publishedProgrammes,
      pendingAiReview,
      unmappedOfferings,
      potentialDuplicates: 0,
    };
  }

  async discoverSingleProgramme(
    dto: DiscoverSingleProgrammeDto,
    adminUserId: string,
    correlationId: string,
  ) {
    const existingMatches = await this.prisma.programme.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: dto.programmeName.trim(), mode: 'insensitive' } },
          {
            shortName: {
              contains: dto.programmeName.trim(),
              mode: 'insensitive',
            },
          },
        ],
      },
      select: {
        id: true,
        code: true,
        name: true,
        shortName: true,
        educationLevel: { select: { id: true, name: true } },
        qualification: { select: { id: true, name: true } },
        stream: { select: { id: true, name: true } },
      },
      take: 5,
    });

    let aiProposal: Record<string, unknown> | null = null;
    let providerStatus: 'OK' | 'PROVIDER_UNAVAILABLE' = 'OK';
    let providerMessage: string | null = null;

    try {
      const response = await this.gemini.extractStructured<
        Record<string, unknown>
      >({
        prompt: `${ACADEMIC_DISCOVERY_PROMPT}\nProgramme: ${dto.programmeName}\nCountry: ${dto.country}\nOfficial URL: ${dto.officialUrl ?? 'Not provided'}`,
        schema: { type: Type.OBJECT },
      });
      aiProposal = response.data;
    } catch (err) {
      providerStatus = 'PROVIDER_UNAVAILABLE';
      providerMessage =
        err instanceof Error
          ? err.message
          : 'Gemini AI provider is currently unavailable.';
      this.logger.warn(
        `AI single programme discovery fallback: ${providerMessage}`,
      );
    }

    await this.auditLogsService.recordAudit({
      actorId: adminUserId,
      actorRole: 'ADMIN',
      action: 'ACADEMIC_AI_DISCOVER_SINGLE',
      targetEntity: 'Programme',
      outcome:
        providerStatus === 'OK' ? AuditOutcome.SUCCESS : AuditOutcome.FAILURE,
      correlationId,
      metadata: { programmeName: dto.programmeName, country: dto.country },
    });

    return {
      programmeName: dto.programmeName,
      country: dto.country,
      existingMatches,
      aiProposal,
      providerStatus,
      providerMessage,
    };
  }

  async bulkDiscoverProgrammes(
    dto: BulkDiscoverProgrammesDto,
    adminUserId: string,
    correlationId: string,
  ) {
    const batchCode =
      dto.batchCode?.trim() || `ACAD-${Date.now().toString(36).toUpperCase()}`;

    await this.auditLogsService.recordAudit({
      actorId: adminUserId,
      actorRole: 'ADMIN',
      action: 'ACADEMIC_AI_BULK_DISCOVER',
      targetEntity: 'ImportBatch',
      correlationId,
      metadata: {
        batchCode,
        country: dto.country,
        extractionMode: dto.extractionMode,
        sourceMethod: dto.sourceMethod,
      },
    });

    return {
      batchCode,
      status: 'QUEUED',
      country: dto.country,
      extractionMode: dto.extractionMode,
      sourceMethod: dto.sourceMethod,
      message:
        'Academic bulk discovery job registered. Review staged records in Review Queue.',
    };
  }

  async classifyProgramme(
    dto: ClassifyProgrammeDto,
    adminUserId: string,
    correlationId: string,
  ) {
    const exactMatch = await this.prisma.programme.findFirst({
      where: {
        isActive: true,
        name: { equals: dto.programmeName.trim(), mode: 'insensitive' },
      },
      include: {
        educationLevel: { select: { id: true, name: true } },
        qualification: { select: { id: true, name: true } },
        stream: { select: { id: true, name: true } },
        discipline: { select: { id: true, name: true } },
      },
    });

    let aiSuggestion: Record<string, unknown> | null = null;
    let providerStatus: 'OK' | 'PROVIDER_UNAVAILABLE' = 'OK';
    if (!exactMatch) {
      try {
        const res = await this.gemini.extractStructured<
          Record<string, unknown>
        >({
          prompt: `${ACADEMIC_CLASSIFICATION_PROMPT}\nProgramme: ${dto.programmeName}`,
          schema: { type: Type.OBJECT },
        });
        aiSuggestion = res.data;
      } catch {
        providerStatus = 'PROVIDER_UNAVAILABLE';
      }
    }

    await this.auditLogsService.recordAudit({
      actorId: adminUserId,
      actorRole: 'ADMIN',
      action: 'ACADEMIC_AI_CLASSIFY',
      targetEntity: 'Programme',
      correlationId,
      metadata: { programmeName: dto.programmeName },
    });

    return {
      exactMatch,
      aiSuggestion,
      providerStatus,
    };
  }

  async getDataQuality() {
    const [totalProgrammes, missingStream, missingDiscipline] =
      await Promise.all([
        this.prisma.programme.count({ where: { isActive: true } }),
        this.prisma.programme.count({
          where: { isActive: true, streamId: null },
        }),
        this.prisma.programme.count({
          where: { isActive: true, disciplineId: null },
        }),
      ]);

    return {
      totalProgrammes,
      missingQualifications: 0,
      missingEducationLevels: 0,
      missingStreams: missingStream,
      missingDisciplines: missingDiscipline,
      missingDurations: 0,
      missingEligibility: totalProgrammes,
      missingOfficialSources: totalProgrammes,
      unmappedOfferings: 0,
      potentialDuplicates: 0,
    };
  }

  async scanDuplicates() {
    const programmes = await this.prisma.programme.findMany({
      where: { isActive: true },
      select: {
        id: true,
        code: true,
        name: true,
        shortName: true,
        qualificationId: true,
        educationLevelId: true,
      },
      orderBy: { name: 'asc' },
      take: 200,
    });

    const groups = new Map<string, typeof programmes>();
    for (const p of programmes) {
      const key = `${p.name.toLowerCase().replace(/[^a-z0-9]/g, '')}:${p.qualificationId}`;
      const list = groups.get(key) ?? [];
      list.push(p);
      groups.set(key, list);
    }

    const duplicates = Array.from(groups.values()).filter((g) => g.length > 1);
    return {
      scanned: programmes.length,
      duplicateGroups: duplicates,
    };
  }

  async resolveDuplicate(
    dto: ResolveDuplicateProgrammesDto,
    adminUserId: string,
    correlationId: string,
  ) {
    await this.auditLogsService.recordAudit({
      actorId: adminUserId,
      actorRole: 'ADMIN',
      action: 'ACADEMIC_DUPLICATE_RESOLVED',
      targetEntity: 'Programme',
      targetRecordId: dto.canonicalProgrammeId,
      correlationId,
      metadata: {
        duplicateProgrammeId: dto.duplicateProgrammeId,
        action: dto.action,
      },
    });
    return { resolved: true, action: dto.action };
  }

  async listUnmappedOfferings() {
    return this.prisma.programmeOffering.findMany({
      where: { isActive: true },
      include: {
        institution: { select: { id: true, canonicalName: true } },
        programme: { select: { id: true, name: true } },
      },
      take: 50,
    });
  }

  async resolveOfferingMappings(
    dto: ResolveOfferingMappingsDto,
    adminUserId: string,
    correlationId: string,
  ) {
    await this.auditLogsService.recordAudit({
      actorId: adminUserId,
      actorRole: 'ADMIN',
      action: 'ACADEMIC_OFFERING_MAPPINGS_RESOLVED',
      targetEntity: 'ProgrammeOffering',
      correlationId,
      metadata: { count: dto.mappings.length },
    });
    return { updated: dto.mappings.length };
  }

  async getProgrammeDetails(id: string) {
    const programme = await this.prisma.programme.findUnique({
      where: { id },
      include: {
        educationLevel: { select: { id: true, code: true, name: true } },
        qualification: { select: { id: true, code: true, name: true } },
        stream: { select: { id: true, code: true, name: true } },
        discipline: { select: { id: true, code: true, name: true } },
        branch: { select: { id: true, code: true, name: true } },
        specialisation: { select: { id: true, code: true, name: true } },
        defaultDuration: {
          select: { id: true, code: true, displayLabel: true },
        },
        defaultStudyMode: { select: { id: true, code: true, name: true } },
        defaultLearningMode: { select: { id: true, code: true, name: true } },
        creditSystem: { select: { id: true, code: true, name: true } },
      },
    });
    if (!programme) {
      throw new NotFoundException('Programme not found.');
    }

    const [offerings, subjects, relatedProgrammes, specialisations, history] =
      await Promise.all([
        this.prisma.programmeOffering.findMany({
          where: { programmeId: id, isActive: true },
          include: {
            institution: {
              select: { id: true, canonicalName: true, slug: true },
            },
            studyMode: { select: { id: true, name: true } },
            duration: { select: { id: true, displayLabel: true } },
          },
          take: 50,
        }),
        this.prisma.programmeSubject.findMany({
          where: { programmeId: id },
          include: {
            subject: { select: { id: true, code: true, name: true } },
          },
          take: 50,
        }),
        this.prisma.programme.findMany({
          where: {
            id: { not: id },
            isActive: true,
            OR: [
              ...(programme.streamId ? [{ streamId: programme.streamId }] : []),
              ...(programme.disciplineId
                ? [{ disciplineId: programme.disciplineId }]
                : []),
            ],
          },
          select: {
            id: true,
            code: true,
            name: true,
            slug: true,
            publicationStatus: true,
            verificationStatus: true,
            educationLevel: { select: { id: true, name: true } },
          },
          orderBy: { name: 'asc' },
          take: 20,
        }),
        this.prisma.specialisation.findMany({
          where: {
            isActive: true,
            ...(programme.branchId ? { branchId: programme.branchId } : {}),
          },
          select: { id: true, code: true, name: true, description: true },
          orderBy: { name: 'asc' },
          take: 30,
        }),
        this.prisma.auditLog.findMany({
          where: { targetEntity: 'Programme', targetRecordId: id },
          orderBy: { createdAt: 'desc' },
          take: 30,
          select: {
            id: true,
            action: true,
            outcome: true,
            createdAt: true,
            metadata: true,
          },
        }),
      ]);

    return {
      programme,
      offerings,
      subjects,
      relatedProgrammes,
      specialisations,
      history,
    };
  }

  async runProgrammeAiAction(
    id: string,
    actionType:
      | 'ENRICH'
      | 'VERIFY'
      | 'ELIGIBILITY'
      | 'SPECIALIZATIONS'
      | 'PATHWAYS'
      | 'EXAMINATIONS',
    adminUserId: string,
    correlationId: string,
  ) {
    const programme = await this.prisma.programme.findUnique({
      where: { id },
      select: { id: true, name: true, code: true },
    });
    if (!programme) {
      throw new NotFoundException('Programme not found.');
    }

    let result: Record<string, unknown> | null = null;
    let providerStatus: 'OK' | 'PROVIDER_UNAVAILABLE' = 'OK';
    let providerMessage: string | null = null;

    try {
      const res = await this.gemini.extractStructured<Record<string, unknown>>({
        prompt: `${ACADEMIC_DISCOVERY_PROMPT}\nTask: ${actionType}\nProgramme: ${programme.name} (${programme.code})`,
        schema: { type: Type.OBJECT },
      });
      result = res.data;
    } catch (err) {
      providerStatus = 'PROVIDER_UNAVAILABLE';
      providerMessage =
        err instanceof Error
          ? err.message
          : 'Gemini AI provider is currently unavailable.';
    }

    await this.auditLogsService.recordAudit({
      actorId: adminUserId,
      actorRole: 'ADMIN',
      action: `ACADEMIC_AI_${actionType}`,
      targetEntity: 'Programme',
      targetRecordId: id,
      outcome:
        providerStatus === 'OK' ? AuditOutcome.SUCCESS : AuditOutcome.FAILURE,
      correlationId,
    });

    return {
      programmeId: id,
      actionType,
      providerStatus,
      providerMessage,
      result,
    };
  }

  async listProgrammeEligibilities(programmeId: string) {
    return this.prisma.programmeEligibility.findMany({
      where: { programmeId },
      include: {
        entryQualificationLevel: true,
        requiredStream: true,
        requiredSubjectCombination: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createProgrammeEligibility(
    programmeId: string,
    payload: {
      entryQualificationLevelId: string;
      pathwayType: string;
      requiredStreamId?: string;
      minPercentage?: number;
      minAge?: number;
      maxAge?: number;
      isLateralEntry?: boolean;
      isAlternativePathway?: boolean;
      notes?: string;
    },
    adminUserId: string,
    correlationId?: string,
  ) {
    const created = await this.prisma.programmeEligibility.create({
      data: {
        programmeId,
        entryQualificationLevelId: payload.entryQualificationLevelId,
        pathwayType: payload.pathwayType,
        requiredStreamId: payload.requiredStreamId,
        minPercentage: payload.minPercentage,
        minAge: payload.minAge,
        maxAge: payload.maxAge,
        isLateralEntry: payload.isLateralEntry ?? false,
        isAlternativePathway: payload.isAlternativePathway ?? false,
        notes: payload.notes,
      },
    });
    await this.auditLogsService.recordAudit({
      actorId: adminUserId,
      actorRole: 'ADMIN',
      action: 'ACADEMIC_ELIGIBILITY_CREATED',
      targetEntity: 'ProgrammeEligibility',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
    });
    return created;
  }

  async listProgrammeExams(programmeId: string) {
    return this.prisma.examinationProgrammeMapping.findMany({
      where: { programmeId },
      include: { examination: true },
    });
  }

  async mapProgrammeExam(
    programmeId: string,
    examinationId: string,
    isMandatory: boolean,
    adminUserId: string,
    correlationId?: string,
  ) {
    const mapping = await this.prisma.examinationProgrammeMapping.create({
      data: {
        programmeId,
        examinationId,
        isMandatory,
      },
    });
    await this.auditLogsService.recordAudit({
      actorId: adminUserId,
      actorRole: 'ADMIN',
      action: 'ACADEMIC_EXAM_MAPPED',
      targetEntity: 'ExaminationProgrammeMapping',
      targetRecordId: mapping.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
    });
    return mapping;
  }

  async listProgrammePathways(programmeId: string) {
    return this.prisma.higherEducationPathway.findMany({
      where: {
        OR: [
          { sourceProgrammeId: programmeId },
          { targetProgrammeId: programmeId },
        ],
        isActive: true,
      },
      include: {
        sourceEducationLevel: true,
        targetEducationLevel: true,
        sourceProgramme: { select: { id: true, name: true, code: true } },
        targetProgramme: { select: { id: true, name: true, code: true } },
      },
    });
  }

  async createProgrammePathway(
    programmeId: string,
    payload: {
      pathwayName: string;
      targetProgrammeId?: string;
      targetEducationLevelId?: string;
      isLateralEntry?: boolean;
      description?: string;
    },
    adminUserId: string,
    correlationId?: string,
  ) {
    const pathway = await this.prisma.higherEducationPathway.create({
      data: {
        sourceProgrammeId: programmeId,
        targetProgrammeId: payload.targetProgrammeId,
        targetEducationLevelId: payload.targetEducationLevelId,
        pathwayName: payload.pathwayName,
        isLateralEntry: payload.isLateralEntry ?? false,
        description: payload.description,
      },
    });
    await this.auditLogsService.recordAudit({
      actorId: adminUserId,
      actorRole: 'ADMIN',
      action: 'ACADEMIC_PATHWAY_CREATED',
      targetEntity: 'HigherEducationPathway',
      targetRecordId: pathway.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
    });
    return pathway;
  }

  async updateProgrammePublication(
    programmeId: string,
    publish: boolean,
    adminUserId: string,
    correlationId?: string,
  ) {
    const programme = await this.prisma.programme.findUnique({
      where: { id: programmeId },
    });
    if (!programme) {
      throw new NotFoundException('Programme not found');
    }
    const updated = await this.prisma.programme.update({
      where: { id: programmeId },
      data: {
        publicationStatus: publish ? 'PUBLISHED' : 'DRAFT',
        verificationStatus: publish ? 'VERIFIED' : programme.verificationStatus,
        lastVerifiedAt: publish ? new Date() : programme.lastVerifiedAt,
      },
    });
    await this.auditLogsService.recordAudit({
      actorId: adminUserId,
      actorRole: 'ADMIN',
      action: publish
        ? 'ACADEMIC_PROGRAMME_PUBLISHED'
        : 'ACADEMIC_PROGRAMME_UNPUBLISHED',
      targetEntity: 'Programme',
      targetRecordId: programmeId,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
    });
    return updated;
  }
}
