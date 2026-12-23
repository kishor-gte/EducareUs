import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException, createPaginatedResult, ErrorCode } from '../../common';
import {
  AuditOutcome,
  ComparisonMode,
  Prisma,
} from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { sanitizePlainText } from '../shortlist/dto/shortlist.dto';
import {
  buildComparisonRow,
  type ComparisonCell,
  type ComparisonSection,
  computeMedian,
  formatInr,
} from './comparison-comparability.util';
import {
  type CompareContextDto,
  type CompareEntitiesDto,
  type CreateSavedComparisonDto,
  type SearchOfferingsQueryDto,
  type UpdateSavedComparisonDto,
} from './dto/comparison.dto';

export const COMPARISON_MIN_ITEMS = 2;
export const COMPARISON_MAX_ITEMS =
  Number(process.env.COMPARISON_MAX_ITEMS) || 4;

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

export interface ComparisonAvailableFilters {
  academicSessions: Array<{ id: string; name: string }>;
  examinations: Array<{ id: string; name: string }>;
  quotas: Array<{ id: string; name: string }>;
  reservationCategories: Array<{ id: string; name: string }>;
  counsellingRounds: Array<{ id: string; name: string }>;
  programmes: Array<{ id: string; name: string }>;
}

export interface ComparisonPayload {
  mode: ComparisonMode;
  minItems: number;
  maxItems: number;
  entities: ComparisonEntityHeader[];
  availableFilters: ComparisonAvailableFilters;
  appliedContext: CompareContextDto;
  sections: ComparisonSection[];
}

function naCell(text = 'Not Available', note?: string): ComparisonCell {
  return { display: text, status: 'NOT_AVAILABLE', note: note ?? null };
}

function unavailCell(): ComparisonCell {
  return {
    display: 'Unavailable Record',
    status: 'UNAVAILABLE',
    note: 'This record is currently unpublished or archived.',
  };
}

function availCell(
  display: string,
  extra?: Partial<ComparisonCell>,
): ComparisonCell {
  return {
    display,
    status: 'AVAILABLE',
    ...extra,
  };
}

