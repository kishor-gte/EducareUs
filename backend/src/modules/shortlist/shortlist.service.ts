import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException, createPaginatedResult, ErrorCode } from '../../common';
import {
  AuditOutcome,
  Prisma,
  ShortlistEntityType,
  ShortlistPriority,
} from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  type CreateShortlistCollectionDto,
  type CreateShortlistItemDto,
  type ListShortlistQueryDto,
  sanitizePlainText,
  type UpdateShortlistCollectionDto,
  type UpdateShortlistItemDto,
} from './dto/shortlist.dto';

export interface HydratedShortlistItem {
  id: string;
  entityType: ShortlistEntityType;
  entityId: string;
  priority: ShortlistPriority | null;
  notes: string | null;
  collectionId: string | null;
  collectionName: string | null;
  savedAt: Date;
  updatedAt: Date;
  availability: 'AVAILABLE' | 'UNAVAILABLE';
  title: string;
  subtitle: string | null;
  badges: string[];
  meta: Record<string, string | number | null>;
  detailUrl: string | null;
}

const PRIORITY_RANK: Record<ShortlistPriority, number> = {
  HIGH: 1,
  INTERESTED: 2,
  EXPLORING: 3,
};

const SHORTLIST_ITEM_INCLUDE = {
  collection: { select: { id: true, name: true } },
  institution: {
    select: {
      id: true,
      canonicalName: true,
      shortName: true,
      slug: true,
      isActive: true,
      publicationStatus: true,
      verificationStatus: true,
      institutionType: { select: { name: true } },
      ownership: { select: { name: true } },
      state: { select: { name: true } },
      district: { select: { name: true } },
      programmeOfferings: {
        where: { isActive: true },
        take: 1,
        select: {
          feeStructures: {
            take: 1,
            orderBy: { updatedAt: 'desc' },
            select: { totalAnnualAmount: true },
          },
        },
      },
    },
  },
  university: {
    select: {
      id: true,
      name: true,
      shortName: true,
      slug: true,
      universityCategory: true,
      establishedYear: true,
      websiteUrl: true,
      isActive: true,
      publicationStatus: true,
      verificationStatus: true,
      state: { select: { name: true } },
    },
  },
  programme: {
    select: {
      id: true,
      code: true,
      slug: true,
      name: true,
      shortName: true,
      isActive: true,
      educationLevel: { select: { name: true } },
      stream: { select: { name: true } },
      qualification: { select: { name: true } },
      defaultDuration: { select: { displayLabel: true } },
    },
  },
  offering: {
    select: {
      id: true,
      isActive: true,
      totalIntake: true,
      studyMode: { select: { name: true } },
      programme: {
        select: {
          id: true,
          slug: true,
          name: true,
          shortName: true,
          isActive: true,
          educationLevel: { select: { name: true } },
          defaultDuration: { select: { displayLabel: true } },
        },
      },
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
        },
      },
      feeStructures: {
        take: 1,
        orderBy: { updatedAt: 'desc' },
        select: { totalAnnualAmount: true, totalProgrammeAmount: true },
      },
    },
  },
  examination: {
    select: {
      id: true,
      code: true,
      slug: true,
      name: true,
      shortName: true,
      scopeLevel: true,
      isActive: true,
      publicationStatus: true,
      verificationStatus: true,
      category: { select: { name: true } },
      authority: { select: { name: true, shortName: true } },
      sessions: {
        where: { isActive: true },
        take: 1,
        orderBy: { createdAt: 'desc' },
        select: {
          sessionLabel: true,
          schedules: {
            take: 1,
            orderBy: { startDate: 'asc' },
            select: { eventName: true, startDate: true },
          },
        },
      },
    },
  },
  admissionCycle: {
    select: {
      id: true,
      cycleCode: true,
      cycleName: true,
      isActive: true,
      academicSession: { select: { name: true } },
      authority: { select: { name: true, shortName: true } },
      state: { select: { name: true } },
      counsellingSchemes: {
        take: 1,
        select: {
          rounds: {
            take: 1,
            orderBy: { startDate: 'asc' },
            select: { roundName: true, endDate: true, startDate: true },
          },
        },
      },
    },
  },
  historicalCutoff: {
    select: {
      id: true,
      cutoffType: true,
      openingRank: true,
      closingRank: true,
      academicSession: { select: { name: true } },
      examination: { select: { name: true, shortName: true } },
      quota: { select: { name: true } },
      reservationCategory: { select: { name: true } },
      offering: {
        select: {
          isActive: true,
          programme: { select: { name: true, shortName: true, slug: true } },
          institution: {
            select: {
              canonicalName: true,
              shortName: true,
              slug: true,
              isActive: true,
              publicationStatus: true,
              verificationStatus: true,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.StudentShortlistItemInclude;

type PopulatedShortlistItem = Prisma.StudentShortlistItemGetPayload<{
  include: typeof SHORTLIST_ITEM_INCLUDE;
}>;

@Injectable()
export class ShortlistService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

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

  private getEntityId(row: {
    entityType: ShortlistEntityType;
    institutionId: string | null;
    universityId: string | null;
    programmeId: string | null;
    offeringId: string | null;
    examinationId: string | null;
    admissionCycleId: string | null;
    historicalCutoffId: string | null;
  }): string {
    switch (row.entityType) {
      case ShortlistEntityType.INSTITUTION:
        return row.institutionId ?? '';
      case ShortlistEntityType.UNIVERSITY:
        return row.universityId ?? '';
      case ShortlistEntityType.PROGRAMME:
        return row.programmeId ?? '';
      case ShortlistEntityType.PROGRAMME_OFFERING:
        return row.offeringId ?? '';
      case ShortlistEntityType.EXAMINATION:
        return row.examinationId ?? '';
      case ShortlistEntityType.ADMISSION_CYCLE:
        return row.admissionCycleId ?? '';
      case ShortlistEntityType.HISTORICAL_CUTOFF:
        return row.historicalCutoffId ?? '';
    }
  }

  private entityFilterField(
    entityType: ShortlistEntityType,
    entityId: string,
  ): Prisma.StudentShortlistItemWhereInput {
    switch (entityType) {
      case ShortlistEntityType.INSTITUTION:
        return { entityType, institutionId: entityId };
      case ShortlistEntityType.UNIVERSITY:
        return { entityType, universityId: entityId };
      case ShortlistEntityType.PROGRAMME:
        return { entityType, programmeId: entityId };
      case ShortlistEntityType.PROGRAMME_OFFERING:
        return { entityType, offeringId: entityId };
      case ShortlistEntityType.EXAMINATION:
        return { entityType, examinationId: entityId };
      case ShortlistEntityType.ADMISSION_CYCLE:
        return { entityType, admissionCycleId: entityId };
      case ShortlistEntityType.HISTORICAL_CUTOFF:
        return { entityType, historicalCutoffId: entityId };
    }
  }

  private async assertTargetEligible(
    entityType: ShortlistEntityType,
    entityId: string,
  ): Promise<void> {
    let found = false;
    switch (entityType) {
      case ShortlistEntityType.INSTITUTION:
        found = Boolean(
          await this.prisma.educationalInstitution.findFirst({
            where: {
              id: entityId,
              isActive: true,
              publicationStatus: 'PUBLISHED',
              verificationStatus: 'VERIFIED',
            },
            select: { id: true },
          }),
        );
        break;
      case ShortlistEntityType.UNIVERSITY:
        found = Boolean(
          await this.prisma.university.findFirst({
            where: {
              id: entityId,
              isActive: true,
              publicationStatus: 'PUBLISHED',
              verificationStatus: 'VERIFIED',
            },
            select: { id: true },
          }),
        );
        break;
      case ShortlistEntityType.PROGRAMME:
        found = Boolean(
          await this.prisma.programme.findFirst({
            where: { id: entityId, isActive: true },
            select: { id: true },
          }),
        );
        break;
      case ShortlistEntityType.PROGRAMME_OFFERING:
        found = Boolean(
          await this.prisma.programmeOffering.findFirst({
            where: {
              id: entityId,
              isActive: true,
              programme: { isActive: true },
              institution: {
                isActive: true,
                publicationStatus: 'PUBLISHED',
                verificationStatus: 'VERIFIED',
              },
            },
            select: { id: true },
          }),
        );
        break;
      case ShortlistEntityType.EXAMINATION:
        found = Boolean(
          await this.prisma.examination.findFirst({
            where: {
              id: entityId,
              isActive: true,
              publicationStatus: 'PUBLISHED',
              verificationStatus: 'VERIFIED',
            },
            select: { id: true },
          }),
        );
        break;
      case ShortlistEntityType.ADMISSION_CYCLE:
        found = Boolean(
          await this.prisma.admissionCycle.findFirst({
            where: { id: entityId, isActive: true },
            select: { id: true },
          }),
        );
        break;
      case ShortlistEntityType.HISTORICAL_CUTOFF:
        found = Boolean(
          await this.prisma.historicalCutoff.findFirst({
            where: {
              id: entityId,
              offering: {
                isActive: true,
                institution: {
                  isActive: true,
                  publicationStatus: 'PUBLISHED',
                  verificationStatus: 'VERIFIED',
                },
              },
            },
            select: { id: true },
          }),
        );
        break;
    }

    if (!found) {
      throw new AppException(
        'Educational opportunity not found or is not currently published',
        {
          statusCode: HttpStatus.NOT_FOUND,
          code: ErrorCode.NOT_FOUND,
        },
      );
    }
  }

  private hydrateRow(row: PopulatedShortlistItem): HydratedShortlistItem {
    const entityId = this.getEntityId(row);
    const base = {
      id: row.id,
      entityType: row.entityType,
      entityId,
      priority: row.priority,
      notes: row.notes,
      collectionId: row.collectionId,
      collectionName: row.collection?.name ?? null,
      savedAt: row.savedAt,
      updatedAt: row.updatedAt,
    };

    const unavailableResult = (label: string): HydratedShortlistItem => ({
      ...base,
      availability: 'UNAVAILABLE',
      title: `Unavailable ${label}`,
      subtitle: 'This educational record is currently unpublished or archived.',
      badges: ['Unavailable'],
      meta: {},
      detailUrl: null,
    });

    switch (row.entityType) {
      case ShortlistEntityType.INSTITUTION: {
        const inst = row.institution;
        if (
          !inst ||
          !inst.isActive ||
          inst.publicationStatus !== 'PUBLISHED' ||
          inst.verificationStatus !== 'VERIFIED'
        ) {
          return unavailableResult('Institution');
        }
        const annualFee =
          inst.programmeOfferings[0]?.feeStructures[0]?.totalAnnualAmount;
        return {
          ...base,
          availability: 'AVAILABLE',
          title: inst.canonicalName,
          subtitle:
            [inst.district?.name, inst.state?.name]
              .filter(Boolean)
              .join(', ') || 'India',
          badges: [inst.institutionType.name, inst.ownership.name],
          meta: {
            annualFee:
              annualFee !== undefined && annualFee !== null
                ? Number(annualFee)
                : null,
          },
          detailUrl: `/colleges/${inst.slug}`,
        };
      }
      case ShortlistEntityType.UNIVERSITY: {
        const uni = row.university;
        if (
          !uni ||
          !uni.isActive ||
          uni.publicationStatus !== 'PUBLISHED' ||
          uni.verificationStatus !== 'VERIFIED'
        ) {
          return unavailableResult('University');
        }
        return {
          ...base,
          availability: 'AVAILABLE',
          title: uni.name,
          subtitle: uni.state?.name ?? 'India',
          badges: [uni.universityCategory],
          meta: { establishedYear: uni.establishedYear },
          detailUrl: `/universities/${uni.slug}`,
        };
      }
      case ShortlistEntityType.PROGRAMME: {
        const prog = row.programme;
        if (!prog || !prog.isActive) {
          return unavailableResult('Course');
        }
        return {
          ...base,
          availability: 'AVAILABLE',
          title: prog.name,
          subtitle:
            [prog.educationLevel.name, prog.stream?.name]
              .filter(Boolean)
              .join(' · ') || prog.qualification.name,
          badges: [
            prog.educationLevel.name,
            ...(prog.defaultDuration
              ? [prog.defaultDuration.displayLabel]
              : []),
          ],
          meta: { code: prog.code },
          detailUrl: `/courses/${prog.slug}`,
        };
      }
      case ShortlistEntityType.PROGRAMME_OFFERING: {
        const off = row.offering;
        if (
          !off ||
          !off.isActive ||
          !off.programme.isActive ||
          !off.institution.isActive ||
          off.institution.publicationStatus !== 'PUBLISHED' ||
          off.institution.verificationStatus !== 'VERIFIED'
        ) {
          return unavailableResult('Programme Offering');
        }
        const annualFee = off.feeStructures[0]?.totalAnnualAmount;
        return {
          ...base,
          availability: 'AVAILABLE',
          title: `${off.programme.shortName ?? off.programme.name} — ${off.institution.shortName ?? off.institution.canonicalName}`,
          subtitle: `${off.institution.canonicalName}${off.institution.state?.name ? ` · ${off.institution.state.name}` : ''}`,
          badges: [
            off.programme.educationLevel.name,
            off.studyMode.name,
            ...(off.programme.defaultDuration
              ? [off.programme.defaultDuration.displayLabel]
              : []),
          ],
          meta: {
            intakeCapacity: off.totalIntake,
            annualFee:
              annualFee !== undefined && annualFee !== null
                ? Number(annualFee)
                : null,
          },
          detailUrl: `/colleges/${off.institution.slug}`,
        };
      }
      case ShortlistEntityType.EXAMINATION: {
        const exam = row.examination;
        if (
          !exam ||
          !exam.isActive ||
          exam.publicationStatus !== 'PUBLISHED' ||
          exam.verificationStatus !== 'VERIFIED'
        ) {
          return unavailableResult('Examination');
        }
        const firstSession = exam.sessions[0];
        const nextEvent = firstSession?.schedules[0];
        return {
          ...base,
          availability: 'AVAILABLE',
          title: exam.shortName
            ? `${exam.shortName} — ${exam.name}`
            : exam.name,
          subtitle: exam.authority.shortName ?? exam.authority.name,
          badges: [exam.category.name, exam.scopeLevel],
          meta: {
            sessionLabel: firstSession?.sessionLabel ?? null,
            nextEventName: nextEvent?.eventName ?? null,
            nextEventDate: nextEvent?.startDate
              ? nextEvent.startDate.toISOString()
              : null,
          },
          detailUrl: `/exams/${exam.slug}`,
        };
      }
      case ShortlistEntityType.ADMISSION_CYCLE: {
        const cycle = row.admissionCycle;
        if (!cycle || !cycle.isActive) {
          return unavailableResult('Admission Cycle');
        }
        const firstRound = cycle.counsellingSchemes[0]?.rounds[0];
        return {
          ...base,
          availability: 'AVAILABLE',
          title: cycle.cycleName,
          subtitle: `${cycle.authority.shortName ?? cycle.authority.name} · ${cycle.academicSession.name}`,
          badges: [
            cycle.cycleCode,
            ...(cycle.state?.name ? [cycle.state.name] : ['National']),
          ],
          meta: {
            roundName: firstRound?.roundName ?? null,
            deadline: firstRound?.endDate
              ? firstRound.endDate.toISOString()
              : null,
          },
          detailUrl: `/admissions?search=${encodeURIComponent(cycle.cycleCode)}`,
        };
      }
      case ShortlistEntityType.HISTORICAL_CUTOFF: {
        const cutoff = row.historicalCutoff;
        const off = cutoff?.offering;
        if (
          !cutoff ||
          !off ||
          !off.isActive ||
          !off.institution.isActive ||
          off.institution.publicationStatus !== 'PUBLISHED' ||
          off.institution.verificationStatus !== 'VERIFIED'
        ) {
          return unavailableResult('Historical Cutoff');
        }
        const rankText =
          cutoff.openingRank !== null || cutoff.closingRank !== null
            ? `${cutoff.openingRank ?? '—'} – ${cutoff.closingRank ?? '—'}`
            : null;
        return {
          ...base,
          availability: 'AVAILABLE',
          title: `${off.institution.shortName ?? off.institution.canonicalName} · ${off.programme.shortName ?? off.programme.name}`,
          subtitle: `${cutoff.academicSession.name} · ${cutoff.quota.name} · ${cutoff.reservationCategory.name}`,
          badges: [
            cutoff.cutoffType.replace(/_/g, ' '),
            ...(cutoff.examination
              ? [cutoff.examination.shortName ?? cutoff.examination.name]
              : []),
          ],
          meta: {
            openingRank: cutoff.openingRank,
            closingRank: cutoff.closingRank,
            rankRange: rankText,
          },
          detailUrl: `/cutoffs?search=${encodeURIComponent(off.institution.shortName ?? off.institution.canonicalName)}`,
        };
      }
    }
  }

  async getSummary(userId: string) {
    const studentProfileId = await this.resolveStudentProfileId(userId);
    const [items, collections] = await Promise.all([
      this.prisma.studentShortlistItem.findMany({
        where: { studentProfileId },
        select: {
          id: true,
          entityType: true,
          institutionId: true,
          universityId: true,
          programmeId: true,
          offeringId: true,
          examinationId: true,
          admissionCycleId: true,
          historicalCutoffId: true,
          collectionId: true,
        },
      }),
      this.prisma.studentShortlistCollection.findMany({
        where: { studentProfileId },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          description: true,
          _count: { select: { items: true } },
        },
      }),
    ]);

    const byType: Record<ShortlistEntityType, number> = {
      INSTITUTION: 0,
      UNIVERSITY: 0,
      PROGRAMME: 0,
      PROGRAMME_OFFERING: 0,
      EXAMINATION: 0,
      ADMISSION_CYCLE: 0,
      HISTORICAL_CUTOFF: 0,
    };
    const savedKeys: string[] = [];
    const savedExamIds: string[] = [];

    for (const item of items) {
      byType[item.entityType] += 1;
      const targetId = this.getEntityId(item);
      if (targetId) {
        savedKeys.push(`${item.entityType}:${targetId}`);
      }
      if (
        item.entityType === ShortlistEntityType.EXAMINATION &&
        item.examinationId
      ) {
        savedExamIds.push(item.examinationId);
      }
    }

    return {
      total: items.length,
      byType,
      savedKeys,
      savedExamIds,
      collections: collections.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        itemCount: c._count.items,
      })),
    };
  }

  async listItems(userId: string, query: ListShortlistQueryDto) {
    const studentProfileId = await this.resolveStudentProfileId(userId);
    const where: Prisma.StudentShortlistItemWhereInput = { studentProfileId };

    if (query.entityType) {
      where.entityType = query.entityType;
    }
    if (query.priority) {
      if (query.priority === 'UNSET') {
        where.priority = null;
      } else if (
        query.priority === 'HIGH' ||
        query.priority === 'INTERESTED' ||
        query.priority === 'EXPLORING'
      ) {
        where.priority = query.priority;
      }
    }
    if (query.collectionId) {
      where.collectionId = query.collectionId;
    }

    const rows = await this.prisma.studentShortlistItem.findMany({
      where,
      orderBy: { savedAt: 'desc' },
      include: SHORTLIST_ITEM_INCLUDE,
    });

    let hydrated = rows.map((row) => this.hydrateRow(row));

    if (query.availability) {
      hydrated = hydrated.filter(
        (item) => item.availability === query.availability,
      );
    }

    const search = query.search?.trim().toLowerCase();
    if (search) {
      hydrated = hydrated.filter((item) => {
        if (item.availability === 'UNAVAILABLE') {
          return (item.notes ?? '').toLowerCase().includes(search);
        }
        return (
          item.title.toLowerCase().includes(search) ||
          (item.subtitle ?? '').toLowerCase().includes(search) ||
          (item.notes ?? '').toLowerCase().includes(search) ||
          item.badges.some((b) => b.toLowerCase().includes(search))
        );
      });
    }

    const sort = query.sort ?? 'recent';
    hydrated.sort((a, b) => {
      if (sort === 'oldest') {
        return a.savedAt.getTime() - b.savedAt.getTime();
      }
      if (sort === 'name_asc') {
        return a.title.localeCompare(b.title);
      }
      if (sort === 'name_desc') {
        return b.title.localeCompare(a.title);
      }
      if (sort === 'priority') {
        const ra = a.priority ? PRIORITY_RANK[a.priority] : 99;
        const rb = b.priority ? PRIORITY_RANK[b.priority] : 99;
        if (ra !== rb) return ra - rb;
        return b.savedAt.getTime() - a.savedAt.getTime();
      }
      return b.savedAt.getTime() - a.savedAt.getTime();
    });

    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
    const total = hydrated.length;
    const paged = hydrated.slice((page - 1) * limit, page * limit);

    return createPaginatedResult(paged, total, page, limit);
  }

  async saveItem(
    userId: string,
    dto: CreateShortlistItemDto,
    correlationId?: string,
  ) {
    const studentProfileId = await this.resolveStudentProfileId(userId);
    await this.assertTargetEligible(dto.entityType, dto.entityId);

    if (dto.collectionId) {
      const col = await this.prisma.studentShortlistCollection.findFirst({
        where: { id: dto.collectionId, studentProfileId },
        select: { id: true },
      });
      if (!col) {
        throw new AppException('Shortlist collection not found', {
          statusCode: HttpStatus.NOT_FOUND,
          code: ErrorCode.NOT_FOUND,
        });
      }
    }

    const existingWhere: Prisma.StudentShortlistItemWhereInput = {
      studentProfileId,
      ...this.entityFilterField(dto.entityType, dto.entityId),
    };
    const existing = await this.prisma.studentShortlistItem.findFirst({
      where: existingWhere,
      include: SHORTLIST_ITEM_INCLUDE,
    });
    if (existing) {
      return { item: this.hydrateRow(existing), created: false };
    }

    const fkData: Partial<Prisma.StudentShortlistItemUncheckedCreateInput> = {
      institutionId:
        dto.entityType === ShortlistEntityType.INSTITUTION
          ? dto.entityId
          : null,
      universityId:
        dto.entityType === ShortlistEntityType.UNIVERSITY ? dto.entityId : null,
      programmeId:
        dto.entityType === ShortlistEntityType.PROGRAMME ? dto.entityId : null,
      offeringId:
        dto.entityType === ShortlistEntityType.PROGRAMME_OFFERING
          ? dto.entityId
          : null,
      examinationId:
        dto.entityType === ShortlistEntityType.EXAMINATION
          ? dto.entityId
          : null,
      admissionCycleId:
        dto.entityType === ShortlistEntityType.ADMISSION_CYCLE
          ? dto.entityId
          : null,
      historicalCutoffId:
        dto.entityType === ShortlistEntityType.HISTORICAL_CUTOFF
          ? dto.entityId
          : null,
    };

    try {
      const created = await this.prisma.studentShortlistItem.create({
        data: {
          studentProfileId,
          entityType: dto.entityType,
          ...fkData,
          priority: dto.priority ?? null,
          notes: dto.notes ? sanitizePlainText(dto.notes) || null : null,
          collectionId: dto.collectionId ?? null,
        },
        include: SHORTLIST_ITEM_INCLUDE,
      });

      await this.auditLogsService.recordAudit({
        actorId: userId,
        actorRole: 'STUDENT',
        action: 'student.shortlist.saved',
        targetEntity: 'StudentShortlistItem',
        targetRecordId: created.id,
        outcome: AuditOutcome.SUCCESS,
        correlationId,
        metadata: {
          entityType: dto.entityType,
          entityId: dto.entityId,
        },
      });

      return { item: this.hydrateRow(created), created: true };
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        const raced = await this.prisma.studentShortlistItem.findFirst({
          where: existingWhere,
          include: SHORTLIST_ITEM_INCLUDE,
        });
        if (raced) {
          return { item: this.hydrateRow(raced), created: false };
        }
      }
      throw err;
    }
  }

  async updateItem(
    userId: string,
    itemId: string,
    dto: UpdateShortlistItemDto,
    correlationId?: string,
  ) {
    const studentProfileId = await this.resolveStudentProfileId(userId);
    const existing = await this.prisma.studentShortlistItem.findFirst({
      where: { id: itemId, studentProfileId },
      select: { id: true },
    });
    if (!existing) {
      throw new AppException('Shortlist item not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    if (dto.collectionId) {
      const col = await this.prisma.studentShortlistCollection.findFirst({
        where: { id: dto.collectionId, studentProfileId },
        select: { id: true },
      });
      if (!col) {
        throw new AppException('Shortlist collection not found', {
          statusCode: HttpStatus.NOT_FOUND,
          code: ErrorCode.NOT_FOUND,
        });
      }
    }

    const updated = await this.prisma.studentShortlistItem.update({
      where: { id: itemId },
      data: {
        ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
        ...(dto.notes !== undefined
          ? {
              notes:
                dto.notes === null
                  ? null
                  : sanitizePlainText(dto.notes) || null,
            }
          : {}),
        ...(dto.collectionId !== undefined
          ? { collectionId: dto.collectionId }
          : {}),
      },
      include: SHORTLIST_ITEM_INCLUDE,
    });

    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: 'student.shortlist.updated',
      targetEntity: 'StudentShortlistItem',
      targetRecordId: itemId,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: {
        hasPriority: updated.priority !== null,
        hasCollection: updated.collectionId !== null,
      },
    });

    return this.hydrateRow(updated);
  }

  async removeItem(userId: string, itemId: string, correlationId?: string) {
    const studentProfileId = await this.resolveStudentProfileId(userId);
    const deleted = await this.prisma.studentShortlistItem.deleteMany({
      where: { id: itemId, studentProfileId },
    });
    if (deleted.count === 0) {
      throw new AppException('Shortlist item not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: 'student.shortlist.removed',
      targetEntity: 'StudentShortlistItem',
      targetRecordId: itemId,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
    });

    return { removed: true, id: itemId };
  }

  async removeByEntity(
    userId: string,
    entityType: ShortlistEntityType,
    entityId: string,
    correlationId?: string,
  ) {
    const studentProfileId = await this.resolveStudentProfileId(userId);
    const deleted = await this.prisma.studentShortlistItem.deleteMany({
      where: {
        studentProfileId,
        ...this.entityFilterField(entityType, entityId),
      },
    });

    if (deleted.count > 0) {
      await this.auditLogsService.recordAudit({
        actorId: userId,
        actorRole: 'STUDENT',
        action: 'student.shortlist.removed',
        targetEntity: 'StudentShortlistItem',
        targetRecordId: entityId,
        outcome: AuditOutcome.SUCCESS,
        correlationId,
        metadata: { entityType, entityId },
      });
    }

    return { removed: deleted.count > 0, entityType, entityId };
  }

  async listCollections(userId: string) {
    const studentProfileId = await this.resolveStudentProfileId(userId);
    const cols = await this.prisma.studentShortlistCollection.findMany({
      where: { studentProfileId },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        description: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { items: true } },
      },
    });
    return cols.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      itemCount: c._count.items,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    }));
  }

  async createCollection(
    userId: string,
    dto: CreateShortlistCollectionDto,
    correlationId?: string,
  ) {
    const studentProfileId = await this.resolveStudentProfileId(userId);
    const name = sanitizePlainText(dto.name);
    if (!name) {
      throw new AppException('Collection name is required', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    try {
      const created = await this.prisma.studentShortlistCollection.create({
        data: {
          studentProfileId,
          name,
          description: dto.description
            ? sanitizePlainText(dto.description) || null
            : null,
        },
      });
      await this.auditLogsService.recordAudit({
        actorId: userId,
        actorRole: 'STUDENT',
        action: 'student.shortlist.collection_created',
        targetEntity: 'StudentShortlistCollection',
        targetRecordId: created.id,
        outcome: AuditOutcome.SUCCESS,
        correlationId,
      });
      return { ...created, itemCount: 0 };
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        throw new AppException('A collection with this name already exists', {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        });
      }
      throw err;
    }
  }

  async updateCollection(
    userId: string,
    collectionId: string,
    dto: UpdateShortlistCollectionDto,
    correlationId?: string,
  ) {
    const studentProfileId = await this.resolveStudentProfileId(userId);
    const existing = await this.prisma.studentShortlistCollection.findFirst({
      where: { id: collectionId, studentProfileId },
      select: { id: true },
    });
    if (!existing) {
      throw new AppException('Shortlist collection not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    try {
      const updated = await this.prisma.studentShortlistCollection.update({
        where: { id: collectionId },
        data: {
          ...(dto.name !== undefined
            ? { name: sanitizePlainText(dto.name) }
            : {}),
          ...(dto.description !== undefined
            ? {
                description:
                  dto.description === null
                    ? null
                    : sanitizePlainText(dto.description) || null,
              }
            : {}),
        },
        include: { _count: { select: { items: true } } },
      });
      await this.auditLogsService.recordAudit({
        actorId: userId,
        actorRole: 'STUDENT',
        action: 'student.shortlist.collection_updated',
        targetEntity: 'StudentShortlistCollection',
        targetRecordId: collectionId,
        outcome: AuditOutcome.SUCCESS,
        correlationId,
      });
      return {
        id: updated.id,
        name: updated.name,
        description: updated.description,
        itemCount: updated._count.items,
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
      };
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        throw new AppException('A collection with this name already exists', {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        });
      }
      throw err;
    }
  }

  async deleteCollection(
    userId: string,
    collectionId: string,
    correlationId?: string,
  ) {
    const studentProfileId = await this.resolveStudentProfileId(userId);
    const deleted = await this.prisma.studentShortlistCollection.deleteMany({
      where: { id: collectionId, studentProfileId },
    });
    if (deleted.count === 0) {
      throw new AppException('Shortlist collection not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: 'student.shortlist.collection_deleted',
      targetEntity: 'StudentShortlistCollection',
      targetRecordId: collectionId,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
    });

    return { removed: true, id: collectionId };
  }
}
