import { InjectQueue } from '@nestjs/bullmq';
import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import { createHash } from 'node:crypto';
import { AppException, ErrorCode } from '../../../common';
import {
  PredictorJobStatus,
  type Prisma,
  ShortlistEntityType,
} from '../../../generated/prisma/client';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { RedisService } from '../../../infrastructure/redis/redis.service';
import {
  type CreatePredictionDto,
  type GetFiltersQueryDto,
  type ListPredictorHistoryQueryDto,
  type SavePredictedCollegeDto,
} from '../dto/predictors.dto';
import {
  COUNSELLING_AUTHORITIES,
  EXAMINATIONS_REGISTRY,
  getCounsellingAuthoritiesForProgrammeAndExam,
  PREDICTOR_CACHE_TTLS,
  PREDICTOR_METHODOLOGY_VERSION,
  PREDICTOR_QUEUE_NAME,
  SUPPORTED_PROGRAMME_CODES,
  SUPPORTED_PROGRAMMES_REGISTRY,
  type SupportedProgrammeCode,
} from '../predictors.constants';
import { AdmissionDataResearchService } from './admission-data-research.service';
import { PredictionCalculationService } from './prediction-calculation.service';
import { PredictionExplanationService } from './prediction-explanation.service';
import { PredictorEligibilityService } from './predictor-eligibility.service';

@Injectable()
export class CollegePredictorService {
  private readonly logger = new Logger(CollegePredictorService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    @InjectQueue(PREDICTOR_QUEUE_NAME)
    private readonly predictorQueue: Queue,
    private readonly eligibilityService: PredictorEligibilityService,
    private readonly researchService: AdmissionDataResearchService,
    private readonly calculationService: PredictionCalculationService,
    private readonly explanationService: PredictionExplanationService,
  ) {}

  async getSupportedProgrammes() {
    const dbProgrammes = await this.prisma.programme.findMany({
      where: { isActive: true },
      select: { id: true, code: true, name: true, shortName: true },
    });

    const programmes = SUPPORTED_PROGRAMME_CODES.map((code) => {
      const spec = SUPPORTED_PROGRAMMES_REGISTRY[code];
      const matched = dbProgrammes.find(
        (p) =>
          p.code.toUpperCase() === code ||
          p.shortName?.toUpperCase() === spec.shortName.toUpperCase(),
      );
      return {
        ...spec,
        programmeId: matched?.id ?? null,
      };
    });

    return {
      programmes,
      total: programmes.length,
    };
  }