@Injectable()
export class ComparisonService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private validateEntityIds(entityIds: string[]) {
    if (
      entityIds.length < COMPARISON_MIN_ITEMS ||
      entityIds.length > COMPARISON_MAX_ITEMS
    ) {
      throw new AppException(
        `Select between ${COMPARISON_MIN_ITEMS} and ${COMPARISON_MAX_ITEMS} entities to compare.`,
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }
    const unique = new Set(entityIds);
    if (unique.size !== entityIds.length) {
      throw new AppException(
        'Duplicate entity selections are not permitted in comparison.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }
  }

  private async resolveStudentProfileId(userId: string): Promise<string> {
    const profile = await this.prisma.studentProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) {
      throw new AppException('Student profile not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    return profile.id;
  }

  async comparePublic(dto: CompareEntitiesDto): Promise<ComparisonPayload> {
    this.validateEntityIds(dto.entityIds);
    return this.buildComparison(dto.mode, dto.entityIds, dto, true);
  }

  async searchOfferings(query: SearchOfferingsQueryDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(30, Math.max(1, Number(query.limit) || 12));
    const skip = (page - 1) * limit;

    const where: Prisma.ProgrammeOfferingWhereInput = {
      isActive: true,
      programme: {
        isActive: true,
        ...(query.educationLevelId
          ? { educationLevelId: query.educationLevelId }
          : {}),
        ...(query.streamId ? { streamId: query.streamId } : {}),
      },
      institution: {
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
      ...(query.institutionId ? { institutionId: query.institutionId } : {}),
      ...(query.programmeId ? { programmeId: query.programmeId } : {}),
      ...(query.studyModeId ? { studyModeId: query.studyModeId } : {}),
    };

    const q = query.search?.trim();
    if (q) {
      where.OR = [
        {
          institution: {
            canonicalName: { contains: q, mode: 'insensitive' },
          },
        },
        {
          institution: {
            shortName: { contains: q, mode: 'insensitive' },
          },
        },
        {
          programme: {
            name: { contains: q, mode: 'insensitive' },
          },
        },
        {
          programme: {
            shortName: { contains: q, mode: 'insensitive' },
          },
        },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.programmeOffering.count({ where }),
      this.prisma.programmeOffering.findMany({
        where,
        skip,
        take: limit,
        orderBy: [
          { institution: { canonicalName: 'asc' } },
          { programme: { name: 'asc' } },
        ],
        select: {
          id: true,
          totalIntake: true,
          institution: {
            select: {
              id: true,
              canonicalName: true,
              shortName: true,
              slug: true,
              state: { select: { name: true } },
            },
          },
          programme: {
            select: {
              id: true,
              name: true,
              shortName: true,
              slug: true,
              educationLevel: { select: { name: true } },
              stream: { select: { name: true } },
            },
          },
          studyMode: { select: { name: true } },
          academicSession: { select: { name: true } },
        },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  private async buildComparison(
    mode: ComparisonMode,
    entityIds: string[],
    context: CompareContextDto,
    requireAllPublished: boolean,
  ): Promise<ComparisonPayload> {
    switch (mode) {
      case ComparisonMode.INSTITUTION:
        return this.compareInstitutions(
          entityIds,
          context,
          requireAllPublished,
        );
      case ComparisonMode.UNIVERSITY:
        return this.compareUniversities(
          entityIds,
          context,
          requireAllPublished,
        );
      case ComparisonMode.PROGRAMME:
        return this.compareProgrammes(entityIds, context, requireAllPublished);
      case ComparisonMode.PROGRAMME_OFFERING:
        return this.compareOfferings(entityIds, context, requireAllPublished);
    }
  }

  private async compareInstitutions(
    entityIds: string[],
    context: CompareContextDto,
    requireAllPublished: boolean,
  ): Promise<ComparisonPayload> {
    const rows = await this.prisma.educationalInstitution.findMany({
      where: { id: { in: entityIds } },
      include: {
        institutionType: { select: { name: true } },
        ownership: { select: { name: true } },
        state: { select: { name: true } },
        district: { select: { name: true } },
        parentUniversity: { select: { id: true, name: true, slug: true } },
        addresses: { take: 1, select: { city: { select: { name: true } } } },
        websites: {
          where: { isPrimary: true },
          take: 1,
          select: { url: true },
        },
        approvals: {
          where: { isCurrent: true },
          include: { authority: { select: { name: true, code: true } } },
        },
        accreditations: {
          where: { isCurrent: true },
          orderBy: { validFrom: 'desc' },
        },
        rankings: { orderBy: { academicYear: 'desc' } },
        facilities: { where: { isAvailable: true } },
        hostelFees: {
          include: { academicSession: { select: { id: true, name: true } } },
        },
        placementStats: {
          include: {
            academicSession: { select: { id: true, name: true } },
            offering: {
              select: {
                programme: {
                  select: { id: true, name: true, shortName: true },
                },
              },
            },
          },
          orderBy: { academicSession: { name: 'desc' } },
        },
        examMappings: {
          include: {
            examination: {
              select: {
                id: true,
                name: true,
                shortName: true,
                publicationStatus: true,
                isActive: true,
              },
            },
          },
        },
        programmeOfferings: {
          where: { isActive: true, programme: { isActive: true } },
          include: {
            programme: {
              select: {
                id: true,
                name: true,
                shortName: true,
                educationLevel: { select: { name: true } },
                stream: { select: { name: true } },
              },
            },
            studyMode: { select: { name: true } },
            admissionMethod: { select: { name: true } },
            feeStructures: {
              include: {
                academicSession: { select: { id: true, name: true } },
                quota: { select: { id: true, name: true } },
                reservationCategory: { select: { id: true, name: true } },
                components: {
                  include: { feeCategory: { select: { name: true } } },
                },
              },
            },
            seatMatrices: {
              include: {
                academicSession: { select: { id: true, name: true } },
              },
            },
            eligibilityRules: {
              select: {
                ruleDescription: true,
                minPercentage: true,
                programmeId: true,
              },
            },
            historicalCutoffs: {
              include: {
                academicSession: { select: { id: true, name: true } },
                examination: {
                  select: { id: true, name: true, shortName: true },
                },
                quota: { select: { id: true, name: true } },
                reservationCategory: { select: { id: true, name: true } },
                counsellingRound: { select: { id: true, roundName: true } },
              },
            },
          },
        },
      },
    });

    const rowMap = new Map(rows.map((r) => [r.id, r]));
    const ordered = entityIds.map((id) => rowMap.get(id) ?? null);

    const isEligible = (inst: (typeof rows)[number] | null) =>
      Boolean(
        inst &&
        inst.isActive &&
        inst.publicationStatus === 'PUBLISHED' &&
        inst.verificationStatus === 'VERIFIED',
      );

    if (requireAllPublished && ordered.some((r) => !isEligible(r))) {
      throw new AppException(
        'One or more selected institutions are not published or could not be found.',
        { statusCode: HttpStatus.NOT_FOUND, code: ErrorCode.NOT_FOUND },
      );
    }

    const filterCollector = this.collectFiltersFromOfferings(
      ordered.flatMap((inst) =>
        isEligible(inst) ? (inst?.programmeOfferings ?? []) : [],
      ),
    );

    const headers: ComparisonEntityHeader[] = entityIds.map((id, idx) => {
      const inst = ordered[idx];
      if (!inst || !isEligible(inst)) {
        return {
          id,
          mode: ComparisonMode.INSTITUTION,
          availability: 'UNAVAILABLE',
          title: 'Unavailable Institution',
          shortTitle: null,
          subtitle: 'Unpublished or archived',
          slug: null,
          detailUrl: null,
          badges: ['Unavailable'],
        };
      }
      return {
        id: inst.id,
        mode: ComparisonMode.INSTITUTION,
        availability: 'AVAILABLE',
        title: inst.canonicalName,
        shortTitle: inst.shortName,
        subtitle:
          [inst.district?.name, inst.state?.name].filter(Boolean).join(', ') ||
          'India',
        slug: inst.slug,
        detailUrl: `/colleges/${inst.slug}`,
        badges: [inst.institutionType.name, inst.ownership.name],
      };
    });

    const cellFor = (
      fn: (inst: (typeof rows)[number]) => ComparisonCell,
    ): ComparisonCell[] =>
      ordered.map((inst) =>
        inst && isEligible(inst) ? fn(inst) : unavailCell(),
      );

    // Precompute dynamic ranking contexts
    const rankingContexts = new Map<
      string,
      { agency: string; category: string; year: number }
    >();
    for (const inst of ordered) {
      if (!inst || !isEligible(inst)) continue;
      for (const rk of inst.rankings) {
        const key = `${rk.rankingAgency}::${rk.rankingCategory}::${rk.academicYear}`;
        if (!rankingContexts.has(key)) {
          rankingContexts.set(key, {
            agency: rk.rankingAgency,
            category: rk.rankingCategory,
            year: rk.academicYear,
          });
        }
      }
    }

    const matchOfferings = (inst: (typeof rows)[number]) =>
      inst.programmeOfferings.filter((o) =>
        context.programmeId ? o.programmeId === context.programmeId : true,
      );

    const selectFee = (inst: (typeof rows)[number]) => {
      const candidates = matchOfferings(inst).flatMap((o) =>
        o.feeStructures
          .filter((f) => {
            if (
              context.academicSessionId &&
              f.academicSessionId !== context.academicSessionId
            ) {
              return false;
            }
            if (context.quotaId && f.quotaId !== context.quotaId) return false;
            if (
              context.reservationCategoryId &&
              f.reservationCategoryId !== context.reservationCategoryId
            ) {
              return false;
            }
            return true;
          })
          .map((f) => ({
            ...f,
            programmeName: o.programme.shortName ?? o.programme.name,
            programmeId: o.programmeId,
          })),
      );
      return candidates[0] ?? null;
    };

    const selectedFees = ordered.map((inst) =>
      inst && isEligible(inst) ? selectFee(inst) : null,
    );
    const feeSessionSet = new Set(
      selectedFees.filter(Boolean).map((f) => f!.academicSessionId),
    );
    const feeContextComparable = feeSessionSet.size <= 1;

    const annualFeeCells: ComparisonCell[] = ordered.map((inst, idx) => {
      if (!inst || !isEligible(inst)) return unavailCell();
      const f = selectedFees[idx];
      if (!f) return naCell('Not Available');
      const amt = Number(f.totalAnnualAmount);
      const formatted = formatInr(amt) ?? 'Not Available';
      if (!feeContextComparable) {
        return {
          display: `${formatted}/yr (${f.academicSession.name} · ${f.programmeName})`,
          status: 'NOT_COMPARABLE',
          note: 'Fees come from different academic sessions — select a common session/programme filter to compare.',
        };
      }
      return availCell(`${formatted}/yr`, {
        numericValue: amt,
        comparableGroupKey: `ANNUAL::${f.academicSessionId}::${f.currencyCode}`,
        note: `${f.academicSession.name} · ${f.programmeName}${f.quota ? ` · ${f.quota.name}` : ''}`,
      });
    });

    const totalFeeCells: ComparisonCell[] = ordered.map((inst, idx) => {
      if (!inst || !isEligible(inst)) return unavailCell();
      const f = selectedFees[idx];
      if (!f || f.totalProgrammeAmount === null) return naCell('Not Available');
      const amt = Number(f.totalProgrammeAmount);
      const formatted = formatInr(amt) ?? 'Not Available';
      if (!feeContextComparable) {
        return {
          display: `${formatted} total (${f.academicSession.name} · ${f.programmeName})`,
          status: 'NOT_COMPARABLE',
          note: 'Total fees span differing sessions — select a common filter to compare.',
        };
      }
      return availCell(formatted, {
        numericValue: amt,
        comparableGroupKey: `TOTAL::${f.academicSessionId}::${f.currencyCode}`,
        note: `${f.academicSession.name} · ${f.programmeName}`,
      });
    });

    const feePeriod = context.feePeriod ?? 'ALL';
    const feeRows = [
      ...(feePeriod === 'ALL' || feePeriod === 'ANNUAL'
        ? [
            buildComparisonRow(
              'annual_fee',
              'Comparable Annual Tuition Fee',
              annualFeeCells,
              {
                hint: 'Only compared within the same academic session and currency.',
                highlightMode: 'LOWER_FEE',
                highlightReason:
                  'Lower comparable annual fee in the same session (excludes unlisted charges).',
              },
            ),
          ]
        : []),
      ...(feePeriod === 'ALL' || feePeriod === 'TOTAL'
        ? [
            buildComparisonRow(
              'total_fee',
              'Total Programme Fee',
              totalFeeCells,
              {
                hint: 'Full-course fee; never mixed with annual tuition.',
                highlightMode: 'LOWER_FEE',
                highlightReason: 'Lower comparable total programme fee.',
              },
            ),
          ]
        : []),
      buildComparisonRow(
        'hostel_fee',
        'Hostel & Mess Charges',
        cellFor((inst) => {
          const filtered = inst.hostelFees.filter((h) =>
            context.academicSessionId
              ? h.academicSessionId === context.academicSessionId
              : true,
          );
          if (filtered.length === 0) return naCell('Not Available');
          const min = Math.min(...filtered.map((h) => Number(h.annualAmount)));
          const first = filtered[0];
          return availCell(
            `${formatInr(min)}/yr (${first.roomType}${first.includesMess ? ' incl. mess' : ''})`,
          );
        }),
      ),
    ];

    // Cutoffs with strict context comparability
    const selectCutoffs = (inst: (typeof rows)[number]) =>
      matchOfferings(inst).flatMap((o) =>
        o.historicalCutoffs.filter((c) => {
          if (
            context.academicSessionId &&
            c.academicSessionId !== context.academicSessionId
          ) {
            return false;
          }
          if (
            context.examinationId &&
            c.examinationId !== context.examinationId
          ) {
            return false;
          }
          if (context.quotaId && c.quotaId !== context.quotaId) return false;
          if (
            context.reservationCategoryId &&
            c.reservationCategoryId !== context.reservationCategoryId
          ) {
            return false;
          }
          if (
            context.counsellingRoundId &&
            c.counsellingRoundId !== context.counsellingRoundId
          ) {
            return false;
          }
          return true;
        }),
      );

    const instCutoffs = ordered.map((inst) =>
      inst && isEligible(inst) ? selectCutoffs(inst) : [],
    );
    const cutoffMetricTypes = new Set(
      instCutoffs.flatMap((list) => list.map((c) => c.cutoffType)),
    );
    const cutoffSessions = new Set(
      instCutoffs.flatMap((list) => list.map((c) => c.academicSessionId)),
    );
    const cutoffComparable =
      cutoffMetricTypes.size <= 1 && cutoffSessions.size <= 1;

    const cutoffClosingCells: ComparisonCell[] = ordered.map((inst, idx) => {
      if (!inst || !isEligible(inst)) return unavailCell();
      const list = instCutoffs[idx];
      if (list.length === 0) return naCell('Not Available');
      const first = list[0];
      if (!cutoffComparable) {
        const val =
          first.closingRank !== null
            ? String(first.closingRank)
            : first.closingScore !== null
              ? String(Number(first.closingScore))
              : first.cutoffPercentage !== null
                ? `${Number(first.cutoffPercentage)}%`
                : '—';
        return {
          display: `${val} (${first.cutoffType} · ${first.academicSession.name})`,
          status: 'NOT_COMPARABLE',
          note: 'Selected cutoffs have differing metric types or academic years. Filter by Exam/Session/Category to compare.',
        };
      }
      const rankVals = list
        .map((c) => c.closingRank)
        .filter((v): v is number => v !== null);
      if (rankVals.length > 0) {
        const med = computeMedian(rankVals);
        return availCell(
          rankVals.length === 1
            ? `Rank ${rankVals[0]} (${first.quota.name} · ${first.reservationCategory.name})`
            : `Median Rank ${med} across ${rankVals.length} rounds`,
          {
            numericValue: med,
            comparableGroupKey: `${first.cutoffType}::${first.academicSessionId}::${first.examinationId ?? 'NONE'}`,
            note: `${first.academicSession.name} • Historical threshold only; not an admission guarantee.`,
          },
        );
      }
      const scoreVal =
        first.closingScore !== null
          ? String(Number(first.closingScore))
          : first.cutoffPercentage !== null
            ? `${Number(first.cutoffPercentage)}%`
            : '—';
      return availCell(`${scoreVal} (${first.cutoffType})`, {
        note: `${first.academicSession.name} • Historical threshold only.`,
      });
    });

    // Placement scope consistency check
    const instPlacements = ordered.map((inst) =>
      inst && isEligible(inst) ? (inst.placementStats[0] ?? null) : null,
    );
    const placementScopes = new Set(
      instPlacements
        .filter(Boolean)
        .map((p) => (p!.offeringId ? 'PROGRAMME' : 'INSTITUTION')),
    );
    const placementYears = new Set(
      instPlacements.filter(Boolean).map((p) => p!.academicSessionId),
    );
    const placementComparable =
      placementScopes.size <= 1 && placementYears.size <= 1;

    const sections: ComparisonSection[] = [
      {
        id: 'overview',
        title: 'Overview & Location',
        rows: [
          buildComparisonRow(
            'inst_type',
            'Institution Type',
            cellFor((i) => availCell(i.institutionType.name)),
          ),
          buildComparisonRow(
            'ownership',
            'Ownership',
            cellFor((i) => availCell(i.ownership.name)),
          ),
          buildComparisonRow(
            'established',
            'Establishment Year',
            cellFor((i) =>
              i.establishedYear
                ? availCell(String(i.establishedYear))
                : naCell(),
            ),
          ),
          buildComparisonRow(
            'location',
            'City, District & State',
            cellFor((i) => {
              const loc = [
                i.addresses[0]?.city?.name,
                i.district?.name,
                i.state?.name,
              ]
                .filter(Boolean)
                .join(', ');
              return loc ? availCell(loc) : naCell();
            }),
          ),
          buildComparisonRow(
            'university',
            'Parent University',
            cellFor((i) =>
              i.parentUniversity
                ? availCell(i.parentUniversity.name)
                : i.isInstituteOfNationalImportance
                  ? {
                      display: 'Autonomous / INI',
                      status: 'NOT_APPLICABLE',
                    }
                  : naCell(),
            ),
          ),
          buildComparisonRow(
            'website',
            'Official Website',
            cellFor((i) =>
              i.websites[0]?.url
                ? availCell(i.websites[0].url, { sourceUrl: i.websites[0].url })
                : naCell(),
            ),
          ),
        ],
      },
      {
        id: 'academics',
        title: 'Academic Profile',
        rows: [
          buildComparisonRow(
            'levels',
            'Education Levels',
            cellFor((i) => {
              const lvls = Array.from(
                new Set(
                  i.programmeOfferings.map(
                    (o) => o.programme.educationLevel.name,
                  ),
                ),
              );
              return lvls.length > 0 ? availCell(lvls.join(', ')) : naCell();
            }),
          ),
          buildComparisonRow(
            'streams',
            'Academic Streams',
            cellFor((i) => {
              const streams = Array.from(
                new Set(
                  i.programmeOfferings
                    .map((o) => o.programme.stream?.name)
                    .filter((s): s is string => Boolean(s)),
                ),
              );
              return streams.length > 0
                ? availCell(streams.join(', '))
                : naCell();
            }),
          ),
          buildComparisonRow(
            'programme_count',
            'Published Offerings',
            cellFor((i) => availCell(String(i.programmeOfferings.length))),
          ),
          buildComparisonRow(
            'study_modes',
            'Study Modes',
            cellFor((i) => {
              const modes = Array.from(
                new Set(i.programmeOfferings.map((o) => o.studyMode.name)),
              );
              return modes.length > 0 ? availCell(modes.join(', ')) : naCell();
            }),
          ),
        ],
      },
      {
        id: 'recognition',
        title: 'Recognition, Accreditation & Rankings',
        rows: [
          buildComparisonRow(
            'approvals',
            'Regulatory Approvals',
            cellFor((i) => {
              const list = i.approvals.map(
                (a) => `${a.authority.code} (${a.approvalType})`,
              );
              return list.length > 0 ? availCell(list.join(', ')) : naCell();
            }),
          ),
          buildComparisonRow(
            'accreditation',
            'Accreditation & Validity',
            cellFor((i) => {
              if (i.accreditations.length === 0) return naCell();
              const top = i.accreditations[0];
              const validTo = top.validTo
                ? ` until ${top.validTo.toISOString().slice(0, 10)}`
                : '';
              return availCell(
                `${top.accreditingBody}: ${top.gradeOrStatus}${validTo}`,
              );
            }),
          ),
          ...Array.from(rankingContexts.entries()).map(([ctxKey, meta]) =>
            buildComparisonRow(
              `ranking_${ctxKey}`,
              `${meta.agency} (${meta.category}, ${meta.year})`,
              cellFor((i) => {
                const match = i.rankings.find(
                  (rk) =>
                    rk.rankingAgency === meta.agency &&
                    rk.rankingCategory === meta.category &&
                    rk.academicYear === meta.year,
                );
                if (!match) return naCell('Not Ranked in Context');
                return availCell(
                  match.rankPosition
                    ? `#${match.rankPosition}`
                    : (match.rankBand ?? 'Ranked'),
                  {
                    numericValue: match.rankPosition,
                    comparableGroupKey: ctxKey,
                    sourceUrl: match.sourceUrl,
                  },
                );
              }),
              {
                hint: 'Compared strictly within identical agency, category, and year.',
              },
            ),
          ),
        ],
      },
      {
        id: 'fees',
        title: 'Fees & Financial Comparability',
        rows: feeRows,
      },
      {
        id: 'admissions',
        title: 'Admissions, Intake & Historical Cutoffs',
        rows: [
          buildComparisonRow(
            'exams',
            'Accepted Examinations',
            cellFor((i) => {
              const exams = i.examMappings
                .filter(
                  (m) =>
                    m.examination.isActive &&
                    m.examination.publicationStatus === 'PUBLISHED',
                )
                .map((m) => m.examination.shortName ?? m.examination.name);
              return exams.length > 0 ? availCell(exams.join(', ')) : naCell();
            }),
          ),
          buildComparisonRow(
            'intake',
            'Approved Intake',
            cellFor((i) => {
              const seats = matchOfferings(i)
                .map(
                  (o) =>
                    o.seatMatrices[0]?.totalApprovedSeats ??
                    o.totalIntake ??
                    null,
                )
                .filter((v): v is number => v !== null);
              if (seats.length === 0) return naCell();
              const sum = seats.reduce((a, b) => a + b, 0);
              return availCell(`${sum} seats`);
            }),
          ),
          buildComparisonRow(
            'cutoffs',
            'Historical Closing Threshold',
            cutoffClosingCells,
            {
              hint: 'Only comparable when Exam, Session, Quota, Category, and Metric Type match.',
              highlightMode:
                cutoffComparable &&
                Array.from(cutoffMetricTypes)[0]?.includes('RANK')
                  ? 'MORE_COMPETITIVE_RANK'
                  : undefined,
              highlightReason:
                'Historically lower closing rank threshold; not an admission guarantee.',
            },
          ),
        ],
      },
      {
        id: 'facilities',
        title: 'Campus Facilities',
        rows: [
          buildComparisonRow(
            'facilities_summary',
            'Verified Facilities',
            cellFor((i) =>
              i.facilities.length > 0
                ? availCell(i.facilities.map((f) => f.facilityName).join(', '))
                : naCell(),
            ),
          ),
        ],
      },
      {
        id: 'placements',
        title: 'Placement Outcomes',
        rows: [
          buildComparisonRow(
            'placement_scope',
            'Placement Scope & Year',
            ordered.map((inst, idx) => {
              if (!inst || !isEligible(inst)) return unavailCell();
              const p = instPlacements[idx];
              if (!p) return naCell();
              const scopeLabel = p.offering
                ? `Programme (${p.offering.programme.shortName ?? p.offering.programme.name})`
                : 'Institution-wide';
              return {
                display: `${scopeLabel} · ${p.academicSession.name}`,
                status: placementComparable ? 'AVAILABLE' : 'NOT_COMPARABLE',
                note: placementComparable
                  ? null
                  : 'Scope or academic year differs across selected institutions.',
              };
            }),
          ),
          buildComparisonRow(
            'placement_rate',
            'Placement Percentage',
            ordered.map((inst, idx) => {
              if (!inst || !isEligible(inst)) return unavailCell();
              const p = instPlacements[idx];
              if (!p || !p.eligibleStudents || p.placedStudents === null) {
                return naCell();
              }
              const pct = Number(
                ((p.placedStudents / p.eligibleStudents) * 100).toFixed(1),
              );
              return {
                display: `${pct}% (${p.placedStudents}/${p.eligibleStudents})`,
                status: placementComparable ? 'AVAILABLE' : 'NOT_COMPARABLE',
                numericValue: placementComparable ? pct : null,
                comparableGroupKey: placementComparable
                  ? `${p.academicSessionId}::${p.offeringId ? 'PROG' : 'INST'}`
                  : null,
                sourceUrl: p.sourceUrl,
              };
            }),
            {
              highlightMode: placementComparable
                ? 'HIGHER_PLACEMENT'
                : undefined,
              highlightReason:
                'Higher placement percentage within identical academic year and reporting scope.',
            },
          ),
          buildComparisonRow(
            'median_ctc',
            'Median Salary (CTC)',
            ordered.map((inst, idx) => {
              if (!inst || !isEligible(inst)) return unavailCell();
              const p = instPlacements[idx];
              if (!p || p.medianCtc === null) return naCell();
              return {
                display: `${formatInr(Number(p.medianCtc))}/yr`,
                status: placementComparable ? 'AVAILABLE' : 'NOT_COMPARABLE',
                numericValue: placementComparable ? Number(p.medianCtc) : null,
                sourceUrl: p.sourceUrl,
              };
            }),
          ),
          buildComparisonRow(
            'highest_ctc',
            'Highest Salary (CTC)',
            ordered.map((inst, idx) => {
              if (!inst || !isEligible(inst)) return unavailCell();
              const p = instPlacements[idx];
              if (!p || p.highestCtc === null) return naCell();
              return availCell(`${formatInr(Number(p.highestCtc))}/yr`, {
                note: 'Highest CTC is an outlier maximum and does not represent typical student outcomes.',
                sourceUrl: p.sourceUrl,
              });
            }),
          ),
        ],
      },
    ];

    return {
      mode: ComparisonMode.INSTITUTION,
      minItems: COMPARISON_MIN_ITEMS,
      maxItems: COMPARISON_MAX_ITEMS,
      entities: headers,
      availableFilters: filterCollector,
      appliedContext: context,
      sections,
    };
  }

  private async compareUniversities(
    entityIds: string[],
    context: CompareContextDto,
    requireAllPublished: boolean,
  ): Promise<ComparisonPayload> {
    const rows = await this.prisma.university.findMany({
      where: { id: { in: entityIds } },
      include: {
        state: { select: { name: true } },
        district: { select: { name: true } },
        ownedInstitutions: {
          where: {
            isActive: true,
            publicationStatus: 'PUBLISHED',
            verificationStatus: 'VERIFIED',
          },
          include: {
            programmeOfferings: {
              where: { isActive: true, programme: { isActive: true } },
              select: {
                programme: {
                  select: {
                    name: true,
                    educationLevel: { select: { name: true } },
                  },
                },
              },
            },
          },
        },
        affiliations: {
          where: {
            isCurrent: true,
            institution: {
              isActive: true,
              publicationStatus: 'PUBLISHED',
              verificationStatus: 'VERIFIED',
            },
          },
          select: { id: true },
        },
      },
    });

    const rowMap = new Map(rows.map((r) => [r.id, r]));
    const ordered = entityIds.map((id) => rowMap.get(id) ?? null);
    const isEligible = (u: (typeof rows)[number] | null) =>
      Boolean(
        u &&
        u.isActive &&
        u.publicationStatus === 'PUBLISHED' &&
        u.verificationStatus === 'VERIFIED',
      );

    if (requireAllPublished && ordered.some((r) => !isEligible(r))) {
      throw new AppException(
        'One or more selected universities are not published or could not be found.',
        { statusCode: HttpStatus.NOT_FOUND, code: ErrorCode.NOT_FOUND },
      );
    }

    const headers: ComparisonEntityHeader[] = entityIds.map((id, idx) => {
      const u = ordered[idx];
      if (!u || !isEligible(u)) {
        return {
          id,
          mode: ComparisonMode.UNIVERSITY,
          availability: 'UNAVAILABLE',
          title: 'Unavailable University',
          shortTitle: null,
          subtitle: 'Unpublished or archived',
          slug: null,
          detailUrl: null,
          badges: ['Unavailable'],
        };
      }
      return {
        id: u.id,
        mode: ComparisonMode.UNIVERSITY,
        availability: 'AVAILABLE',
        title: u.name,
        shortTitle: u.shortName,
        subtitle:
          [u.district?.name, u.state?.name].filter(Boolean).join(', ') ||
          'India',
        slug: u.slug,
        detailUrl: `/universities/${u.slug}`,
        badges: [u.universityCategory],
      };
    });

    const cellFor = (
      fn: (u: (typeof rows)[number]) => ComparisonCell,
    ): ComparisonCell[] =>
      ordered.map((u) => (u && isEligible(u) ? fn(u) : unavailCell()));

    const sections: ComparisonSection[] = [
      {
        id: 'overview',
        title: 'University Profile & Governance',
        rows: [
          buildComparisonRow(
            'uni_category',
            'University Category',
            cellFor((u) => availCell(u.universityCategory)),
          ),
          buildComparisonRow(
            'uni_est',
            'Establishment Year',
            cellFor((u) =>
              u.establishedYear
                ? availCell(String(u.establishedYear))
                : naCell(),
            ),
          ),
          buildComparisonRow(
            'uni_location',
            'District & State',
            cellFor((u) => {
              const loc = [u.district?.name, u.state?.name]
                .filter(Boolean)
                .join(', ');
              return loc ? availCell(loc) : naCell();
            }),
          ),
          buildComparisonRow(
            'uni_identifiers',
            'AISHE / UGC Identification',
            cellFor((u) => {
              const parts = [
                u.aisheCode ? `AISHE: ${u.aisheCode}` : null,
                u.ugcId ? `UGC: ${u.ugcId}` : null,
              ].filter(Boolean);
              return parts.length > 0 ? availCell(parts.join(' · ')) : naCell();
            }),
          ),
          buildComparisonRow(
            'uni_website',
            'Official Website',
            cellFor((u) =>
              u.websiteUrl
                ? availCell(u.websiteUrl, { sourceUrl: u.websiteUrl })
                : naCell(),
            ),
          ),
        ],
      },
      {
        id: 'affiliations',
        title: 'Constituent Colleges & Affiliations',
        description:
          'Directly owned/constituent programmes are distinguished from affiliated institutions; affiliated college fees and placements are not attributed to the parent university.',
        rows: [
          buildComparisonRow(
            'constituent_count',
            'Constituent / Owned Published Institutions',
            cellFor((u) => availCell(String(u.ownedInstitutions.length))),
          ),
          buildComparisonRow(
            'affiliated_count',
            'Published Affiliated Institutions',
            cellFor((u) => availCell(String(u.affiliations.length))),
          ),
          buildComparisonRow(
            'direct_programmes',
            'Direct Constituent Programmes',
            cellFor((u) => {
              const names = Array.from(
                new Set(
                  u.ownedInstitutions.flatMap((inst) =>
                    inst.programmeOfferings.map((o) => o.programme.name),
                  ),
                ),
              );
              return names.length > 0
                ? availCell(names.slice(0, 5).join(', '))
                : naCell('None Published Directly');
            }),
          ),
          buildComparisonRow(
            'direct_levels',
            'Education Levels (Constituent)',
            cellFor((u) => {
              const lvls = Array.from(
                new Set(
                  u.ownedInstitutions.flatMap((inst) =>
                    inst.programmeOfferings.map(
                      (o) => o.programme.educationLevel.name,
                    ),
                  ),
                ),
              );
              return lvls.length > 0 ? availCell(lvls.join(', ')) : naCell();
            }),
          ),
        ],
      },
    ];

    return {
      mode: ComparisonMode.UNIVERSITY,
      minItems: COMPARISON_MIN_ITEMS,
      maxItems: COMPARISON_MAX_ITEMS,
      entities: headers,
      availableFilters: {
        academicSessions: [],
        examinations: [],
        quotas: [],
        reservationCategories: [],
        counsellingRounds: [],
        programmes: [],
      },
      appliedContext: context,
      sections,
    };
  }

  private async compareProgrammes(
    entityIds: string[],
    context: CompareContextDto,
    requireAllPublished: boolean,
  ): Promise<ComparisonPayload> {
    const rows = await this.prisma.programme.findMany({
      where: { id: { in: entityIds } },
      include: {
        educationLevel: { select: { name: true } },
        qualification: { select: { name: true } },
        stream: { select: { name: true } },
        discipline: { select: { name: true } },
        branch: { select: { name: true } },
        specialisation: { select: { name: true } },
        defaultDuration: {
          select: { displayLabel: true, years: true, months: true },
        },
        defaultStudyMode: { select: { name: true } },
        defaultLearningMode: { select: { name: true } },
        eligibilities: {
          include: {
            entryQualificationLevel: { select: { name: true } },
            requiredStream: { select: { name: true } },
          },
        },
        examMappings: {
          include: {
            examination: {
              select: {
                name: true,
                shortName: true,
                isActive: true,
                publicationStatus: true,
              },
            },
          },
        },
        offerings: {
          where: {
            isActive: true,
            institution: {
              isActive: true,
              publicationStatus: 'PUBLISHED',
              verificationStatus: 'VERIFIED',
            },
          },
          select: { institutionId: true },
        },
        targetPathways: {
          where: { isActive: true },
          select: { pathwayName: true },
        },
        careerMappings: {
          include: { careerRole: { select: { title: true } } },
        },
      },
    });

    const rowMap = new Map(rows.map((r) => [r.id, r]));
    const ordered = entityIds.map((id) => rowMap.get(id) ?? null);
    const isEligible = (p: (typeof rows)[number] | null) =>
      Boolean(p && p.isActive);

    if (requireAllPublished && ordered.some((r) => !isEligible(r))) {
      throw new AppException(
        'One or more selected programmes are inactive or could not be found.',
        { statusCode: HttpStatus.NOT_FOUND, code: ErrorCode.NOT_FOUND },
      );
    }

    const headers: ComparisonEntityHeader[] = entityIds.map((id, idx) => {
      const p = ordered[idx];
      if (!p || !isEligible(p)) {
        return {
          id,
          mode: ComparisonMode.PROGRAMME,
          availability: 'UNAVAILABLE',
          title: 'Unavailable Programme',
          shortTitle: null,
          subtitle: 'Inactive or archived',
          slug: null,
          detailUrl: null,
          badges: ['Unavailable'],
        };
      }
      return {
        id: p.id,
        mode: ComparisonMode.PROGRAMME,
        availability: 'AVAILABLE',
        title: p.name,
        shortTitle: p.shortName,
        subtitle: `${p.educationLevel.name}${p.stream ? ` · ${p.stream.name}` : ''}`,
        slug: p.slug ?? p.code,
        detailUrl: `/courses/${encodeURIComponent(p.slug ?? p.code)}`,
        badges: [p.qualification.name],
      };
    });

    const cellFor = (
      fn: (p: (typeof rows)[number]) => ComparisonCell,
    ): ComparisonCell[] =>
      ordered.map((p) => (p && isEligible(p) ? fn(p) : unavailCell()));

    const sections: ComparisonSection[] = [
      {
        id: 'overview',
        title: 'Academic Taxonomy & Duration',
        description:
          'General programme comparison. Institution-specific fees, intake, and cutoffs are excluded here (use Programme Offering comparison for college-specific data).',
        rows: [
          buildComparisonRow(
            'qualification',
            'Qualification',
            cellFor((p) => availCell(p.qualification.name)),
          ),
          buildComparisonRow(
            'level',
            'Education Level',
            cellFor((p) => availCell(p.educationLevel.name)),
          ),
          buildComparisonRow(
            'stream',
            'Academic Stream',
            cellFor((p) => (p.stream ? availCell(p.stream.name) : naCell())),
          ),
          buildComparisonRow(
            'discipline',
            'Discipline / Branch',
            cellFor((p) => {
              const txt = [p.discipline?.name, p.branch?.name]
                .filter(Boolean)
                .join(' · ');
              return txt ? availCell(txt) : naCell();
            }),
          ),
          buildComparisonRow(
            'duration',
            'Typical Duration',
            cellFor((p) => {
              if (!p.defaultDuration) return naCell();
              const months =
                p.defaultDuration.months ??
                (p.defaultDuration.years ? p.defaultDuration.years * 12 : null);
              return availCell(p.defaultDuration.displayLabel, {
                numericValue: months,
                comparableGroupKey: 'DURATION_MONTHS',
              });
            }),
            {
              highlightMode: 'SHORTER_DURATION',
              highlightReason:
                'Shorter typical duration (duration length depends on curriculum depth).',
            },
          ),
          buildComparisonRow(
            'study_mode',
            'Default Study / Learning Mode',
            cellFor((p) => {
              const txt = [
                p.defaultStudyMode?.name,
                p.defaultLearningMode?.name,
              ]
                .filter(Boolean)
                .join(' · ');
              return txt ? availCell(txt) : naCell();
            }),
          ),
        ],
      },
      {
        id: 'eligibility',
        title: 'General Entry Eligibility & Pathways',
        rows: [
          buildComparisonRow(
            'entry_qual',
            'Entry Qualifications & Stream',
            cellFor((p) => {
              if (p.eligibilities.length === 0) {
                return naCell('Varies by Institution');
              }
              const list = p.eligibilities.map(
                (e) =>
                  `${e.entryQualificationLevel.name}${e.requiredStream ? ` (${e.requiredStream.name})` : ''}${e.minPercentage ? ` min ${Number(e.minPercentage)}%` : ''}`,
              );
              return availCell(list.join('; '), {
                note: 'Minimum baseline only; individual institutions may specify stricter rules.',
              });
            }),
          ),
          buildComparisonRow(
            'linked_exams',
            'Linked Entrance Examinations',
            cellFor((p) => {
              const list = p.examMappings
                .filter(
                  (m) =>
                    m.examination.isActive &&
                    m.examination.publicationStatus === 'PUBLISHED',
                )
                .map((m) => m.examination.shortName ?? m.examination.name);
              return list.length > 0 ? availCell(list.join(', ')) : naCell();
            }),
          ),
          buildComparisonRow(
            'offering_institutions',
            'Published Offering Institutions',
            cellFor((p) => {
              const uniqueInsts = new Set(
                p.offerings.map((o) => o.institutionId),
              );
              return availCell(`${uniqueInsts.size} institution(s)`);
            }),
          ),
          buildComparisonRow(
            'careers',
            'Associated Career Roles',
            cellFor((p) => {
              const roles = p.careerMappings.map((c) => c.careerRole.title);
              return roles.length > 0 ? availCell(roles.join(', ')) : naCell();
            }),
          ),
        ],
      },
    ];

    return {
      mode: ComparisonMode.PROGRAMME,
      minItems: COMPARISON_MIN_ITEMS,
      maxItems: COMPARISON_MAX_ITEMS,
      entities: headers,
      availableFilters: {
        academicSessions: [],
        examinations: [],
        quotas: [],
        reservationCategories: [],
        counsellingRounds: [],
        programmes: [],
      },
      appliedContext: context,
      sections,
    };
  }

  private async compareOfferings(
    entityIds: string[],
    context: CompareContextDto,
    requireAllPublished: boolean,
  ): Promise<ComparisonPayload> {
    const rows = await this.prisma.programmeOffering.findMany({
      where: { id: { in: entityIds } },
      include: {
        institution: {
          select: {
            id: true,
            canonicalName: true,
            shortName: true,
            slug: true,
            isActive: true,
            publicationStatus: true,
            verificationStatus: true,
            state: { select: { name: true } },
            district: { select: { name: true } },
            hostelFees: {
              include: {
                academicSession: { select: { id: true, name: true } },
              },
            },
          },
        },
        campus: { select: { campusName: true } },
        academicSession: { select: { id: true, name: true } },
        studyMode: { select: { name: true } },
        learningMode: { select: { name: true } },
        duration: { select: { displayLabel: true, years: true, months: true } },
        admissionMethod: { select: { name: true } },
        programme: {
          select: {
            id: true,
            name: true,
            shortName: true,
            isActive: true,
            educationLevel: { select: { name: true } },
            qualification: { select: { name: true } },
            specialisation: { select: { name: true } },
            defaultDuration: {
              select: { displayLabel: true, years: true, months: true },
            },
          },
        },
        feeStructures: {
          include: {
            academicSession: { select: { id: true, name: true } },
            quota: { select: { id: true, name: true } },
            reservationCategory: { select: { id: true, name: true } },
          },
        },
        seatMatrices: {
          include: { academicSession: { select: { id: true, name: true } } },
        },
        eligibilityRules: {
          include: { admissionCycle: { select: { cycleName: true } } },
        },
        historicalCutoffs: {
          include: {
            academicSession: { select: { id: true, name: true } },
            examination: { select: { id: true, name: true, shortName: true } },
            quota: { select: { id: true, name: true } },
            reservationCategory: { select: { id: true, name: true } },
            counsellingRound: { select: { id: true, roundName: true } },
          },
        },
      },
    });

    const rowMap = new Map(rows.map((r) => [r.id, r]));
    const ordered = entityIds.map((id) => rowMap.get(id) ?? null);
    const isEligible = (o: (typeof rows)[number] | null) =>
      Boolean(
        o &&
        o.isActive &&
        o.programme.isActive &&
        o.institution.isActive &&
        o.institution.publicationStatus === 'PUBLISHED' &&
        o.institution.verificationStatus === 'VERIFIED',
      );

    if (requireAllPublished && ordered.some((r) => !isEligible(r))) {
      throw new AppException(
        'One or more selected programme offerings are not published or could not be found.',
        { statusCode: HttpStatus.NOT_FOUND, code: ErrorCode.NOT_FOUND },
      );
    }

    const filterCollector = this.collectFiltersFromOfferings(
      ordered.filter((o): o is (typeof rows)[number] =>
        Boolean(o && isEligible(o)),
      ),
    );

    const headers: ComparisonEntityHeader[] = entityIds.map((id, idx) => {
      const o = ordered[idx];
      if (!o || !isEligible(o)) {
        return {
          id,
          mode: ComparisonMode.PROGRAMME_OFFERING,
          availability: 'UNAVAILABLE',
          title: 'Unavailable Programme Offering',
          shortTitle: null,
          subtitle: 'Unpublished or archived',
          slug: null,
          detailUrl: null,
          badges: ['Unavailable'],
        };
      }
      return {
        id: o.id,
        mode: ComparisonMode.PROGRAMME_OFFERING,
        availability: 'AVAILABLE',
        title: `${o.programme.shortName ?? o.programme.name} — ${o.institution.shortName ?? o.institution.canonicalName}`,
        shortTitle: o.institution.shortName ?? o.institution.canonicalName,
        subtitle: `${o.institution.canonicalName}${o.institution.state ? ` · ${o.institution.state.name}` : ''}`,
        slug: o.institution.slug,
        detailUrl: `/colleges/${o.institution.slug}`,
        badges: [o.studyMode.name, o.programme.educationLevel.name],
      };
    });

    const cellFor = (
      fn: (o: (typeof rows)[number]) => ComparisonCell,
    ): ComparisonCell[] =>
      ordered.map((o) => (o && isEligible(o) ? fn(o) : unavailCell()));

    const selectFee = (o: (typeof rows)[number]) =>
      o.feeStructures.find((f) => {
        if (
          context.academicSessionId &&
          f.academicSessionId !== context.academicSessionId
        ) {
          return false;
        }
        if (context.quotaId && f.quotaId !== context.quotaId) return false;
        if (
          context.reservationCategoryId &&
          f.reservationCategoryId !== context.reservationCategoryId
        ) {
          return false;
        }
        return true;
      }) ?? null;

    const selectedFees = ordered.map((o) =>
      o && isEligible(o) ? selectFee(o) : null,
    );
    const feeSessions = new Set(
      selectedFees.filter(Boolean).map((f) => f!.academicSessionId),
    );
    const feeComparable = feeSessions.size <= 1;

    const selectCutoffs = (o: (typeof rows)[number]) =>
      o.historicalCutoffs.filter((c) => {
        if (
          context.academicSessionId &&
          c.academicSessionId !== context.academicSessionId
        ) {
          return false;
        }
        if (
          context.examinationId &&
          c.examinationId !== context.examinationId
        ) {
          return false;
        }
        if (context.quotaId && c.quotaId !== context.quotaId) return false;
        if (
          context.reservationCategoryId &&
          c.reservationCategoryId !== context.reservationCategoryId
        ) {
          return false;
        }
        if (
          context.counsellingRoundId &&
          c.counsellingRoundId !== context.counsellingRoundId
        ) {
          return false;
        }
        return true;
      });

    const offeringCutoffs = ordered.map((o) =>
      o && isEligible(o) ? selectCutoffs(o) : [],
    );
    const cutoffMetrics = new Set(
      offeringCutoffs.flatMap((l) => l.map((c) => c.cutoffType)),
    );
    const cutoffSessions = new Set(
      offeringCutoffs.flatMap((l) => l.map((c) => c.academicSessionId)),
    );
    const cutoffComparable =
      cutoffMetrics.size <= 1 && cutoffSessions.size <= 1;

    const sections: ComparisonSection[] = [
      {
        id: 'overview',
        title: 'Offering Overview',
        rows: [
          buildComparisonRow(
            'institution',
            'Institution',
            cellFor((o) => availCell(o.institution.canonicalName)),
          ),
          buildComparisonRow(
            'programme',
            'Programme & Qualification',
            cellFor((o) =>
              availCell(
                `${o.programme.name} (${o.programme.qualification.name})`,
              ),
            ),
          ),
          buildComparisonRow(
            'campus',
            'Campus & Location',
            cellFor((o) =>
              availCell(
                `${o.campus.campusName}${o.institution.state ? `, ${o.institution.state.name}` : ''}`,
              ),
            ),
          ),
          buildComparisonRow(
            'mode',
            'Study & Learning Mode',
            cellFor((o) =>
              availCell(`${o.studyMode.name} · ${o.learningMode.name}`),
            ),
          ),
          buildComparisonRow(
            'duration',
            'Duration',
            cellFor((o) => {
              const dur = o.duration ?? o.programme.defaultDuration;
              if (!dur) return naCell();
              const months = dur.months ?? (dur.years ? dur.years * 12 : null);
              return availCell(dur.displayLabel, {
                numericValue: months,
                comparableGroupKey: 'DURATION_MONTHS',
              });
            }),
            {
              highlightMode: 'SHORTER_DURATION',
              highlightReason: 'Shorter duration among selected offerings.',
            },
          ),
        ],
      },
      {
        id: 'fees',
        title: 'Offering Fees (Strict Period & Session Matching)',
        rows: [
          ...(context.feePeriod === undefined ||
          context.feePeriod === 'ALL' ||
          context.feePeriod === 'ANNUAL'
            ? [
                buildComparisonRow(
                  'off_annual_fee',
                  'Annual Tuition Fee',
                  ordered.map((o, idx) => {
                    if (!o || !isEligible(o)) return unavailCell();
                    const f = selectedFees[idx];
                    if (!f) return naCell();
                    const amt = Number(f.totalAnnualAmount);
                    const formatted = formatInr(amt) ?? 'Not Available';
                    if (!feeComparable) {
                      return {
                        display: `${formatted}/yr (${f.academicSession.name})`,
                        status: 'NOT_COMPARABLE',
                        note: 'Different academic sessions — select an Academic Session filter.',
                      };
                    }
                    return availCell(`${formatted}/yr`, {
                      numericValue: amt,
                      comparableGroupKey: `ANNUAL::${f.academicSessionId}::${f.currencyCode}`,
                      note: `${f.academicSession.name}${f.quota ? ` · ${f.quota.name}` : ''}`,
                    });
                  }),
                  {
                    highlightMode: 'LOWER_FEE',
                    highlightReason:
                      'Lower comparable annual fee in the same session.',
                  },
                ),
              ]
            : []),
          ...(context.feePeriod === undefined ||
          context.feePeriod === 'ALL' ||
          context.feePeriod === 'TOTAL'
            ? [
                buildComparisonRow(
                  'off_total_fee',
                  'Total Programme Fee',
                  ordered.map((o, idx) => {
                    if (!o || !isEligible(o)) return unavailCell();
                    const f = selectedFees[idx];
                    if (!f || f.totalProgrammeAmount === null) return naCell();
                    const amt = Number(f.totalProgrammeAmount);
                    const formatted = formatInr(amt) ?? 'Not Available';
                    if (!feeComparable) {
                      return {
                        display: `${formatted} total (${f.academicSession.name})`,
                        status: 'NOT_COMPARABLE',
                      };
                    }
                    return availCell(formatted, {
                      numericValue: amt,
                      comparableGroupKey: `TOTAL::${f.academicSessionId}::${f.currencyCode}`,
                    });
                  }),
                  {
                    highlightMode: 'LOWER_FEE',
                    highlightReason:
                      'Lower comparable total programme fee in the same session.',
                  },
                ),
              ]
            : []),
          buildComparisonRow(
            'off_hostel',
            'Institution Hostel Fee',
            cellFor((o) => {
              const h = o.institution.hostelFees[0];
              return h
                ? availCell(
                    `${formatInr(Number(h.annualAmount))}/yr (${h.roomType})`,
                  )
                : naCell();
            }),
          ),
        ],
      },
      {
        id: 'admissions',
        title: 'Seat Intake, Eligibility & Cutoffs',
        rows: [
          buildComparisonRow(
            'off_intake',
            'Approved Intake',
            cellFor((o) => {
              const seats =
                o.seatMatrices[0]?.totalApprovedSeats ?? o.totalIntake;
              return seats !== null && seats !== undefined
                ? availCell(`${seats} seats`)
                : naCell();
            }),
          ),
          buildComparisonRow(
            'off_method',
            'Admission Pathway',
            cellFor((o) =>
              o.admissionMethod ? availCell(o.admissionMethod.name) : naCell(),
            ),
          ),
          buildComparisonRow(
            'off_eligibility',
            'Offering Eligibility Rules',
            cellFor((o) => {
              if (o.eligibilityRules.length === 0) return naCell();
              return availCell(
                o.eligibilityRules.map((r) => r.ruleDescription).join('; '),
              );
            }),
          ),
          buildComparisonRow(
            'off_cutoffs',
            'Historical Cutoff Threshold',
            ordered.map((o, idx) => {
              if (!o || !isEligible(o)) return unavailCell();
              const list = offeringCutoffs[idx];
              if (list.length === 0) return naCell();
              const first = list[0];
              if (!cutoffComparable) {
                const val =
                  first.closingRank !== null
                    ? String(first.closingRank)
                    : first.closingScore !== null
                      ? String(Number(first.closingScore))
                      : first.cutoffPercentage !== null
                        ? `${Number(first.cutoffPercentage)}%`
                        : '—';
                return {
                  display: `${val} (${first.cutoffType} · ${first.academicSession.name})`,
                  status: 'NOT_COMPARABLE',
                  note: 'Cutoff dimensions differ — filter by Examination, Session, and Category to compare.',
                };
              }
              const rankVals = list
                .map((c) => c.closingRank)
                .filter((v): v is number => v !== null);
              if (rankVals.length > 0) {
                const med = computeMedian(rankVals);
                return availCell(
                  `Opening ${first.openingRank ?? '—'} / Closing ${med} (${first.quota.name} · ${first.reservationCategory.name})`,
                  {
                    numericValue: med,
                    comparableGroupKey: `${first.cutoffType}::${first.academicSessionId}::${first.examinationId ?? 'NONE'}`,
                    sourceUrl: first.sourceUrl,
                    note: `${first.academicSession.name} • Historical threshold only; not an admission guarantee.`,
                  },
                );
              }
              const scoreVal =
                first.closingScore !== null
                  ? String(Number(first.closingScore))
                  : first.cutoffPercentage !== null
                    ? `${Number(first.cutoffPercentage)}%`
                    : '—';
              return availCell(`${scoreVal} (${first.cutoffType})`, {
                sourceUrl: first.sourceUrl,
              });
            }),
            {
              highlightMode:
                cutoffComparable &&
                Array.from(cutoffMetrics)[0]?.includes('RANK')
                  ? 'MORE_COMPETITIVE_RANK'
                  : undefined,
              highlightReason:
                'Historically more competitive rank threshold; not a quality ranking.',
            },
          ),
        ],
      },
    ];

    return {
      mode: ComparisonMode.PROGRAMME_OFFERING,
      minItems: COMPARISON_MIN_ITEMS,
      maxItems: COMPARISON_MAX_ITEMS,
      entities: headers,
      availableFilters: filterCollector,
      appliedContext: context,
      sections,
    };
  }

  private collectFiltersFromOfferings(
    offerings: Array<{
      programme?: { id: string; name: string; shortName?: string | null };
      feeStructures?: Array<{
        academicSession: { id: string; name: string };
        quota?: { id: string; name: string } | null;
        reservationCategory?: { id: string; name: string } | null;
      }>;
      historicalCutoffs?: Array<{
        academicSession: { id: string; name: string };
        examination?: {
          id: string;
          name: string;
          shortName?: string | null;
        } | null;
        quota: { id: string; name: string };
        reservationCategory: { id: string; name: string };
        counsellingRound?: { id: string; roundName: string } | null;
      }>;
    }>,
  ): ComparisonAvailableFilters {
    const sessions = new Map<string, string>();
    const exams = new Map<string, string>();
    const quotas = new Map<string, string>();
    const cats = new Map<string, string>();
    const rounds = new Map<string, string>();
    const progs = new Map<string, string>();

    for (const o of offerings) {
      if (o.programme) {
        progs.set(o.programme.id, o.programme.shortName ?? o.programme.name);
      }
      for (const f of o.feeStructures ?? []) {
        sessions.set(f.academicSession.id, f.academicSession.name);
        if (f.quota) quotas.set(f.quota.id, f.quota.name);
        if (f.reservationCategory) {
          cats.set(f.reservationCategory.id, f.reservationCategory.name);
        }
      }
      for (const c of o.historicalCutoffs ?? []) {
        sessions.set(c.academicSession.id, c.academicSession.name);
        if (c.examination) {
          exams.set(
            c.examination.id,
            c.examination.shortName ?? c.examination.name,
          );
        }
        quotas.set(c.quota.id, c.quota.name);
        cats.set(c.reservationCategory.id, c.reservationCategory.name);
        if (c.counsellingRound) {
          rounds.set(c.counsellingRound.id, c.counsellingRound.roundName);
        }
      }
    }

    const toArr = (m: Map<string, string>) =>
      Array.from(m.entries()).map(([id, name]) => ({ id, name }));

    return {
      academicSessions: toArr(sessions),
      examinations: toArr(exams),
      quotas: toArr(quotas),
      reservationCategories: toArr(cats),
      counsellingRounds: toArr(rounds),
      programmes: toArr(progs),
    };
  }

  // ===========================================================================
  // AUTHENTICATED STUDENT SAVED COMPARISONS CRUD
  // ===========================================================================

  private getItemTargetId(item: {
    mode: ComparisonMode;
    institutionId: string | null;
    universityId: string | null;
    programmeId: string | null;
    offeringId: string | null;
  }): string {
    switch (item.mode) {
      case ComparisonMode.INSTITUTION:
        return item.institutionId ?? '';
      case ComparisonMode.UNIVERSITY:
        return item.universityId ?? '';
      case ComparisonMode.PROGRAMME:
        return item.programmeId ?? '';
      case ComparisonMode.PROGRAMME_OFFERING:
        return item.offeringId ?? '';
    }
  }

  private buildComparisonItemsData(mode: ComparisonMode, entityIds: string[]) {
    return entityIds.map((entityId, idx) => ({
      mode,
      displayOrder: idx,
      institutionId: mode === ComparisonMode.INSTITUTION ? entityId : null,
      universityId: mode === ComparisonMode.UNIVERSITY ? entityId : null,
      programmeId: mode === ComparisonMode.PROGRAMME ? entityId : null,
      offeringId: mode === ComparisonMode.PROGRAMME_OFFERING ? entityId : null,
    }));
  }

  async getSavedCount(userId: string) {
    const studentProfileId = await this.resolveStudentProfileId(userId);
    const total = await this.prisma.studentComparisonSet.count({
      where: { studentProfileId },
    });
    return { total };
  }

  async listSavedComparisons(userId: string) {
    const studentProfileId = await this.resolveStudentProfileId(userId);
    const sets = await this.prisma.studentComparisonSet.findMany({
      where: { studentProfileId },
      orderBy: { updatedAt: 'desc' },
      include: {
        items: {
          orderBy: { displayOrder: 'asc' },
          include: {
            institution: {
              select: {
                id: true,
                canonicalName: true,
                shortName: true,
                isActive: true,
                publicationStatus: true,
                verificationStatus: true,
              },
            },
            university: {
              select: {
                id: true,
                name: true,
                shortName: true,
                isActive: true,
                publicationStatus: true,
                verificationStatus: true,
              },
            },
            programme: {
              select: { id: true, name: true, shortName: true, isActive: true },
            },
            offering: {
              select: {
                id: true,
                isActive: true,
                programme: {
                  select: { name: true, shortName: true, isActive: true },
                },
                institution: {
                  select: {
                    canonicalName: true,
                    shortName: true,
                    isActive: true,
                    publicationStatus: true,
                    verificationStatus: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    return sets.map((s) => ({
      id: s.id,
      name: s.name,
      mode: s.mode,
      context: (s.contextJson as Record<string, unknown> | null) ?? {},
      itemCount: s.items.length,
      entityIds: s.items.map((it) => this.getItemTargetId(it)),
      items: s.items.map((it) => {
        const entityId = this.getItemTargetId(it);
        if (it.mode === ComparisonMode.INSTITUTION) {
          const inst = it.institution;
          const ok = Boolean(
            inst &&
            inst.isActive &&
            inst.publicationStatus === 'PUBLISHED' &&
            inst.verificationStatus === 'VERIFIED',
          );
          return {
            entityId,
            label: ok
              ? (inst?.shortName ?? inst?.canonicalName ?? 'Institution')
              : 'Unavailable Institution',
            availability: ok ? 'AVAILABLE' : 'UNAVAILABLE',
          };
        }
        if (it.mode === ComparisonMode.UNIVERSITY) {
          const uni = it.university;
          const ok = Boolean(
            uni &&
            uni.isActive &&
            uni.publicationStatus === 'PUBLISHED' &&
            uni.verificationStatus === 'VERIFIED',
          );
          return {
            entityId,
            label: ok
              ? (uni?.shortName ?? uni?.name ?? 'University')
              : 'Unavailable University',
            availability: ok ? 'AVAILABLE' : 'UNAVAILABLE',
          };
        }
        if (it.mode === ComparisonMode.PROGRAMME) {
          const p = it.programme;
          const ok = Boolean(p && p.isActive);
          return {
            entityId,
            label: ok
              ? (p?.shortName ?? p?.name ?? 'Programme')
              : 'Unavailable Programme',
            availability: ok ? 'AVAILABLE' : 'UNAVAILABLE',
          };
        }
        const o = it.offering;
        const ok = Boolean(
          o &&
          o.isActive &&
          o.programme.isActive &&
          o.institution.isActive &&
          o.institution.publicationStatus === 'PUBLISHED' &&
          o.institution.verificationStatus === 'VERIFIED',
        );
        return {
          entityId,
          label: ok
            ? `${o?.programme.shortName ?? o?.programme.name} — ${o?.institution.shortName ?? o?.institution.canonicalName}`
            : 'Unavailable Offering',
          availability: ok ? 'AVAILABLE' : 'UNAVAILABLE',
        };
      }),
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    }));
  }

  async getSavedComparison(userId: string, comparisonId: string) {
    const studentProfileId = await this.resolveStudentProfileId(userId);
    const set = await this.prisma.studentComparisonSet.findFirst({
      where: { id: comparisonId, studentProfileId },
      include: { items: { orderBy: { displayOrder: 'asc' } } },
    });
    if (!set) {
      throw new AppException('Saved comparison not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const entityIds = set.items.map((i) => this.getItemTargetId(i));
    const context = (set.contextJson as CompareContextDto | null) ?? {};
    const comparison =
      entityIds.length >= COMPARISON_MIN_ITEMS
        ? await this.buildComparison(set.mode, entityIds, context, false)
        : null;

    return {
      id: set.id,
      name: set.name,
      mode: set.mode,
      entityIds,
      context,
      createdAt: set.createdAt,
      updatedAt: set.updatedAt,
      comparison,
    };
  }

  async createSavedComparison(
    userId: string,
    dto: CreateSavedComparisonDto,
    correlationId?: string,
  ) {
    const studentProfileId = await this.resolveStudentProfileId(userId);
    this.validateEntityIds(dto.entityIds);
    const name = sanitizePlainText(dto.name);
    if (!name) {
      throw new AppException('Comparison name is required', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    // Verify all entities exist & are eligible/published
    await this.buildComparison(dto.mode, dto.entityIds, {}, true);

    try {
      const created = await this.prisma.studentComparisonSet.create({
        data: {
          studentProfileId,
          name,
          mode: dto.mode,
          contextJson: (dto.context ?? {}) as Prisma.InputJsonValue,
          items: {
            create: this.buildComparisonItemsData(dto.mode, dto.entityIds),
          },
        },
        include: { items: { orderBy: { displayOrder: 'asc' } } },
      });

      await this.auditLogsService.recordAudit({
        actorId: userId,
        actorRole: 'STUDENT',
        action: 'student.comparison.saved',
        targetEntity: 'StudentComparisonSet',
        targetRecordId: created.id,
        outcome: AuditOutcome.SUCCESS,
        correlationId,
        metadata: { mode: dto.mode, count: dto.entityIds.length },
      });

      return {
        id: created.id,
        name: created.name,
        mode: created.mode,
        entityIds: created.items.map((i) => this.getItemTargetId(i)),
      };
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        throw new AppException(
          'A saved comparison with this name already exists',
          { statusCode: HttpStatus.CONFLICT, code: ErrorCode.CONFLICT },
        );
      }
      throw err;
    }
  }

  async updateSavedComparison(
    userId: string,
    comparisonId: string,
    dto: UpdateSavedComparisonDto,
    correlationId?: string,
  ) {
    const studentProfileId = await this.resolveStudentProfileId(userId);
    const existing = await this.prisma.studentComparisonSet.findFirst({
      where: { id: comparisonId, studentProfileId },
      select: { id: true, mode: true },
    });
    if (!existing) {
      throw new AppException('Saved comparison not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    if (dto.entityIds) {
      this.validateEntityIds(dto.entityIds);
      await this.buildComparison(existing.mode, dto.entityIds, {}, true);
    }

    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        if (dto.entityIds) {
          await tx.studentComparisonItem.deleteMany({
            where: { comparisonSetId: comparisonId },
          });
        }
        return tx.studentComparisonSet.update({
          where: { id: comparisonId },
          data: {
            ...(dto.name !== undefined
              ? { name: sanitizePlainText(dto.name) }
              : {}),
            ...(dto.context !== undefined
              ? { contextJson: dto.context as Prisma.InputJsonValue }
              : {}),
            ...(dto.entityIds
              ? {
                  items: {
                    create: this.buildComparisonItemsData(
                      existing.mode,
                      dto.entityIds,
                    ),
                  },
                }
              : {}),
          },
          include: { items: { orderBy: { displayOrder: 'asc' } } },
        });
      });

      await this.auditLogsService.recordAudit({
        actorId: userId,
        actorRole: 'STUDENT',
        action: 'student.comparison.updated',
        targetEntity: 'StudentComparisonSet',
        targetRecordId: comparisonId,
        outcome: AuditOutcome.SUCCESS,
        correlationId,
      });

      return {
        id: updated.id,
        name: updated.name,
        mode: updated.mode,
        entityIds: updated.items.map((i) => this.getItemTargetId(i)),
      };
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        throw new AppException(
          'A saved comparison with this name already exists',
          { statusCode: HttpStatus.CONFLICT, code: ErrorCode.CONFLICT },
        );
      }
      throw err;
    }
  }

  async deleteSavedComparison(
    userId: string,
    comparisonId: string,
    correlationId?: string,
  ) {
    const studentProfileId = await this.resolveStudentProfileId(userId);
    const deleted = await this.prisma.studentComparisonSet.deleteMany({
      where: { id: comparisonId, studentProfileId },
    });
    if (deleted.count === 0) {
      throw new AppException('Saved comparison not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: 'student.comparison.deleted',
      targetEntity: 'StudentComparisonSet',
      targetRecordId: comparisonId,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
    });

    return { removed: true, id: comparisonId };
  }
}
