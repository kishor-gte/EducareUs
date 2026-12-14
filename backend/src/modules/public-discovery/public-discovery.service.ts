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
  streamId?: string;
  studyModeId?: string;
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
    ]);

    return {
      states,
      institutionTypes,
      ownerships,
      streams,
      studyModes,
      educationLevels,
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
    const limit = Math.min(50, Math.max(1, Number(query.limit) || 12));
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
    if (query.streamId || query.studyModeId) {
      where.programmeOfferings = {
        some: {
          isActive: true,
          ...(query.studyModeId ? { studyModeId: query.studyModeId } : {}),
          ...(query.streamId
            ? { programme: { streamId: query.streamId } }
            : {}),
        },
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
          accreditations: {
            select: {
              id: true,
            },
            take: 3,
          },
          programmeOfferings: {
            where: { isActive: true },
            select: {
              id: true,
              programme: { select: { id: true, name: true } },
            },
            take: 4,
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
        accreditations: true,
        approvals: {
          include: { authority: { select: { code: true, name: true } } },
        },
        programmeOfferings: {
          where: { isActive: true },
          include: {
            programme: {
              select: {
                id: true,
                name: true,
                shortName: true,
              },
            },
            studyMode: { select: { id: true, name: true } },
          },
          take: 25,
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

  async listUniversities(search?: string, stateId?: string) {
    const where: Record<string, unknown> = {
      isActive: true,
      publicationStatus: 'PUBLISHED',
      verificationStatus: 'VERIFIED',
    };
    if (search?.trim()) {
      where.name = { contains: search.trim(), mode: 'insensitive' };
    }
    if (stateId) where.stateId = stateId;

    return this.prisma.university.findMany({
      where,
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        shortName: true,
        slug: true,
        establishedYear: true,
        websiteUrl: true,
        state: { select: { id: true, name: true } },
      },
    });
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
        boardType: true,
        websiteUrl: true,
        state: { select: { id: true, name: true } },
      },
    });
  }

  async listProgrammes(query: {
    search?: string;
    educationLevelId?: string;
    streamId?: string;
  }) {
    const where: Record<string, unknown> = { isActive: true };
    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { shortName: { contains: q, mode: 'insensitive' } },
        { code: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (query.educationLevelId) {
      where.educationLevelId = query.educationLevelId;
    }
    if (query.streamId) where.streamId = query.streamId;

    return this.prisma.programme.findMany({
      where,
      orderBy: { name: 'asc' },
      select: {
        id: true,
        code: true,
        name: true,
        shortName: true,
        educationLevel: { select: { id: true, name: true } },
        qualification: { select: { id: true, name: true } },
        stream: { select: { id: true, name: true } },
        discipline: { select: { id: true, name: true } },
      },
    });
  }

  async listExaminations(query: { search?: string; categoryId?: string }) {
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
      ];
    }
    if (query.categoryId) where.categoryId = query.categoryId;

    return this.prisma.examination.findMany({
      where,
      orderBy: { name: 'asc' },
      select: {
        id: true,
        code: true,
        name: true,
        shortName: true,
        category: { select: { id: true, name: true } },
        authority: { select: { id: true, name: true } },
      },
    });
  }
}