  async getDynamicFilters(query: GetFiltersQueryDto) {
    const programme = SUPPORTED_PROGRAMMES_REGISTRY[query.programmeCode];
    if (!programme) {
      throw new AppException('Unsupported programme selected.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    const examinationCode =
      query.examinationCode &&
      programme.supportedExaminations.includes(query.examinationCode)
        ? query.examinationCode
        : programme.defaultExamination;

    const examSpec = EXAMINATIONS_REGISTRY[examinationCode];
    const authorities = getCounsellingAuthoritiesForProgrammeAndExam(
      query.programmeCode,
      examinationCode,
    );

    const selectedAuthorityCode =
      query.counsellingAuthority &&
      authorities.some((a) => a.code === query.counsellingAuthority)
        ? query.counsellingAuthority
        : (authorities[0]?.code ?? 'INSTITUTION_DIRECT');

    const authoritySpec =
      COUNSELLING_AUTHORITIES[selectedAuthorityCode] ??
      COUNSELLING_AUTHORITIES.INSTITUTION_DIRECT;

    const [
      states,
      institutionTypes,
      ownerships,
      dbSpecialisations,
      dbBranches,
      allCustomFields,
    ] = await Promise.all([
      this.prisma.stateUnionTerritory.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true },
      }),
      this.prisma.institutionType.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true },
      }),
      this.prisma.institutionOwnership.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true },
      }),
      programme.supportsSpecialization
        ? this.prisma.programmeOffering.findMany({
            where: {
              isActive: true,
              publicationStatus: 'PUBLISHED',
              programme: {
                OR: [
                  {
                    code: { equals: query.programmeCode, mode: 'insensitive' },
                  },
                  {
                    shortName: {
                      equals: programme.shortName,
                      mode: 'insensitive',
                    },
                  },
                ],
              },
            },
            select: {
              programme: {
                select: {
                  specialisation: { select: { name: true } },
                  branch: { select: { name: true } },
                },
              },
            },
            take: 100,
          })
        : Promise.resolve([]),
      programme.supportsSpecialization
        ? this.prisma.specialisation.findMany({
            where: { isActive: true },
            orderBy: { name: 'asc' },
            select: { name: true },
            take: 100,
          })
        : Promise.resolve([]),
      this.prisma.predictorFieldDefinition.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      }),
    ]);

    const dynamicFields = allCustomFields
      .filter((f) => {
        const matchesProg =
          f.programmeCodes.length === 0 ||
          f.programmeCodes.includes(query.programmeCode);
        const matchesExam =
          f.examinationCodes.length === 0 ||
          f.examinationCodes.includes(examinationCode);
        return matchesProg && matchesExam;
      })
      .map((f) => ({
        id: f.id,
        fieldKey: f.fieldKey,
        label: f.label,
        fieldType: f.fieldType,
        section: f.section,
        programmeCodes: f.programmeCodes,
        examinationCodes: f.examinationCodes,
        placeholder: f.placeholder,
        helpText: f.helpText,
        options: f.options,
        minValue: f.minValue ? Number(f.minValue) : null,
        maxValue: f.maxValue ? Number(f.maxValue) : null,
        isRequired: f.isRequired,
        sortOrder: f.sortOrder,
      }));

    const verifiedSpecializations = Array.from(
      new Set([
        ...dbSpecialisations
          .map(
            (o) =>
              o.programme.specialisation?.name ??
              o.programme.branch?.name ??
              null,
          )
          .filter((v): v is string => Boolean(v)),
        ...dbBranches.map((s) => s.name),
      ]),
    ).sort();

    return {
      programme,
      examinations: programme.supportedExaminations
        .map((c) => EXAMINATIONS_REGISTRY[c])
        .filter(Boolean),
      selectedExamination: examSpec,
      counsellingAuthorities: authorities,
      selectedAuthority: authoritySpec,
      quotas: authoritySpec.quotas,
      categories: authoritySpec.categories,
      rounds: authoritySpec.rounds,
      states,
      institutionTypes,
      ownerships,
      verifiedSpecializations,
      dynamicFields,
    };
  }

  async getStudentProfilePrefill(userId: string) {
    const profile = await this.prisma.studentProfile.findUnique({
      where: { userId },
      include: {
        domicileState: { select: { id: true, code: true, name: true } },
        state: { select: { id: true, code: true, name: true } },
        educationHistories: {
          orderBy: { completionYear: 'desc' },
          include: {
            educationLevel: { select: { code: true, name: true } },
            educationBoard: { select: { name: true } },
            stream: { select: { name: true } },
            programme: { select: { code: true, shortName: true, name: true } },
          },
        },
        examinationRecords: {
          orderBy: { academicYear: 'desc' },
          include: {
            examination: {
              select: { code: true, shortName: true, name: true },
            },
          },
        },
        educationPreference: {
          include: {
            preferredStates: {
              include: { state: { select: { code: true, name: true } } },
            },
            preferredInstitutionTypes: {
              include: { institutionType: { select: { name: true } } },
            },
            preferredOwnerships: {
              include: { ownership: { select: { name: true } } },
            },
            preferredProgrammes: {
              include: {
                programme: { select: { code: true, shortName: true } },
              },
            },
          },
        },
      },
    });

    if (!profile) {
      return {
        hasProfile: false,
        domicileStateCode: null,
        domicileStateName: null,
        academicDetails: {},
        examinationRecords: [],
        preferences: {},
      };
    }

    const class12 = profile.educationHistories.find(
      (h) =>
        h.educationLevel.code.includes('12') ||
        h.educationLevel.name.toLowerCase().includes('12') ||
        h.educationLevel.name.toLowerCase().includes('higher secondary'),
    );
    const graduation = profile.educationHistories.find(
      (h) =>
        h.educationLevel.code.includes('UG') ||
        h.educationLevel.name.toLowerCase().includes('undergraduate') ||
        h.educationLevel.name.toLowerCase().includes('bachelor'),
    );

    const mappedExams = profile.examinationRecords.map((r) => ({
      examinationCode:
        r.examination?.code?.toUpperCase() ??
        r.customExaminationName?.toUpperCase() ??
        null,
      examinationName:
        r.examination?.shortName ??
        r.examination?.name ??
        r.customExaminationName ??
        'Exam',
      academicYear: r.academicYear,
      score: r.score ? Number(r.score) : null,
      maxScore: r.maxScore ? Number(r.maxScore) : null,
      percentile: r.percentile ? Number(r.percentile) : null,
      rank: r.rank,
    }));

    return {
      hasProfile: true,
      domicileStateCode:
        profile.domicileState?.code ?? profile.state?.code ?? null,
      domicileStateName:
        profile.domicileState?.name ?? profile.state?.name ?? null,
      academicDetails: {
        class12Percentage: class12?.percentage
          ? Number(class12.percentage)
          : undefined,
        class12Board:
          class12?.educationBoard?.name ??
          class12?.customBoardName ??
          undefined,
        class12Stream: class12?.stream?.name ?? undefined,
        graduationPercentage: graduation?.percentage
          ? Number(graduation.percentage)
          : undefined,
        graduationCgpa: graduation?.cgpa ? Number(graduation.cgpa) : undefined,
        graduationQualification:
          graduation?.programme?.shortName ??
          graduation?.tradeOrCourseName ??
          undefined,
      },
      examinationRecords: mappedExams,
      preferences: {
        maxAnnualTuitionFee: profile.educationPreference?.maxAnnualBudget
          ? Number(profile.educationPreference.maxAnnualBudget)
          : undefined,
        preferredStates:
          profile.educationPreference?.preferredStates.map(
            (s) => s.state.name,
          ) ?? [],
        preferredProgrammes:
          profile.educationPreference?.preferredProgrammes
            .map((p) => p.programme.code)
            .filter((c): c is SupportedProgrammeCode =>
              (SUPPORTED_PROGRAMME_CODES as readonly string[]).includes(c),
            ) ?? [],
        ownershipTypes:
          profile.educationPreference?.preferredOwnerships.map(
            (o) => o.ownership.name,
          ) ?? [],
        institutionTypes:
          profile.educationPreference?.preferredInstitutionTypes.map(
            (t) => t.institutionType.name,
          ) ?? [],
      },
    };
  }

  async createPredictionJob(dto: CreatePredictionDto, userId?: string) {
    this.eligibilityService.validateInputDto(dto);
    await this.validateCustomFields(dto);

    const requestHash = this.buildRequestHash(dto, userId);

    // Prevent duplicate prediction jobs from repeated clicks within 2 minutes
    const existingActive = await this.prisma.predictorRequest.findFirst({
      where: {
        requestHash,
        createdAt: { gte: new Date(Date.now() - 2 * 60 * 1000) },
        jobStatus: {
          in: [
            PredictorJobStatus.QUEUED,
            PredictorJobStatus.CHECKING_ELIGIBILITY,
            PredictorJobStatus.RESEARCHING_SOURCES,
            PredictorJobStatus.ANALYSING_CUTOFFS,
            PredictorJobStatus.PREPARING_RESULTS,
          ],
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existingActive) {
      return {
        requestId: existingActive.id,
        jobStatus: existingActive.jobStatus,
        progressPercent: existingActive.progressPercent,
        progressStage: existingActive.progressStage,
        deduplicated: true,
      };
    }

    // Check 30-minute completed prediction cache in DB
    const recentCompleted = await this.prisma.predictorRequest.findFirst({
      where: {
        requestHash,
        jobStatus: PredictorJobStatus.COMPLETED,
        completedAt: {
          gte: new Date(
            Date.now() - PREDICTOR_CACHE_TTLS.PREDICTION_RESULT_SEC * 1000,
          ),
        },
      },
      orderBy: { completedAt: 'desc' },
    });

    if (recentCompleted) {
      return {
        requestId: recentCompleted.id,
        jobStatus: recentCompleted.jobStatus,
        progressPercent: 100,
        progressStage: 'Completed (Cached)',
        deduplicated: true,
      };
    }

    const dbProgramme = await this.prisma.programme.findFirst({
      where: {
        OR: [
          { code: { equals: dto.programmeCode, mode: 'insensitive' } },
          {
            shortName: {
              equals:
                SUPPORTED_PROGRAMMES_REGISTRY[dto.programmeCode].shortName,
              mode: 'insensitive',
            },
          },
        ],
      },
      select: { id: true },
    });

    const created = await this.prisma.predictorRequest.create({
      data: {
        userId: userId ?? null,
        programmeId: dbProgramme?.id ?? null,
        programmeCode: dto.programmeCode,
        admissionYear: dto.admissionYear,
        examinationCode: dto.examinationCode,
        examinationYear: dto.examinationYear,
        requestHash,
        normalizedInputs: this.toJsonValue({
          score: dto.score ?? null,
          maxScore: dto.maxScore ?? null,
          allIndiaRank: dto.allIndiaRank ?? null,
          stateRank: dto.stateRank ?? null,
          categoryRank: dto.categoryRank ?? null,
          percentile: dto.percentile ?? null,
          category: dto.category,
          subcategory: dto.subcategory ?? null,
          pwdReservation: dto.pwdReservation ?? false,
          counsellingAuthority: dto.counsellingAuthority ?? null,
          quota: dto.quota ?? null,
          counsellingRound: dto.counsellingRound ?? null,
          academicDetails: dto.academicDetails ?? {},
          customFields: dto.customFields ?? {},
        }),
        preferences: this.toJsonValue(dto.preferences ?? {}),
        jobStatus: PredictorJobStatus.QUEUED,
        progressPercent: 5,
        progressStage: 'Queued for analysis',
        methodologyVersion: PREDICTOR_METHODOLOGY_VERSION,
      },
    });

    try {
      await this.predictorQueue.add(
        'run-prediction',
        { requestId: created.id, dto },
        {
          jobId: created.id,
          removeOnComplete: 50,
          removeOnFail: 50,
        },
      );
    } catch (err) {
      this.logger.warn(
        `BullMQ enqueue failed (${err instanceof Error ? err.message : String(err)}), executing inline`,
      );
      await this.executePredictionJob(created.id, dto);
    }

    return {
      requestId: created.id,
      jobStatus: created.jobStatus,
      progressPercent: created.progressPercent,
      progressStage: created.progressStage,
      deduplicated: false,
    };
  }

  async executePredictionJob(requestId: string, dto: CreatePredictionDto) {
    try {
      await this.updateJobProgress(
        requestId,
        PredictorJobStatus.CHECKING_ELIGIBILITY,
        15,
        'Checking eligibility',
      );
      const eligibility = this.eligibilityService.evaluateEligibility(dto);

      await this.updateJobProgress(
        requestId,
        PredictorJobStatus.RESEARCHING_SOURCES,
        45,
        'Retrieving latest admission information',
      );
      const research = await this.researchService.gatherAdmissionData(
        dto,
        eligibility,
      );

      await this.updateJobProgress(
        requestId,
        PredictorJobStatus.ANALYSING_CUTOFFS,
        75,
        'Analysing historical cutoffs',
      );
      const computed = this.calculationService.computePredictions({
        dto,
        eligibility,
        records: research.records,
      });

      await this.updateJobProgress(
        requestId,
        PredictorJobStatus.PREPARING_RESULTS,
        90,
        'Preparing college recommendations',
      );
      const explanations = await this.explanationService.generateExplanations({
        dto,
        predictions: computed.predictions,
      });

      const summaryPayload = {
        ...computed.summary,
        eligible: eligibility.eligible,
        eligibilityReasons: eligibility.reasons,
        eligibilityWarnings: eligibility.warnings,
        resolvedAuthority: eligibility.resolvedAuthority,
        resolvedQuota: eligibility.resolvedQuota,
        resolvedCategory: eligibility.resolvedCategory,
        dbRecordCount: research.dbRecordCount,
        aiRecordCount: research.aiRecordCount,
        rejectedAiCount: research.rejectedAiCount,
        cacheHit: research.cacheHit,
        researchNote: research.researchNote,
        insufficientDataMessage:
          computed.predictions.length === 0
            ? 'Insufficient verified admission data to generate a reliable prediction for these filters.'
            : null,
      };

      await this.prisma.$transaction(async (tx) => {
        await tx.predictorDataSnapshot.create({
          data: {
            requestId,
            programmeCode: dto.programmeCode,
            examinationCode: dto.examinationCode,
            admissionYear: dto.admissionYear,
            sourceCount: research.sources.length,
            dbRecordCount: research.dbRecordCount,
            aiRecordCount: research.aiRecordCount,
            snapshotData: this.toJsonValue({
              methodologyVersion: PREDICTOR_METHODOLOGY_VERSION,
              eligibility,
              recordCount: research.records.length,
              recordsSample: research.records.slice(0, 100),
            }),
          },
        });

        if (research.sources.length > 0) {
          await tx.predictorSource.createMany({
            data: research.sources.map((s) => ({
              requestId,
              title: s.title,
              url: s.url,
              domain: s.domain,
              authorityName: s.authorityName,
              isOfficial: s.isOfficial,
              verificationStatus: s.verificationStatus,
              publicationDate: s.publicationDate,
              supportingSnippet: s.supportingSnippet,
            })),
          });
        }

        if (computed.predictions.length > 0) {
          await tx.predictorResult.createMany({
            data: computed.predictions.map((p) => ({
              requestId,
              institutionId: p.institutionId,
              institutionName: p.institutionName.slice(0, 250),
              city: p.city?.slice(0, 120) ?? null,
              state: p.state?.slice(0, 120) ?? null,
              institutionType: p.institutionType?.slice(0, 90) ?? null,
              ownershipType: p.ownershipType?.slice(0, 90) ?? null,
              programmeCode: p.programmeCode,
              programmeName: p.programmeName.slice(0, 250),
              specialization: p.specialization?.slice(0, 250) ?? null,
              examinationCode: p.examinationCode,
              counsellingAuthority:
                p.counsellingAuthority?.slice(0, 180) ?? null,
              quota: p.quota?.slice(0, 120) ?? null,
              category: p.category?.slice(0, 120) ?? null,
              admissionChance: p.admissionChance,
              dataConfidence: p.dataConfidence,
              latestCutoffRank: p.latestCutoffRank,
              latestCutoffScore: p.latestCutoffScore,
              latestCutoffPercentile: p.latestCutoffPercentile,
              latestCutoffYear: p.latestCutoffYear,
              historicalCutoffs: this.toJsonValue(p.historicalCutoffs),
              forecastRange: p.forecastRange
                ? this.toJsonValue(p.forecastRange)
                : undefined,
              annualTuitionFee: p.annualTuitionFee,
              seatIntake: p.seatIntake,
              aiExplanation:
                explanations.get(p.institutionName.toLowerCase().trim()) ??
                null,
              sourceUrl: p.sourceUrl?.slice(0, 1000) ?? null,
              lastVerifiedAt: research.dataFreshnessAt,
              needsAdminVerification: p.needsAdminVerification,
              rankScore: p.rankScore,
            })),
          });
        }

        await tx.predictorRequest.update({
          where: { id: requestId },
          data: {
            jobStatus: PredictorJobStatus.COMPLETED,
            progressPercent: 100,
            progressStage: 'Completed',
            geminiUsed: research.geminiUsed,
            fallbackUsed: research.fallbackUsed,
            dataFreshnessAt: research.dataFreshnessAt,
            completedAt: new Date(),
            summary: this.toJsonValue(summaryPayload),
          },
        });
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Prediction processing failed';
      this.logger.error(`Prediction job ${requestId} failed: ${msg}`);
      await this.prisma.predictorRequest.update({
        where: { id: requestId },
        data: {
          jobStatus: PredictorJobStatus.FAILED,
          progressPercent: 100,
          progressStage: 'Failed',
          errorMessage: msg.slice(0, 500),
        },
      });
    }
  }

  async getJobStatus(requestId: string, userId?: string) {
    const req = await this.prisma.predictorRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        userId: true,
        jobStatus: true,
        progressPercent: true,
        progressStage: true,
        errorMessage: true,
        completedAt: true,
      },
    });
    if (!req) {
      throw new AppException('Prediction job not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    if (req.userId && req.userId !== userId) {
      throw new AppException('You do not have access to this prediction job.', {
        statusCode: HttpStatus.FORBIDDEN,
        code: ErrorCode.FORBIDDEN,
      });
    }
    return req;
  }

  async getPredictionResults(requestId: string, userId?: string) {
    const req = await this.prisma.predictorRequest.findUnique({
      where: { id: requestId },
      include: {
        sources: {
          orderBy: [{ isOfficial: 'desc' }, { retrievedAt: 'desc' }],
        },
        results: {
          orderBy: { rankScore: 'desc' },
          include: {
            institution: {
              select: { id: true, slug: true, canonicalName: true },
            },
          },
        },
      },
    });

    if (!req) {
      throw new AppException('Prediction result not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    if (req.userId && req.userId !== userId) {
      throw new AppException(
        'You do not have access to this prediction result.',
        { statusCode: HttpStatus.FORBIDDEN, code: ErrorCode.FORBIDDEN },
      );
    }

    return {
      request: {
        id: req.id,
        programmeCode: req.programmeCode,
        admissionYear: req.admissionYear,
        examinationCode: req.examinationCode,
        examinationYear: req.examinationYear,
        normalizedInputs: req.normalizedInputs,
        preferences: req.preferences,
        jobStatus: req.jobStatus,
        progressPercent: req.progressPercent,
        progressStage: req.progressStage,
        methodologyVersion: req.methodologyVersion,
        geminiUsed: req.geminiUsed,
        fallbackUsed: req.fallbackUsed,
        dataFreshnessAt: req.dataFreshnessAt,
        summary: req.summary,
        createdAt: req.createdAt,
        completedAt: req.completedAt,
      },
      sources: req.sources,
      results: req.results.map((r) => ({
        ...r,
        latestCutoffScore: r.latestCutoffScore
          ? Number(r.latestCutoffScore)
          : null,
        latestCutoffPercentile: r.latestCutoffPercentile
          ? Number(r.latestCutoffPercentile)
          : null,
        annualTuitionFee: r.annualTuitionFee
          ? Number(r.annualTuitionFee)
          : null,
        institutionSlug: r.institution?.slug ?? null,
      })),
    };
  }

  async listHistory(userId: string, query: ListPredictorHistoryQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 15;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.predictorRequest.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          programmeCode: true,
          admissionYear: true,
          examinationCode: true,
          examinationYear: true,
          jobStatus: true,
          geminiUsed: true,
          fallbackUsed: true,
          summary: true,
          createdAt: true,
          completedAt: true,
          _count: { select: { results: true } },
        },
      }),
      this.prisma.predictorRequest.count({ where: { userId } }),
    ]);

    return {
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async savePredictedCollege(
    resultId: string,
    userId: string,
    dto: SavePredictedCollegeDto,
  ) {
    const result = await this.prisma.predictorResult.findUnique({
      where: { id: resultId },
      include: { request: { select: { userId: true } } },
    });

    if (!result) {
      throw new AppException('Prediction result item not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    if (result.request.userId && result.request.userId !== userId) {
      throw new AppException('You do not own this prediction result.', {
        statusCode: HttpStatus.FORBIDDEN,
        code: ErrorCode.FORBIDDEN,
      });
    }

    await this.prisma.predictorResult.update({
      where: { id: resultId },
      data: { isSaved: true },
    });

    let shortlistItemId: string | null = null;
    if (result.institutionId) {
      const studentProfile = await this.prisma.studentProfile.findUnique({
        where: { userId },
        select: { id: true },
      });
      if (studentProfile) {
        const existing = await this.prisma.studentShortlistItem.findFirst({
          where: {
            studentProfileId: studentProfile.id,
            entityType: ShortlistEntityType.INSTITUTION,
            entityId: result.institutionId,
          },
        });
        if (existing) {
          shortlistItemId = existing.id;
        } else {
          const created = await this.prisma.studentShortlistItem.create({
            data: {
              studentProfileId: studentProfile.id,
              entityType: ShortlistEntityType.INSTITUTION,
              entityId: result.institutionId,
              institutionId: result.institutionId,
              notes:
                dto.notes ??
                `Saved from AI College Predictor (${result.programmeCode} — ${result.admissionChance} chance)`,
            },
          });
          shortlistItemId = created.id;
        }
      }
    }

    return {
      resultId,
      isSaved: true,
      shortlistItemId,
      needsAdminVerification: result.needsAdminVerification,
    };
  }

  async deleteHistory(requestId: string, userId: string) {
    const req = await this.prisma.predictorRequest.findUnique({
      where: { id: requestId },
      select: { id: true, userId: true },
    });
    if (!req) {
      throw new AppException('Prediction history item not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    if (req.userId !== userId) {
      throw new AppException(
        'You do not have permission to delete this prediction history.',
        { statusCode: HttpStatus.FORBIDDEN, code: ErrorCode.FORBIDDEN },
      );
    }
    await this.prisma.predictorRequest.delete({ where: { id: requestId } });
    return { deleted: true, id: requestId };
  }

  private async validateCustomFields(dto: CreatePredictionDto) {
    const activeFields = await this.prisma.predictorFieldDefinition.findMany({
      where: { isActive: true },
    });
    const applicable = activeFields.filter(
      (f) =>
        (f.programmeCodes.length === 0 ||
          f.programmeCodes.includes(dto.programmeCode)) &&
        (f.examinationCodes.length === 0 ||
          f.examinationCodes.includes(dto.examinationCode)),
    );
    const provided = dto.customFields ?? {};

    for (const field of applicable) {
      const val = provided[field.fieldKey];
      const isEmpty = val === undefined || val === null || val === '';
      if (field.isRequired && isEmpty) {
        throw new AppException(`"${field.label}" is required.`, {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        });
      }
      if (!isEmpty && field.fieldType === 'NUMBER') {
        const num = Number(val);
        if (Number.isNaN(num)) {
          throw new AppException(`"${field.label}" must be a valid number.`, {
            statusCode: HttpStatus.BAD_REQUEST,
            code: ErrorCode.BAD_REQUEST,
          });
        }
        if (field.minValue !== null && num < Number(field.minValue)) {
          throw new AppException(
            `"${field.label}" must be at least ${Number(field.minValue)}.`,
            { statusCode: HttpStatus.BAD_REQUEST, code: ErrorCode.BAD_REQUEST },
          );
        }
        if (field.maxValue !== null && num > Number(field.maxValue)) {
          throw new AppException(
            `"${field.label}" cannot exceed ${Number(field.maxValue)}.`,
            { statusCode: HttpStatus.BAD_REQUEST, code: ErrorCode.BAD_REQUEST },
          );
        }
      }
    }
  }

  private async updateJobProgress(
    requestId: string,
    jobStatus: PredictorJobStatus,
    progressPercent: number,
    progressStage: string,
  ) {
    await this.prisma.predictorRequest.update({
      where: { id: requestId },
      data: { jobStatus, progressPercent, progressStage },
    });
  }

  private toJsonValue(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  }

  private buildRequestHash(dto: CreatePredictionDto, userId?: string): string {
    return createHash('sha256')
      .update(
        JSON.stringify({
          userId: userId ?? 'anon',
          dto,
          v: PREDICTOR_METHODOLOGY_VERSION,
        }),
      )
      .digest('hex');
  }
}
