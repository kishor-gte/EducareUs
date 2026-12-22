import { HttpStatus, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../common/enums/error-code.enum';
import { AppException } from '../../common/exceptions/app.exception';
import { PrismaService } from '../../infrastructure/database/prisma.service';

export interface ListInstitutionsQuery {
  search?: string;
  stateId?: string;
  districtId?: string;
  institutionTypeId?: string;
  ownershipIds?: string;
  educationLevelId?: string;
  streamId?: string;
  studyModeId?: string;
  authorityId?: string;
  universityId?: string;
  minFee?: string;
  maxFee?: string;
  sort?: 'name_asc' | 'name_desc' | 'established_asc' | 'established_desc';
  page?: string;
  limit?: string;
}

@Injectable()
export class PublicDiscoveryService {
  constructor(private readonly prisma: PrismaService) {}

  async getFilterOptions() {
    const [
      states,
      institutionTypes,
      ownerships,
      streams,
      studyModes,
      educationLevels,
      regulatoryAuthorities,
      universities,
      disciplines,
      qualifications,
      examinationCategories,
      examinationAuthorities,
      academicSessions,
      admissionAuthorities,
      admissionQuotas,
      reservationCategories,
    ] = await Promise.all([
      this.prisma.stateUnionTerritory.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.institutionType.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.institutionOwnership.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.stream.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.studyMode.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.educationLevel.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.regulatoryAuthority.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.university.findMany({
        where: {
          isActive: true,
          publicationStatus: 'PUBLISHED',
          verificationStatus: 'VERIFIED',
        },
        select: { id: true, name: true, shortName: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.discipline.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.qualification.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.examinationCategory.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.examinationAuthority.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true, shortName: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.academicSession.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true },
        orderBy: { name: 'desc' },
      }),
      this.prisma.admissionAuthority.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true, shortName: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.admissionQuota.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true, scope: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.reservationCategory.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    return {
      states,
      institutionTypes,
      ownerships,
      streams,
      studyModes,
      educationLevels,
      regulatoryAuthorities,
      universities,
      disciplines,
      qualifications,
      examinationCategories,
      examinationAuthorities,
      academicSessions,
      admissionAuthorities,
      admissionQuotas,
      reservationCategories,
    };
  }

  async listDistricts(stateId?: string) {
    if (!stateId) return [];
    return this.prisma.district.findMany({
      where: { isActive: true, stateId },
      select: { id: true, name: true, stateId: true },
      orderBy: { name: 'asc' },
    });
  }

  async listInstitutions(query: ListInstitutionsQuery) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 12));
    const skip = (page - 1) * limit;

    const ownershipIdList = query.ownershipIds
      ? query.ownershipIds
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const where: Record<string, unknown> = {
      isActive: true,
      publicationStatus: 'PUBLISHED',
      verificationStatus: 'VERIFIED',
    };

    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [
        { canonicalName: { contains: q, mode: 'insensitive' } },
        { shortName: { contains: q, mode: 'insensitive' } },
        { state: { name: { contains: q, mode: 'insensitive' } } },
        { district: { name: { contains: q, mode: 'insensitive' } } },
        { institutionType: { name: { contains: q, mode: 'insensitive' } } },
        { parentUniversity: { name: { contains: q, mode: 'insensitive' } } },
        {
          programmeOfferings: {
            some: {
              isActive: true,
              programme: { name: { contains: q, mode: 'insensitive' } },
            },
          },
        },
      ];
    }
    if (query.stateId) where.stateId = query.stateId;
    if (query.districtId) where.districtId = query.districtId;
    if (query.institutionTypeId) {
      where.institutionTypeId = query.institutionTypeId;
    }
    if (ownershipIdList.length > 0) {
      where.ownershipId = { in: ownershipIdList };
    }
    if (query.universityId) {
      where.parentUniversityId = query.universityId;
    }
    if (query.authorityId) {
      const existingAnd = Array.isArray(where.AND)
        ? (where.AND as Array<Record<string, unknown>>)
        : [];
      where.AND = [
        ...existingAnd,
        {
          OR: [
            { approvals: { some: { authorityId: query.authorityId } } },
            { recognitions: { some: { authorityId: query.authorityId } } },
          ],
        },
      ];
    }

    if (query.streamId || query.studyModeId || query.educationLevelId) {
      const programmeWhere: Record<string, unknown> = {};
      if (query.streamId) programmeWhere.streamId = query.streamId;
      if (query.educationLevelId) {
        programmeWhere.educationLevelId = query.educationLevelId;
      }

      const offeringSome: Record<string, unknown> = {
        isActive: true,
        ...(query.studyModeId ? { studyModeId: query.studyModeId } : {}),
        ...(Object.keys(programmeWhere).length > 0
          ? { programme: programmeWhere }
          : {}),
      };

      where.programmeOfferings = {
        some: offeringSome,
      };
    }

    let orderBy: Record<string, 'asc' | 'desc'> = { canonicalName: 'asc' };
    if (query.sort === 'name_desc') orderBy = { canonicalName: 'desc' };
    else if (query.sort === 'established_asc')
      orderBy = { establishedYear: 'asc' };
    else if (query.sort === 'established_desc')
      orderBy = { establishedYear: 'desc' };

    const [items, total] = await Promise.all([
      this.prisma.educationalInstitution.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: {
          id: true,
          canonicalName: true,
          shortName: true,
          slug: true,
          establishedYear: true,
          description: true,
          isInstituteOfNationalImportance: true,
          isOpenEducation: true,
          isOnlineEducation: true,
          verificationStatus: true,
          publicationStatus: true,
          institutionType: { select: { id: true, code: true, name: true } },
          ownership: { select: { id: true, code: true, name: true } },
          state: { select: { id: true, name: true } },
          district: { select: { id: true, name: true } },
          parentUniversity: { select: { id: true, name: true } },
          websites: {
            select: { url: true, isPrimary: true },
            take: 1,
          },
          media: {
            select: { url: true, mediaType: true },
            take: 2,
          },
          accreditations: {
            select: {
              id: true,
            },
            take: 3,
          },
          approvals: {
            select: {
              id: true,
              authority: { select: { code: true, name: true } },
            },
            take: 3,
          },
          rankings: {
            take: 2,
          },
          programmeOfferings: {
            where: { isActive: true },
            select: {
              id: true,
              programme: {
                select: {
                  id: true,
                  name: true,
                  educationLevel: { select: { id: true, name: true } },
                  stream: { select: { id: true, name: true } },
                },
              },
            },
            take: 6,
          },
          _count: {
            select: { programmeOfferings: { where: { isActive: true } } },
          },
        },
      }),
      this.prisma.educationalInstitution.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async getInstitutionBySlug(slug: string) {
    const inst = await this.prisma.educationalInstitution.findFirst({
      where: {
        slug,
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
      include: {
        institutionType: { select: { id: true, code: true, name: true } },
        ownership: { select: { id: true, code: true, name: true } },
        state: { select: { id: true, name: true } },
        district: { select: { id: true, name: true } },
        parentUniversity: { select: { id: true, name: true, slug: true } },
        websites: true,
        contacts: true,
        addresses: true,
        media: true,
        facilities: true,
        rankings: true,
        accreditations: true,
        recognitions: {
          include: { authority: { select: { code: true, name: true } } },
        },
        approvals: {
          include: { authority: { select: { code: true, name: true } } },
        },
        boardAffiliations: {
          where: { isCurrent: true },
          include: {
            board: {
              select: { id: true, code: true, name: true, shortName: true },
            },
          },
        },
        placementStats: {
          orderBy: { createdAt: 'desc' },
          include: {
            offering: {
              select: {
                id: true,
                programme: { select: { id: true, name: true } },
              },
            },
            academicSession: { select: { id: true, name: true } },
          },
          take: 25,
        },
        programmeOfferings: {
          where: { isActive: true },
          include: {
            programme: {
              select: {
                id: true,
                code: true,
                slug: true,
                name: true,
                shortName: true,
                educationLevel: { select: { id: true, name: true } },
                stream: { select: { id: true, name: true } },
                discipline: { select: { id: true, name: true } },
                qualification: { select: { id: true, name: true } },
                branch: { select: { id: true, name: true } },
                specialisation: { select: { id: true, name: true } },
              },
            },
            studyMode: { select: { id: true, name: true } },
            admissionMethod: { select: { id: true, name: true } },
            feeStructures: {
              include: {
                academicSession: { select: { id: true, name: true } },
                quota: { select: { id: true, name: true } },
                reservationCategory: { select: { id: true, name: true } },
                components: {
                  include: {
                    feeCategory: { select: { id: true, name: true } },
                  },
                },
              },
            },
            seatMatrices: {
              include: {
                academicSession: { select: { id: true, name: true } },
                admissionCycle: {
                  select: {
                    id: true,
                    cycleName: true,
                    authority: { select: { name: true, shortName: true } },
                  },
                },
                availabilities: {
                  include: {
                    quota: { select: { id: true, name: true } },
                    reservationCategory: { select: { id: true, name: true } },
                    counsellingRound: { select: { id: true, roundName: true } },
                  },
                },
              },
            },
            historicalCutoffs: {
              include: {
                academicSession: { select: { id: true, name: true } },
                examination: {
                  select: {
                    id: true,
                    code: true,
                    slug: true,
                    name: true,
                    shortName: true,
                  },
                },
                quota: { select: { id: true, name: true } },
                reservationCategory: { select: { id: true, name: true } },
                counsellingRound: { select: { id: true, roundName: true } },
              },
              take: 50,
            },
            eligibilityRules: {
              include: {
                entryQualificationLevel: { select: { id: true, name: true } },
              },
            },
          },
          take: 50,
        },
      },
    });

    if (!inst) {
      throw new AppException('Institution not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return inst;
  }

  async listUniversities(
    search?: string,
    stateId?: string,
    universityCategory?: string,
  ) {
    const where: Record<string, unknown> = {
      isActive: true,
      publicationStatus: 'PUBLISHED',
      verificationStatus: 'VERIFIED',
    };
    if (search?.trim()) {
      const q = search.trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { shortName: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (stateId) where.stateId = stateId;
    if (universityCategory) where.universityCategory = universityCategory;

    return this.prisma.university.findMany({
      where,
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        shortName: true,
        slug: true,
        universityCategory: true,
        establishedYear: true,
        websiteUrl: true,
        state: { select: { id: true, name: true } },
      },
    });
  }

  async getUniversityBySlug(slug: string) {
    const university = await this.prisma.university.findFirst({
      where: {
        slug,
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
      select: {
        id: true,
        name: true,
        shortName: true,
        slug: true,
        universityCategory: true,
        aisheCode: true,
        ugcId: true,
        establishedYear: true,
        websiteUrl: true,
        state: { select: { id: true, name: true } },
        district: { select: { id: true, name: true } },
        ownedInstitutions: {
          where: {
            isActive: true,
            publicationStatus: 'PUBLISHED',
            verificationStatus: 'VERIFIED',
          },
          orderBy: { canonicalName: 'asc' },
          select: {
            id: true,
            canonicalName: true,
            shortName: true,
            slug: true,
            institutionType: { select: { name: true } },
            state: { select: { name: true } },
            district: { select: { name: true } },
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
          select: {
            affiliationType: true,
            institution: {
              select: {
                id: true,
                canonicalName: true,
                shortName: true,
                slug: true,
                institutionType: { select: { name: true } },
                state: { select: { name: true } },
                district: { select: { name: true } },
              },
            },
          },
        },
      },
    });

    if (!university) {
      throw new AppException('University not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return university;
  }

  async listEducationBoards(stateId?: string) {
    const where: Record<string, unknown> = {
      isActive: true,
    };
    if (stateId) where.stateId = stateId;

    return this.prisma.educationBoard.findMany({
      where,
      orderBy: { name: 'asc' },
      select: {
        id: true,
        code: true,
        name: true,
        shortName: true,
        boardScope: true,
        websiteUrl: true,
        state: { select: { id: true, name: true } },
      },
    });
  }

  private static readonly LEVEL_ALIAS_MAP: Record<string, string[]> = {
    ug: ['UNDERGRADUATE'],
    undergraduate: ['UNDERGRADUATE'],
    pg: ['POSTGRADUATE'],
    postgraduate: ['POSTGRADUATE'],
    prof: ['PROFESSIONAL_QUALIFICATION'],
    professional: ['PROFESSIONAL_QUALIFICATION'],
    'professional-qualification': ['PROFESSIONAL_QUALIFICATION'],
  };

  async listProgrammes(query: {
    search?: string;
    educationLevelId?: string;
    level?: string;
    streamId?: string;
    disciplineId?: string;
    qualificationId?: string;
    studyModeId?: string;
    page?: string | number;
    limit?: string | number;
  }) {
    const page = Math.max(
      1,
      Number.parseInt(String(query.page ?? '1'), 10) || 1,
    );
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(String(query.limit ?? '12'), 10) || 12),
    );
    const skip = (page - 1) * limit;

    // BUG-004 & BUG-005: only expose active, published, verified programmes publicly
    const where: Record<string, unknown> = {
      isActive: true,
      publicationStatus: 'PUBLISHED',
      verificationStatus: 'VERIFIED',
    };
    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { shortName: { contains: q, mode: 'insensitive' } },
        { code: { contains: q, mode: 'insensitive' } },
        { stream: { name: { contains: q, mode: 'insensitive' } } },
        { discipline: { name: { contains: q, mode: 'insensitive' } } },
        { qualification: { name: { contains: q, mode: 'insensitive' } } },
      ];
    }
    if (query.educationLevelId) {
      where.educationLevelId = query.educationLevelId;
    } else if (query.level?.trim()) {
      const normalized = query.level.trim().toLowerCase();
      const mappedCodes = PublicDiscoveryService.LEVEL_ALIAS_MAP[normalized];
      if (mappedCodes && mappedCodes.length > 0) {
        where.educationLevel = {
          code: { in: mappedCodes },
        };
      } else {
        where.educationLevel = {
          OR: [
            { code: { equals: normalized.toUpperCase() } },
            { slug: { equals: normalized } },
          ],
        };
      }
    }
    if (query.streamId) where.streamId = query.streamId;
    if (query.disciplineId) where.disciplineId = query.disciplineId;
    if (query.qualificationId) where.qualificationId = query.qualificationId;
    if (query.studyModeId) {
      where.offerings = {
        some: {
          isActive: true,
          studyModeId: query.studyModeId,
          institution: {
            isActive: true,
            publicationStatus: 'PUBLISHED',
            verificationStatus: 'VERIFIED',
          },
        },
      };
    }

    const [items, total] = await Promise.all([
      this.prisma.programme.findMany({
        where,
        orderBy: { name: 'asc' },
        skip,
        take: limit,
        select: {
          id: true,
          code: true,
          slug: true,
          name: true,
          shortName: true,
          description: true,
          educationLevel: { select: { id: true, code: true, name: true } },
          qualification: { select: { id: true, name: true } },
          stream: { select: { id: true, name: true } },
          discipline: { select: { id: true, name: true } },
          branch: { select: { id: true, name: true } },
          specialisation: { select: { id: true, name: true } },
          _count: {
            select: {
              offerings: {
                where: {
                  isActive: true,
                  institution: {
                    isActive: true,
                    publicationStatus: 'PUBLISHED',
                    verificationStatus: 'VERIFIED',
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.programme.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async getProgrammeBySlug(slug: string) {
    const programme = await this.prisma.programme.findFirst({
      where: {
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
        OR: [{ slug }, { code: slug }],
      },
      include: {
        educationLevel: { select: { id: true, code: true, name: true } },
        qualification: { select: { id: true, name: true } },
        stream: { select: { id: true, name: true } },
        discipline: { select: { id: true, name: true } },
        branch: { select: { id: true, name: true } },
        specialisation: { select: { id: true, name: true } },
        defaultDuration: {
          select: {
            id: true,
            code: true,
            displayLabel: true,
            years: true,
            months: true,
            semesters: true,
          },
        },
        defaultStudyMode: { select: { id: true, code: true, name: true } },
        defaultLearningMode: { select: { id: true, code: true, name: true } },
        creditSystem: { select: { id: true, code: true, name: true } },
        eligibilities: {
          include: {
            entryQualificationLevel: { select: { id: true, name: true } },
            requiredStream: { select: { id: true, name: true } },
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
          select: {
            id: true,
            totalIntake: true,
            institution: {
              select: {
                id: true,
                canonicalName: true,
                shortName: true,
                slug: true,
                state: { select: { id: true, name: true } },
                district: { select: { id: true, name: true } },
                ownership: { select: { id: true, name: true } },
                institutionType: { select: { id: true, name: true } },
              },
            },
            studyMode: { select: { id: true, name: true } },
          },
          take: 50,
        },
      },
    });

    if (!programme) {
      throw new AppException('Programme not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return programme;
  }

  async listExaminations(query: {
    search?: string;
    categoryId?: string;
    authorityId?: string;
    scopeLevel?: string;
    stateId?: string;
    competitiveOnly?: string;
    sort?: 'name_asc' | 'name_desc';
    page?: string;
    limit?: string;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 12));
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {
      isActive: true,
      publicationStatus: 'PUBLISHED',
      verificationStatus: 'VERIFIED',
    };
    const andConditions: Array<Record<string, unknown>> = [];
    if (query.search?.trim()) {
      const q = query.search.trim();
      andConditions.push({
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { shortName: { contains: q, mode: 'insensitive' } },
          { code: { contains: q, mode: 'insensitive' } },
          { authority: { name: { contains: q, mode: 'insensitive' } } },
          { category: { name: { contains: q, mode: 'insensitive' } } },
        ],
      });
    }
    if (query.competitiveOnly === 'true' || query.competitiveOnly === '1') {
      andConditions.push({
        OR: [
          {
            examPurpose: {
              in: [
                'COMPETITIVE',
                'GOVERNMENT_COMPETITIVE',
                'RECRUITMENT',
                'GOVERNMENT_RECRUITMENT',
                'CIVIL_SERVICES',
              ],
            },
          },
          {
            category: {
              code: { contains: 'COMPETITIVE', mode: 'insensitive' },
            },
          },
          {
            category: {
              code: { contains: 'RECRUITMENT', mode: 'insensitive' },
            },
          },
          { category: { code: { contains: 'RAILWAY', mode: 'insensitive' } } },
          { category: { code: { contains: 'BANKING', mode: 'insensitive' } } },
          { category: { code: { contains: 'DEFENCE', mode: 'insensitive' } } },
          { category: { code: { contains: 'CIVIL', mode: 'insensitive' } } },
        ],
      });
    }
    if (andConditions.length > 0) {
      where.AND = andConditions;
    }
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.authorityId) where.authorityId = query.authorityId;
    if (query.scopeLevel) where.scopeLevel = query.scopeLevel;
    if (query.stateId) where.stateId = query.stateId;

    const orderBy: Record<string, 'asc' | 'desc'> =
      query.sort === 'name_desc' ? { name: 'desc' } : { name: 'asc' };

    const [items, total] = await Promise.all([
      this.prisma.examination.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: {
          id: true,
          code: true,
          slug: true,
          name: true,
          shortName: true,
          examPurpose: true,
          scopeLevel: true,
          officialUrl: true,
          description: true,
          state: { select: { id: true, name: true } },
          category: { select: { id: true, name: true } },
          authority: { select: { id: true, name: true, shortName: true } },
          sessions: {
            where: { isActive: true },
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              id: true,
              sessionLabel: true,
              schedules: {
                orderBy: { startDate: 'asc' },
                take: 3,
                select: {
                  id: true,
                  eventType: true,
                  eventName: true,
                  startDate: true,
                  endDate: true,
                  isTentative: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.examination.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async getExaminationBySlug(slug: string) {
    const exam = await this.prisma.examination.findFirst({
      where: {
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
        OR: [{ slug }, { code: slug }],
      },
      include: {
        category: { select: { id: true, name: true } },
        authority: {
          select: { id: true, name: true, shortName: true, websiteUrl: true },
        },
        state: { select: { id: true, name: true } },
        sessions: {
          where: { isActive: true },
          orderBy: { createdAt: 'desc' },
          include: {
            academicSession: { select: { id: true, name: true } },
            schedules: { orderBy: { startDate: 'asc' } },
            fees: {
              include: {
                reservationCategory: { select: { id: true, name: true } },
              },
            },
            applications: true,
          },
        },
        eligibilities: {
          include: {
            entryQualificationLevel: { select: { id: true, name: true } },
            requiredStream: { select: { id: true, name: true } },
          },
        },
        patterns: true,
        syllabi: {
          include: {
            subject: { select: { id: true, name: true } },
          },
        },
        programmeMappings: {
          where: { programme: { isActive: true } },
          include: {
            programme: {
              select: {
                id: true,
                code: true,
                slug: true,
                name: true,
                shortName: true,
                educationLevel: { select: { id: true, name: true } },
                stream: { select: { id: true, name: true } },
              },
            },
          },
        },
        institutionMappings: {
          where: {
            institution: {
              isActive: true,
              publicationStatus: 'PUBLISHED',
              verificationStatus: 'VERIFIED',
            },
          },
          include: {
            institution: {
              select: {
                id: true,
                canonicalName: true,
                shortName: true,
                slug: true,
                state: { select: { id: true, name: true } },
              },
            },
          },
          take: 50,
        },
      },
    });

    if (!exam) {
      throw new AppException('Examination not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return exam;
  }

  async listExamCalendar(query: {
    month?: string;
    eventType?: string;
    examinationId?: string;
    examinationIds?: string;
    categoryId?: string;
  }) {
    const uuidFilter = query.examinationIds
      ?.split(',')
      .map((s) => s.trim())
      .filter((s) =>
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          s,
        ),
      );
    if (
      query.examinationIds !== undefined &&
      (!uuidFilter || uuidFilter.length === 0)
    ) {
      return [];
    }

    const where: Record<string, unknown> = {
      examSession: {
        isActive: true,
        examination: {
          isActive: true,
          publicationStatus: 'PUBLISHED',
          verificationStatus: 'VERIFIED',
          ...(query.examinationId ? { id: query.examinationId } : {}),
          ...(uuidFilter && uuidFilter.length > 0
            ? { id: { in: uuidFilter } }
            : {}),
          ...(query.categoryId ? { categoryId: query.categoryId } : {}),
        },
      },
    };

    if (query.eventType) {
      // BUG-033 & BUG-034: keep compatibility between legacy EXAM_DATE and canonical EXAMINATION
      if (
        query.eventType === 'EXAMINATION' ||
        query.eventType === 'EXAM_DATE'
      ) {
        where.eventType = { in: ['EXAMINATION', 'EXAM_DATE'] };
      } else {
        where.eventType = query.eventType;
      }
    }

    if (query.month && /^\d{4}-\d{2}$/.test(query.month)) {
      const [y, m] = query.month.split('-').map(Number);
      const start = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0));
      const end = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999));
      where.OR = [
        {
          startDate: { lte: end },
          endDate: { gte: start },
        },
        {
          startDate: { gte: start, lte: end },
          endDate: null,
        },
      ];
    }

    return this.prisma.examinationSchedule.findMany({
      where,
      orderBy: [{ startDate: 'asc' }, { createdAt: 'desc' }],
      take: 200,
      include: {
        examSession: {
          select: {
            id: true,
            sessionLabel: true,
            academicSession: { select: { id: true, name: true } },
            examination: {
              select: {
                id: true,
                code: true,
                slug: true,
                name: true,
                shortName: true,
                officialUrl: true,
                category: { select: { id: true, name: true } },
                authority: {
                  select: { id: true, name: true, shortName: true },
                },
              },
            },
          },
        },
      },
    });
  }

  async listAdmissions(query: {
    search?: string;
    academicSessionId?: string;
    authorityId?: string;
    stateId?: string;
    sort?: 'name_asc' | 'name_desc';
    page?: string;
    limit?: string;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 12));
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {
      isActive: true,
    };
    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [
        { cycleName: { contains: q, mode: 'insensitive' } },
        { cycleCode: { contains: q, mode: 'insensitive' } },
        { authority: { name: { contains: q, mode: 'insensitive' } } },
        { state: { name: { contains: q, mode: 'insensitive' } } },
      ];
    }
    if (query.academicSessionId) {
      where.academicSessionId = query.academicSessionId;
    }
    if (query.authorityId) where.authorityId = query.authorityId;
    if (query.stateId) where.stateId = query.stateId;

    const orderBy: Record<string, 'asc' | 'desc'> =
      query.sort === 'name_desc' ? { cycleName: 'desc' } : { cycleName: 'asc' };

    const [items, total] = await Promise.all([
      this.prisma.admissionCycle.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          academicSession: { select: { id: true, name: true } },
          authority: {
            select: { id: true, name: true, shortName: true, websiteUrl: true },
          },
          state: { select: { id: true, name: true } },
          counsellingSchemes: {
            include: {
              rounds: {
                orderBy: { roundNumber: 'asc' },
              },
            },
          },
          seatMatrices: {
            where: {
              offering: {
                isActive: true,
                institution: {
                  isActive: true,
                  publicationStatus: 'PUBLISHED',
                  verificationStatus: 'VERIFIED',
                },
              },
            },
            include: {
              offering: {
                select: {
                  id: true,
                  institution: {
                    select: { id: true, canonicalName: true, slug: true },
                  },
                  programme: {
                    select: { id: true, name: true, slug: true, code: true },
                  },
                },
              },
            },
            take: 10,
          },
        },
      }),
      this.prisma.admissionCycle.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async listCutoffs(query: {
    search?: string;
    examinationId?: string;
    academicSessionId?: string;
    institutionId?: string;
    programmeId?: string;
    quotaId?: string;
    reservationCategoryId?: string;
    cutoffType?: string;
    sort?: 'rank_asc' | 'rank_desc' | 'year_desc';
    page?: string;
    limit?: string;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 15));
    const skip = (page - 1) * limit;

    const offeringWhere: Record<string, unknown> = {
      isActive: true,
      institution: {
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
        ...(query.institutionId ? { id: query.institutionId } : {}),
      },
      ...(query.programmeId ? { programmeId: query.programmeId } : {}),
    };

    const where: Record<string, unknown> = {
      offering: offeringWhere,
    };

    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [
        {
          offering: {
            institution: {
              canonicalName: { contains: q, mode: 'insensitive' },
            },
          },
        },
        {
          offering: {
            programme: { name: { contains: q, mode: 'insensitive' } },
          },
        },
        { examination: { name: { contains: q, mode: 'insensitive' } } },
        { examination: { shortName: { contains: q, mode: 'insensitive' } } },
      ];
    }

    if (query.examinationId) where.examinationId = query.examinationId;
    if (query.academicSessionId) {
      where.academicSessionId = query.academicSessionId;
    }
    if (query.quotaId) where.quotaId = query.quotaId;
    if (query.reservationCategoryId) {
      where.reservationCategoryId = query.reservationCategoryId;
    }
    if (query.cutoffType) where.cutoffType = query.cutoffType;

    let orderBy: Array<Record<string, unknown>> = [
      { closingRank: 'asc' },
      { createdAt: 'desc' },
    ];
    if (query.sort === 'rank_desc') {
      orderBy = [{ closingRank: 'desc' }, { createdAt: 'desc' }];
    } else if (query.sort === 'year_desc') {
      orderBy = [{ academicSession: { name: 'desc' } }, { closingRank: 'asc' }];
    }

    const [items, total] = await Promise.all([
      this.prisma.historicalCutoff.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          academicSession: { select: { id: true, name: true } },
          examination: {
            select: {
              id: true,
              code: true,
              slug: true,
              name: true,
              shortName: true,
            },
          },
          counsellingRound: {
            select: { id: true, roundNumber: true, roundName: true },
          },
          quota: { select: { id: true, code: true, name: true } },
          reservationCategory: { select: { id: true, code: true, name: true } },
          offering: {
            select: {
              id: true,
              institution: {
                select: {
                  id: true,
                  canonicalName: true,
                  shortName: true,
                  slug: true,
                  state: { select: { id: true, name: true } },
                },
              },
              programme: {
                select: {
                  id: true,
                  code: true,
                  slug: true,
                  name: true,
                  shortName: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.historicalCutoff.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async getCutoffTrends(query: {
    examinationId?: string;
    programmeId?: string;
    quotaId?: string;
    reservationCategoryId?: string;
    institutionId?: string;
  }) {
    const where: Record<string, unknown> = {
      offering: {
        isActive: true,
        institution: {
          isActive: true,
          publicationStatus: 'PUBLISHED',
          verificationStatus: 'VERIFIED',
          ...(query.institutionId ? { id: query.institutionId } : {}),
        },
        ...(query.programmeId ? { programmeId: query.programmeId } : {}),
      },
    };
    if (query.examinationId) where.examinationId = query.examinationId;
    if (query.quotaId) where.quotaId = query.quotaId;
    if (query.reservationCategoryId) {
      where.reservationCategoryId = query.reservationCategoryId;
    }

    const records = await this.prisma.historicalCutoff.findMany({
      where,
      select: {
        openingRank: true,
        closingRank: true,
        cutoffType: true,
        academicSession: { select: { id: true, name: true } },
      },
      orderBy: { academicSession: { name: 'asc' } },
      take: 500,
    });

    const grouped = new Map<
      string,
      {
        session: string;
        cutoffType: string;
        closingRanks: number[];
        openingRanks: number[];
      }
    >();

    for (const r of records) {
      const key = `${r.academicSession.name}::${r.cutoffType}`;
      const entry = grouped.get(key) ?? {
        session: r.academicSession.name,
        cutoffType: r.cutoffType,
        closingRanks: [],
        openingRanks: [],
      };
      if (r.closingRank !== null) entry.closingRanks.push(r.closingRank);
      if (r.openingRank !== null) entry.openingRanks.push(r.openingRank);
      grouped.set(key, entry);
    }

    return Array.from(grouped.values()).map((g) => {
      const sortedClose = [...g.closingRanks].sort((a, b) => a - b);
      const minClosing = sortedClose[0] ?? null;
      const maxClosing = sortedClose[sortedClose.length - 1] ?? null;
      const mid = Math.floor(sortedClose.length / 2);
      const medianClosing =
        sortedClose.length === 0
          ? null
          : sortedClose.length % 2 === 1
            ? sortedClose[mid]
            : Number(
                ((sortedClose[mid - 1] + sortedClose[mid]) / 2).toFixed(2),
              );
      return {
        session: g.session,
        cutoffType: g.cutoffType,
        sampleSize: g.closingRanks.length,
        minClosingRank: minClosing,
        medianClosingRank: medianClosing,
        maxClosingRank: maxClosing,
      };
    });
  }

  async listStreams() {
    return this.prisma.stream.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        code: true,
        name: true,
        slug: true,
        description: true,
        _count: {
          select: {
            programmes: {
              where: {
                isActive: true,
                publicationStatus: 'PUBLISHED',
                verificationStatus: 'VERIFIED',
              },
            },
            disciplines: true,
          },
        },
      },
    });
  }

  async getStreamBySlug(
    slug: string,
    query?: { page?: string | number; limit?: string | number },
  ) {
    const page = Math.max(
      1,
      Number.parseInt(String(query?.page ?? '1'), 10) || 1,
    );
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(String(query?.limit ?? '24'), 10) || 24),
    );
    const skip = (page - 1) * limit;

    const stream = await this.prisma.stream.findFirst({
      where: {
        isActive: true,
        OR: [{ slug }, { code: slug.toUpperCase() }],
      },
      select: {
        id: true,
        code: true,
        name: true,
        slug: true,
        description: true,
        disciplines: {
          select: {
            discipline: {
              select: { id: true, code: true, name: true, slug: true },
            },
          },
        },
      },
    });

    if (!stream) {
      throw new AppException('Stream not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const progWhere = {
      streamId: stream.id,
      isActive: true,
      publicationStatus: 'PUBLISHED' as const,
      verificationStatus: 'VERIFIED' as const,
    };

    const [programmes, programmesTotal] = await Promise.all([
      this.prisma.programme.findMany({
        where: progWhere,
        orderBy: { name: 'asc' },
        skip,
        take: limit,
        select: {
          id: true,
          code: true,
          slug: true,
          name: true,
          shortName: true,
          educationLevel: { select: { id: true, name: true } },
          qualification: { select: { id: true, name: true } },
          discipline: { select: { id: true, name: true } },
        },
      }),
      this.prisma.programme.count({ where: progWhere }),
    ]);

    return {
      ...stream,
      programmes,
      programmesTotal,
      programmesPage: page,
      programmesLimit: limit,
      programmesTotalPages: Math.max(1, Math.ceil(programmesTotal / limit)),
    };
  }

  async listUpdates() {
    const [examSchedules, admissionCycles] = await Promise.all([
      this.prisma.examinationSchedule.findMany({
        where: {
          examSession: {
            isActive: true,
            examination: {
              isActive: true,
              publicationStatus: 'PUBLISHED',
              verificationStatus: 'VERIFIED',
            },
          },
        },
        orderBy: [{ startDate: 'desc' }, { updatedAt: 'desc' }],
        take: 25,
        select: {
          id: true,
          eventType: true,
          eventName: true,
          startDate: true,
          endDate: true,
          isTentative: true,
          notes: true,
          updatedAt: true,
          examSession: {
            select: {
              sessionLabel: true,
              examination: {
                select: {
                  id: true,
                  name: true,
                  shortName: true,
                  slug: true,
                  officialUrl: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.admissionCycle.findMany({
        where: { isActive: true },
        orderBy: { updatedAt: 'desc' },
        take: 20,
        select: {
          id: true,
          cycleCode: true,
          cycleName: true,
          updatedAt: true,
          academicSession: { select: { name: true } },
          authority: {
            select: { name: true, shortName: true, websiteUrl: true },
          },
          state: { select: { name: true } },
        },
      }),
    ]);

    return {
      examSchedules,
      admissionCycles,
    };
  }
}
