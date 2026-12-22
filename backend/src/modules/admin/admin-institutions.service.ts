import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException, createPaginatedResult, ErrorCode } from '../../common';
import {
  AuditOutcome,
  type Prisma,
  VerificationStatus,
} from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  executeAdminBulkDelete,
  executeAdminDelete,
} from './admin-delete.helper';
import {
  type AdminListBoardsQueryDto,
  type AdminListInstitutionsQueryDto,
  type AdminListUniversitiesQueryDto,
  type CreateBoardDto,
  type CreateInstitutionAccreditationDto,
  type CreateInstitutionAffiliationDto,
  type CreateInstitutionDto,
  type CreateInstitutionFacilityDto,
  type CreateInstitutionFeeDto,
  type CreateInstitutionPlacementDto,
  type CreateInstitutionProgrammeOfferingDto,
  type CreateInstitutionRankingDto,
  type CreateInstitutionRecognitionDto,
  type CreateInstitutionWebsiteDto,
  type CreateUniversityDto,
  type LinkUniversityAffiliationDto,
  type LinkUniversityConstituentDto,
  type ManualVerifyInstitutionDto,
  type UpdateBoardDto,
  type UpdateInstitutionDto,
  type UpdateInstitutionProgrammeOfferingDto,
  type UpdateUniversityDto,
} from './dto/admin-institutions.dto';

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

@Injectable()
export class AdminInstitutionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async createOrGetDistrict(stateId: string, rawName: string) {
    const name = rawName.trim().slice(0, 120);
    const existing = await this.prisma.district.findFirst({
      where: {
        stateId,
        name: { equals: name, mode: 'insensitive' },
      },
      select: { id: true, stateId: true, name: true },
    });
    if (existing) return existing;

    return this.prisma.district.create({
      data: { stateId, name, isActive: true },
      select: { id: true, stateId: true, name: true },
    });
  }

  async createOrGetInstitutionType(rawName: string) {
    const name = rawName.trim().slice(0, 120);
    const existing = await this.prisma.institutionType.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
      select: { id: true, code: true, name: true },
    });
    if (existing) return existing;

    const baseCode = name
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40);
    const code = `${baseCode || 'CUSTOM'}_${Date.now().toString(36).toUpperCase()}`;

    return this.prisma.institutionType.create({
      data: { code, name, isActive: true },
      select: { id: true, code: true, name: true },
    });
  }

  async getLookups() {
    const [
      institutionTypes,
      ownerships,
      countries,
      states,
      districts,
      authorities,
      universities,
      academicSessions,
      studyModes,
      learningModes,
      durations,
      programmes,
      institutions,
    ] = await Promise.all([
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
      this.prisma.country.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, iso2: true, name: true },
      }),
      this.prisma.stateUnionTerritory.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true, countryId: true },
      }),
      this.prisma.district.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, name: true, stateId: true },
      }),
      this.prisma.regulatoryAuthority.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true, shortName: true },
      }),
      this.prisma.university.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, name: true, shortName: true, stateId: true },
      }),
      this.prisma.academicSession.findMany({
        where: {
          isActive: true,
          NOT: [
            { code: { startsWith: 'QA', mode: 'insensitive' } },
            { name: { contains: 'QA ', mode: 'insensitive' } },
            { name: { contains: 'QA Phase', mode: 'insensitive' } },
            { name: { contains: 'Test', mode: 'insensitive' } },
          ],
        },
        orderBy: { startYear: 'desc' },
        select: { id: true, code: true, name: true, isCurrent: true },
      }),
      this.prisma.studyMode.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true },
      }),
      this.prisma.learningMode.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true },
      }),
      this.prisma.programmeDuration.findMany({
        orderBy: { years: 'asc' },
        select: { id: true, displayLabel: true, years: true, months: true },
      }),
      this.prisma.programme.findMany({
        where: {
          isActive: true,
          NOT: [
            { code: { startsWith: 'QA', mode: 'insensitive' } },
            { name: { startsWith: 'QA ', mode: 'insensitive' } },
            { name: { contains: 'QA Phase', mode: 'insensitive' } },
            { name: { contains: 'Test Programme', mode: 'insensitive' } },
          ],
        },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          code: true,
          educationLevel: { select: { id: true, name: true } },
          stream: { select: { id: true, name: true } },
          discipline: { select: { id: true, name: true } },
          qualification: { select: { id: true, name: true, shortName: true } },
        },
        take: 500,
      }),
      this.prisma.educationalInstitution.findMany({
        where: { isActive: true },
        orderBy: { canonicalName: 'asc' },
        select: {
          id: true,
          canonicalName: true,
          shortName: true,
          parentUniversityId: true,
          publicationStatus: true,
          state: { select: { name: true } },
        },
        take: 500,
      }),
    ]);

    return {
      institutionTypes,
      ownerships,
      countries,
      states,
      districts,
      authorities,
      universities,
      academicSessions,
      studyModes,
      learningModes,
      durations,
      programmes,
      institutions,
    };
  }

  async listInstitutions(query: AdminListInstitutionsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.EducationalInstitutionWhereInput = {
      ...(query.stateId ? { stateId: query.stateId } : {}),
      ...(query.institutionTypeId
        ? { institutionTypeId: query.institutionTypeId }
        : {}),
      ...(query.ownershipId ? { ownershipId: query.ownershipId } : {}),
      ...(query.verificationStatus
        ? { verificationStatus: query.verificationStatus }
        : {}),
      ...(query.publicationStatus
        ? { publicationStatus: query.publicationStatus }
        : {}),
      ...(query.search
        ? {
            OR: [
              {
                canonicalName: { contains: query.search, mode: 'insensitive' },
              },
              { shortName: { contains: query.search, mode: 'insensitive' } },
              { slug: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [totalItems, items] = await Promise.all([
      this.prisma.educationalInstitution.count({ where }),
      this.prisma.educationalInstitution.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          institutionType: { select: { id: true, code: true, name: true } },
          ownership: { select: { id: true, code: true, name: true } },
          state: { select: { id: true, code: true, name: true } },
          parentUniversity: {
            select: { id: true, name: true, shortName: true },
          },
        },
      }),
    ]);

    return createPaginatedResult(items, totalItems, page, limit);
  }

  async createInstitution(
    dto: CreateInstitutionDto,
    actorId: string,
    correlationId?: string,
  ) {
    const slug = dto.slug
      ? toSlug(dto.slug)
      : `${toSlug(dto.canonicalName)}-${Date.now().toString(36)}`;
    const created = await this.prisma.educationalInstitution.create({
      data: {
        canonicalName: dto.canonicalName.trim(),
        shortName: dto.shortName?.trim() || null,
        slug,
        institutionTypeId: dto.institutionTypeId,
        ownershipId: dto.ownershipId,
        countryId: dto.countryId,
        stateId: dto.stateId ?? null,
        parentUniversityId: dto.parentUniversityId ?? null,
        establishedYear: dto.establishedYear ?? null,
        universityStatus: dto.universityStatus ?? 'NON_UNIVERSITY',
        isInstituteOfNationalImportance:
          dto.isInstituteOfNationalImportance ?? false,
        description: dto.description?.trim() || null,
      },
      include: {
        institutionType: { select: { id: true, code: true, name: true } },
        ownership: { select: { id: true, code: true, name: true } },
        state: { select: { id: true, code: true, name: true } },
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.institution.created',
      targetEntity: 'EducationalInstitution',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { canonicalName: created.canonicalName, slug: created.slug },
    });

    return created;
  }

  async updateInstitution(
    id: string,
    dto: UpdateInstitutionDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.educationalInstitution.findUnique({
      where: { id },
      include: {
        addresses: true,
        contacts: true,
        websites: true,
        identifiers: { where: { isActive: true } },
      },
    });
    if (!existing) {
      throw new AppException('Institution not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    if (dto.publicationStatus === 'PUBLISHED') {
      const missingFields: string[] = [];
      if (!(dto.canonicalName ?? existing.canonicalName)?.trim()) {
        missingFields.push('canonicalName');
      }
      if (!(dto.stateId ?? existing.stateId)) {
        missingFields.push('stateId');
      }
      if (!(dto.establishedYear ?? existing.establishedYear)) {
        missingFields.push('establishedYear');
      }
      if (
        !(dto.websiteUrl?.trim() || existing.websites.length > 0) &&
        !(dto.officialEmail?.trim() || existing.contacts.some((c) => c.email))
      ) {
        missingFields.push('officialWebsiteOrEmail');
      }
      if (missingFields.length > 0) {
        throw new AppException(
          `Cannot publish institution: missing required fields (${missingFields.join(', ')})`,
          {
            statusCode: HttpStatus.BAD_REQUEST,
            code: ErrorCode.VALIDATION_ERROR,
            errors: [
              {
                field: missingFields[0],
                messages: [
                  `Required before publishing: ${missingFields.join(', ')}`,
                ],
              },
            ],
          },
        );
      }
    }

    const updated = await this.prisma.educationalInstitution.update({
      where: { id },
      data: {
        ...(dto.canonicalName !== undefined
          ? { canonicalName: dto.canonicalName.trim() }
          : {}),
        ...(dto.shortName !== undefined
          ? { shortName: dto.shortName.trim() || null }
          : {}),
        ...(dto.institutionTypeId !== undefined
          ? { institutionTypeId: dto.institutionTypeId }
          : {}),
        ...(dto.ownershipId !== undefined
          ? { ownershipId: dto.ownershipId }
          : {}),
        ...(dto.countryId !== undefined ? { countryId: dto.countryId } : {}),
        ...(dto.stateId !== undefined ? { stateId: dto.stateId || null } : {}),
        ...(dto.districtId !== undefined
          ? { districtId: dto.districtId || null }
          : {}),
        ...(dto.parentUniversityId !== undefined
          ? { parentUniversityId: dto.parentUniversityId || null }
          : {}),
        ...(dto.universityStatus !== undefined
          ? { universityStatus: dto.universityStatus }
          : {}),
        ...(dto.autonomyStatus !== undefined
          ? { autonomyStatus: dto.autonomyStatus }
          : {}),
        ...(dto.isInstituteOfNationalImportance !== undefined
          ? {
              isInstituteOfNationalImportance:
                dto.isInstituteOfNationalImportance,
            }
          : {}),
        ...(dto.establishedYear !== undefined
          ? { establishedYear: dto.establishedYear }
          : {}),
        ...(dto.verificationStatus !== undefined
          ? {
              verificationStatus: dto.verificationStatus,
              lastVerifiedAt:
                dto.verificationStatus === VerificationStatus.VERIFIED
                  ? new Date()
                  : existing.lastVerifiedAt,
            }
          : {}),
        ...(dto.completenessStatus !== undefined
          ? { completenessStatus: dto.completenessStatus }
          : {}),
        ...(dto.publicationStatus !== undefined
          ? { publicationStatus: dto.publicationStatus }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description.trim() || null }
          : {}),
        recordVersion: { increment: 1 },
      },
      include: {
        institutionType: { select: { id: true, code: true, name: true } },
        ownership: { select: { id: true, code: true, name: true } },
        state: { select: { id: true, code: true, name: true } },
      },
    });

    if (dto.aisheCode !== undefined) {
      const trimmedAishe = dto.aisheCode.trim();
      const existingAishe = existing.identifiers.find(
        (i) => i.identifierType === 'AISHE',
      );
      if (trimmedAishe) {
        if (existingAishe) {
          await this.prisma.institutionIdentifier.update({
            where: { id: existingAishe.id },
            data: { identifierValue: trimmedAishe },
          });
        } else {
          await this.prisma.institutionIdentifier.create({
            data: {
              institutionId: id,
              identifierType: 'AISHE',
              identifierValue: trimmedAishe,
              issuingAuthority: 'MoE / AISHE',
              isPrimary: true,
            },
          });
        }
      }
    }

    if (
      dto.addressLine1 !== undefined ||
      dto.addressLine2 !== undefined ||
      dto.landmark !== undefined ||
      dto.pincode !== undefined
    ) {
      const primaryAddr =
        existing.addresses.find((a) => a.isPrimary) ?? existing.addresses[0];
      const line1 = dto.addressLine1?.trim();
      if (primaryAddr) {
        await this.prisma.institutionAddress.update({
          where: { id: primaryAddr.id },
          data: {
            ...(line1 ? { addressLine1: line1 } : {}),
            ...(dto.addressLine2 !== undefined
              ? { addressLine2: dto.addressLine2.trim() || null }
              : {}),
            ...(dto.landmark !== undefined
              ? { landmark: dto.landmark.trim() || null }
              : {}),
            ...(dto.pincode !== undefined
              ? { pincode: dto.pincode.trim() || null }
              : {}),
            stateId: updated.stateId,
            districtId: updated.districtId,
            countryId: updated.countryId,
          },
        });
      } else if (line1) {
        await this.prisma.institutionAddress.create({
          data: {
            institutionId: id,
            addressType: 'CAMPUS',
            addressLine1: line1,
            addressLine2: dto.addressLine2?.trim() || null,
            landmark: dto.landmark?.trim() || null,
            pincode: dto.pincode?.trim() || null,
            countryId: updated.countryId,
            stateId: updated.stateId,
            districtId: updated.districtId,
            isPrimary: true,
          },
        });
      }
    }

    if (
      dto.officialEmail !== undefined ||
      dto.officialPhone !== undefined ||
      dto.contactPerson !== undefined
    ) {
      const primaryContact =
        existing.contacts.find((c) => c.isPrimary) ?? existing.contacts[0];
      if (primaryContact) {
        await this.prisma.institutionContact.update({
          where: { id: primaryContact.id },
          data: {
            ...(dto.officialEmail !== undefined
              ? { email: dto.officialEmail.trim() || null }
              : {}),
            ...(dto.officialPhone !== undefined
              ? { phone: dto.officialPhone.trim() || null }
              : {}),
            ...(dto.contactPerson !== undefined
              ? { contactPerson: dto.contactPerson.trim() || null }
              : {}),
          },
        });
      } else if (
        dto.officialEmail?.trim() ||
        dto.officialPhone?.trim() ||
        dto.contactPerson?.trim()
      ) {
        await this.prisma.institutionContact.create({
          data: {
            institutionId: id,
            contactType: 'GENERAL',
            email: dto.officialEmail?.trim() || null,
            phone: dto.officialPhone?.trim() || null,
            contactPerson: dto.contactPerson?.trim() || null,
            isPrimary: true,
            isPublic: true,
          },
        });
      }
    }

    if (dto.websiteUrl !== undefined) {
      const trimmedUrl = dto.websiteUrl.trim();
      const primaryWebsite =
        existing.websites.find((w) => w.isPrimary) ?? existing.websites[0];
      if (trimmedUrl) {
        if (primaryWebsite) {
          await this.prisma.institutionWebsite.update({
            where: { id: primaryWebsite.id },
            data: { url: trimmedUrl },
          });
        } else {
          await this.prisma.institutionWebsite.create({
            data: {
              institutionId: id,
              websiteType: 'OFFICIAL',
              url: trimmedUrl,
              isPrimary: true,
            },
          });
        }
      }
    }

    if (dto.verificationStatus === VerificationStatus.VERIFIED) {
      await this.prisma.institutionVerificationHistory.create({
        data: {
          institutionId: id,
          verificationType: 'MANUAL_ADMIN',
          status: 'VERIFIED',
          verifiedBy: actorId,
          verifiedAt: new Date(),
          notes:
            dto.verificationNotes?.trim() ||
            'Manually verified by administrator',
        },
      });
    }

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.institution.updated',
      targetEntity: 'EducationalInstitution',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: {
        verificationStatus: updated.verificationStatus,
        publicationStatus: updated.publicationStatus,
        recordVersion: updated.recordVersion,
      },
    });

    return updated;
  }

  async listUniversities(query: AdminListUniversitiesQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.UniversityWhereInput = {
      ...(query.stateId ? { stateId: query.stateId } : {}),
      ...(query.verificationStatus
        ? { verificationStatus: query.verificationStatus }
        : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { shortName: { contains: query.search, mode: 'insensitive' } },
              { aisheCode: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [totalItems, items] = await Promise.all([
      this.prisma.university.count({ where }),
      this.prisma.university.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          state: { select: { id: true, code: true, name: true } },
        },
      }),
    ]);

    return createPaginatedResult(items, totalItems, page, limit);
  }

  async createUniversity(
    dto: CreateUniversityDto,
    actorId: string,
    correlationId?: string,
  ) {
    const slug = dto.slug
      ? toSlug(dto.slug)
      : `${toSlug(dto.name)}-${Date.now().toString(36)}`;
    if (dto.districtId) {
      const district = await this.prisma.district.findUnique({
        where: { id: dto.districtId },
        select: { id: true, stateId: true },
      });
      if (!district) {
        throw new AppException('Selected district was not found.', {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        });
      }
      if (dto.stateId && district.stateId !== dto.stateId) {
        throw new AppException(
          'Selected district does not belong to the selected state.',
          {
            statusCode: HttpStatus.BAD_REQUEST,
            code: ErrorCode.VALIDATION_ERROR,
          },
        );
      }
    }

    const created = await this.prisma.university.create({
      data: {
        name: dto.name.trim(),
        shortName: dto.shortName?.trim() || null,
        slug,
        universityCategory: dto.universityCategory.trim(),
        aisheCode: dto.aisheCode?.trim() || null,
        ugcId: dto.ugcId?.trim() || null,
        countryId: dto.countryId,
        stateId: dto.stateId ?? null,
        districtId: dto.districtId ?? null,
        establishedYear: dto.establishedYear ?? null,
        websiteUrl: dto.websiteUrl?.trim() || null,
      },
      include: { state: { select: { id: true, code: true, name: true } } },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.university.created',
      targetEntity: 'University',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { name: created.name, slug: created.slug },
    });

    return created;
  }

  async getUniversityDetail(id: string) {
    const university = await this.prisma.university.findUnique({
      where: { id },
      include: {
        country: { select: { id: true, name: true } },
        state: { select: { id: true, code: true, name: true } },
        district: { select: { id: true, name: true } },
        affiliations: {
          include: {
            institution: {
              select: { id: true, canonicalName: true, slug: true },
            },
          },
        },
        ownedInstitutions: {
          select: { id: true, canonicalName: true, slug: true },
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

  async updateUniversity(
    id: string,
    dto: UpdateUniversityDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.university.findUnique({ where: { id } });
    if (!existing) {
      throw new AppException('University not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const nextVerStatus = dto.verificationStatus ?? existing.verificationStatus;
    if (
      dto.publicationStatus === 'PUBLISHED' &&
      nextVerStatus !== VerificationStatus.VERIFIED
    ) {
      throw new AppException(
        'Verify this university before publishing it to the student directory.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    const updated = await this.prisma.university.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.shortName !== undefined
          ? { shortName: dto.shortName.trim() || null }
          : {}),
        ...(dto.universityCategory !== undefined
          ? { universityCategory: dto.universityCategory.trim() }
          : {}),
        ...(dto.countryId !== undefined ? { countryId: dto.countryId } : {}),
        ...(dto.stateId !== undefined ? { stateId: dto.stateId || null } : {}),
        ...(dto.districtId !== undefined
          ? { districtId: dto.districtId || null }
          : {}),
        ...(dto.aisheCode !== undefined
          ? { aisheCode: dto.aisheCode.trim() || null }
          : {}),
        ...(dto.ugcId !== undefined ? { ugcId: dto.ugcId.trim() || null } : {}),
        ...(dto.establishedYear !== undefined
          ? { establishedYear: dto.establishedYear }
          : {}),
        ...(dto.websiteUrl !== undefined
          ? { websiteUrl: dto.websiteUrl.trim() || null }
          : {}),
        ...(dto.verificationStatus !== undefined
          ? {
              verificationStatus: dto.verificationStatus,
              lastVerifiedAt:
                dto.verificationStatus === VerificationStatus.VERIFIED
                  ? new Date()
                  : existing.lastVerifiedAt,
            }
          : {}),
        ...(dto.publicationStatus !== undefined
          ? { publicationStatus: dto.publicationStatus }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
      include: { state: { select: { id: true, code: true, name: true } } },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.university.updated',
      targetEntity: 'University',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: {
        verificationStatus: updated.verificationStatus,
        publicationStatus: updated.publicationStatus,
      },
    });

    return updated;
  }

  async listBoards(query: AdminListBoardsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.EducationBoardWhereInput = {
      ...(query.boardScope ? { boardScope: query.boardScope } : {}),
      ...(query.stateId ? { stateId: query.stateId } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { code: { contains: query.search, mode: 'insensitive' } },
              { shortName: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [totalItems, items] = await Promise.all([
      this.prisma.educationBoard.count({ where }),
      this.prisma.educationBoard.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: {
          state: { select: { id: true, code: true, name: true } },
        },
      }),
    ]);

    return createPaginatedResult(items, totalItems, page, limit);
  }

  async createBoard(
    dto: CreateBoardDto,
    actorId: string,
    correlationId?: string,
  ) {
    const created = await this.prisma.educationBoard.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        name: dto.name.trim(),
        shortName: dto.shortName?.trim() || null,
        boardScope: dto.boardScope.trim().toUpperCase(),
        countryId: dto.countryId,
        stateId: dto.stateId ?? null,
        websiteUrl: dto.websiteUrl?.trim() || null,
      },
      include: { state: { select: { id: true, code: true, name: true } } },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.board.created',
      targetEntity: 'EducationBoard',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: created.code, name: created.name },
    });

    return created;
  }

  async updateBoard(
    id: string,
    dto: UpdateBoardDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.educationBoard.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppException('Education board not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.educationBoard.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.shortName !== undefined
          ? { shortName: dto.shortName.trim() || null }
          : {}),
        ...(dto.boardScope !== undefined
          ? { boardScope: dto.boardScope.trim().toUpperCase() }
          : {}),
        ...(dto.websiteUrl !== undefined
          ? { websiteUrl: dto.websiteUrl.trim() || null }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
      include: { state: { select: { id: true, code: true, name: true } } },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.board.updated',
      targetEntity: 'EducationBoard',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: updated.code, isActive: updated.isActive },
    });

    return updated;
  }

  private async ensurePrimaryCampus(institutionId: string) {
    const existing = await this.prisma.institutionCampus.findFirst({
      where: { institutionId },
      orderBy: [{ isMainCampus: 'desc' }, { createdAt: 'asc' }],
    });
    if (existing) return existing;

    const inst = await this.prisma.educationalInstitution.findUnique({
      where: { id: institutionId },
      select: { canonicalName: true, countryId: true },
    });
    if (!inst) {
      throw new AppException('Institution not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return this.prisma.institutionCampus.create({
      data: {
        institutionId,
        countryId: inst.countryId,
        campusCode: 'MAIN',
        campusName: `${inst.canonicalName} Main Campus`,
        isMainCampus: true,
        isActive: true,
      },
    });
  }

  async addProgrammeOffering(
    institutionId: string,
    dto: CreateInstitutionProgrammeOfferingDto,
    actorId: string,
    correlationId?: string,
  ) {
    const campus = await this.ensurePrimaryCampus(institutionId);
    const duplicate = await this.prisma.programmeOffering.findFirst({
      where: {
        institutionId,
        campusId: campus.id,
        programmeId: dto.programmeId,
        academicSessionId: dto.academicSessionId,
        studyModeId: dto.studyModeId,
        learningModeId: dto.learningModeId,
      },
    });
    if (duplicate) {
      throw new AppException(
        'This programme offering is already mapped for the selected session and study mode.',
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        },
      );
    }

    const created = await this.prisma.programmeOffering.create({
      data: {
        institutionId,
        campusId: campus.id,
        programmeId: dto.programmeId,
        academicSessionId: dto.academicSessionId,
        studyModeId: dto.studyModeId,
        learningModeId: dto.learningModeId,
        durationId: dto.durationId ?? null,
        totalIntake: dto.totalIntake ?? null,
        offeringCode: dto.offeringCode?.trim() || null,
        isActive: dto.isActive ?? true,
        publicationStatus: 'PUBLISHED',
      },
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
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.institution.programme.added',
      targetEntity: 'ProgrammeOffering',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { institutionId, programmeId: dto.programmeId },
    });
    return created;
  }

  async updateProgrammeOffering(
    institutionId: string,
    offeringId: string,
    dto: UpdateInstitutionProgrammeOfferingDto,
  ) {
    const existing = await this.prisma.programmeOffering.findFirst({
      where: { id: offeringId, institutionId },
    });
    if (!existing) {
      throw new AppException('Programme offering not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    return this.prisma.programmeOffering.update({
      where: { id: offeringId },
      data: {
        ...(dto.academicSessionId !== undefined
          ? { academicSessionId: dto.academicSessionId }
          : {}),
        ...(dto.studyModeId !== undefined
          ? { studyModeId: dto.studyModeId }
          : {}),
        ...(dto.learningModeId !== undefined
          ? { learningModeId: dto.learningModeId }
          : {}),
        ...(dto.durationId !== undefined
          ? { durationId: dto.durationId || null }
          : {}),
        ...(dto.totalIntake !== undefined
          ? { totalIntake: dto.totalIntake }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.publicationStatus !== undefined
          ? { publicationStatus: dto.publicationStatus }
          : {}),
      },
    });
  }

  async deleteProgrammeOffering(institutionId: string, offeringId: string) {
    const existing = await this.prisma.programmeOffering.findFirst({
      where: { id: offeringId, institutionId },
      include: {
        _count: {
          select: {
            feeStructures: true,
            seatMatrices: true,
            historicalCutoffs: true,
          },
        },
      },
    });
    if (!existing) {
      throw new AppException('Programme offering not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    if (
      existing._count.feeStructures > 0 ||
      existing._count.seatMatrices > 0 ||
      existing._count.historicalCutoffs > 0
    ) {
      throw new AppException(
        'Cannot remove programme offering with linked fee structures, seat matrices, or cutoffs. Deactivate it instead.',
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        },
      );
    }
    await this.prisma.programmeOffering.delete({ where: { id: offeringId } });
    return { deleted: true };
  }

  async addAffiliation(
    institutionId: string,
    dto: CreateInstitutionAffiliationDto,
  ) {
    return this.prisma.institutionAffiliation.create({
      data: {
        institutionId,
        universityId: dto.universityId,
        affiliationType: dto.affiliationType.trim(),
        referenceNumber: dto.referenceNumber?.trim() || null,
        effectiveFrom: dto.effectiveFrom ? new Date(dto.effectiveFrom) : null,
        effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
        isCurrent: dto.isCurrent ?? true,
        notes: dto.notes?.trim() || null,
      },
      include: { university: true },
    });
  }

  async deleteAffiliation(institutionId: string, affiliationId: string) {
    const existing = await this.prisma.institutionAffiliation.findFirst({
      where: { id: affiliationId, institutionId },
    });
    if (!existing) {
      throw new AppException('Affiliation not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    await this.prisma.institutionAffiliation.delete({
      where: { id: affiliationId },
    });
    return { deleted: true };
  }

  async addAccreditation(
    institutionId: string,
    dto: CreateInstitutionAccreditationDto,
  ) {
    return this.prisma.institutionAccreditation.create({
      data: {
        institutionId,
        accreditingBody: dto.accreditingBody.trim(),
        gradeOrStatus: dto.gradeOrStatus.trim(),
        score: dto.score ?? null,
        cycleNumber: dto.cycleNumber ?? null,
        validFrom: dto.validFrom ? new Date(dto.validFrom) : null,
        validTo: dto.validTo ? new Date(dto.validTo) : null,
        isCurrent: dto.isCurrent ?? true,
      },
    });
  }

  async deleteAccreditation(institutionId: string, accreditationId: string) {
    const existing = await this.prisma.institutionAccreditation.findFirst({
      where: { id: accreditationId, institutionId },
    });
    if (!existing) {
      throw new AppException('Accreditation not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    await this.prisma.institutionAccreditation.delete({
      where: { id: accreditationId },
    });
    return { deleted: true };
  }

  async addRecognition(
    institutionId: string,
    dto: CreateInstitutionRecognitionDto,
  ) {
    return this.prisma.institutionRecognition.create({
      data: {
        institutionId,
        authorityId: dto.authorityId,
        recognitionType: dto.recognitionType.trim(),
        referenceNumber: dto.referenceNumber?.trim() || null,
        validFrom: dto.validFrom ? new Date(dto.validFrom) : null,
        validTo: dto.validTo ? new Date(dto.validTo) : null,
        isCurrent: dto.isCurrent ?? true,
        notes: dto.notes?.trim() || null,
      },
      include: { authority: true },
    });
  }

  async deleteRecognition(institutionId: string, recognitionId: string) {
    const existing = await this.prisma.institutionRecognition.findFirst({
      where: { id: recognitionId, institutionId },
    });
    if (!existing) {
      throw new AppException('Recognition not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    await this.prisma.institutionRecognition.delete({
      where: { id: recognitionId },
    });
    return { deleted: true };
  }

  async addFeeStructure(institutionId: string, dto: CreateInstitutionFeeDto) {
    const offering = await this.prisma.programmeOffering.findFirst({
      where: { id: dto.offeringId, institutionId },
    });
    if (!offering) {
      throw new AppException('Programme offering not found for institution', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    return this.prisma.feeStructure.create({
      data: {
        offeringId: dto.offeringId,
        academicSessionId: dto.academicSessionId,
        totalAnnualAmount: dto.totalAnnualAmount,
        totalProgrammeAmount: dto.totalProgrammeAmount ?? null,
        currencyCode: dto.currencyCode ?? 'INR',
        notes: dto.notes?.trim() || null,
      },
    });
  }

  async deleteFeeStructure(institutionId: string, feeId: string) {
    const existing = await this.prisma.feeStructure.findFirst({
      where: { id: feeId, offering: { institutionId } },
    });
    if (!existing) {
      throw new AppException('Fee structure not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    await this.prisma.feeStructure.delete({ where: { id: feeId } });
    return { deleted: true };
  }

  async addWebsite(institutionId: string, dto: CreateInstitutionWebsiteDto) {
    const dup = await this.prisma.institutionWebsite.findFirst({
      where: { institutionId, url: dto.url.trim() },
    });
    if (dup) {
      throw new AppException('This official source URL already exists', {
        statusCode: HttpStatus.CONFLICT,
        code: ErrorCode.CONFLICT,
      });
    }
    return this.prisma.institutionWebsite.create({
      data: {
        institutionId,
        websiteType: dto.websiteType.trim(),
        url: dto.url.trim(),
        isPrimary: dto.isPrimary ?? false,
        isVerified: dto.isVerified ?? false,
      },
    });
  }

  async deleteWebsite(institutionId: string, websiteId: string) {
    const existing = await this.prisma.institutionWebsite.findFirst({
      where: { id: websiteId, institutionId },
    });
    if (!existing) {
      throw new AppException('Website source not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    await this.prisma.institutionWebsite.delete({ where: { id: websiteId } });
    return { deleted: true };
  }

  async manualVerifyInstitution(
    institutionId: string,
    dto: ManualVerifyInstitutionDto,
    actorId: string,
    correlationId?: string,
  ) {
    const nextStatus = dto.status ?? VerificationStatus.VERIFIED;
    const now = new Date();

    const updated = await this.prisma.educationalInstitution.update({
      where: { id: institutionId },
      data: {
        verificationStatus: nextStatus,
        lastVerifiedAt:
          nextStatus === VerificationStatus.VERIFIED ? now : undefined,
      },
    });

    await this.prisma.institutionVerificationHistory.create({
      data: {
        institutionId,
        verificationType: 'MANUAL_ADMIN',
        sourceAuthority: dto.sourceAuthority?.trim() || 'Administrator Review',
        sourceUrl: dto.sourceUrl?.trim() || null,
        status: nextStatus,
        verifiedBy: actorId,
        verifiedAt: now,
        notes: dto.notes?.trim() || 'Manually verified by administrator',
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.institution.verified',
      targetEntity: 'EducationalInstitution',
      targetRecordId: institutionId,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { verificationStatus: nextStatus },
    });

    return updated;
  }

  async addRanking(institutionId: string, dto: CreateInstitutionRankingDto) {
    return this.prisma.institutionRanking.create({
      data: {
        institutionId,
        rankingAgency: dto.rankingAgency.trim(),
        rankingCategory: dto.rankingCategory.trim(),
        rankPosition: dto.rankPosition ?? null,
        rankBand: dto.rankBand?.trim() || null,
        academicYear: dto.academicYear,
        sourceUrl: dto.sourceUrl?.trim() || null,
      },
    });
  }

  async deleteRanking(institutionId: string, rankingId: string) {
    const existing = await this.prisma.institutionRanking.findFirst({
      where: { id: rankingId, institutionId },
    });
    if (!existing) {
      throw new AppException('Ranking not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    await this.prisma.institutionRanking.delete({ where: { id: rankingId } });
    return { deleted: true };
  }

  async addFacility(institutionId: string, dto: CreateInstitutionFacilityDto) {
    return this.prisma.institutionFacility.create({
      data: {
        institutionId,
        facilityCode: dto.facilityCode.trim().toUpperCase(),
        facilityName: dto.facilityName.trim(),
        details: dto.details?.trim() || null,
        isAvailable: dto.isAvailable ?? true,
      },
    });
  }

  async deleteFacility(institutionId: string, facilityId: string) {
    const existing = await this.prisma.institutionFacility.findFirst({
      where: { id: facilityId, institutionId },
    });
    if (!existing) {
      throw new AppException('Facility not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    await this.prisma.institutionFacility.delete({ where: { id: facilityId } });
    return { deleted: true };
  }

  async addPlacement(
    institutionId: string,
    dto: CreateInstitutionPlacementDto,
  ) {
    return this.prisma.placementStatistics.create({
      data: {
        institutionId,
        academicSessionId: dto.academicSessionId,
        eligibleStudents: dto.eligibleStudents ?? null,
        placedStudents: dto.placedStudents ?? null,
        medianCtc: dto.medianCtc ?? null,
        highestCtc: dto.highestCtc ?? null,
        sourceUrl: dto.sourceUrl?.trim() || null,
      },
      include: { academicSession: true },
    });
  }

  async deletePlacement(institutionId: string, placementId: string) {
    const existing = await this.prisma.placementStatistics.findFirst({
      where: { id: placementId, institutionId },
    });
    if (!existing) {
      throw new AppException('Placement record not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    await this.prisma.placementStatistics.delete({
      where: { id: placementId },
    });
    return { deleted: true };
  }

  async linkUniversityConstituent(
    universityId: string,
    dto: LinkUniversityConstituentDto,
  ) {
    const inst = await this.prisma.educationalInstitution.findUnique({
      where: { id: dto.institutionId },
    });
    if (!inst) {
      throw new AppException('Institution not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    if (inst.parentUniversityId === universityId) {
      throw new AppException(
        'This institution is already linked as a constituent institution.',
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        },
      );
    }
    return this.prisma.educationalInstitution.update({
      where: { id: dto.institutionId },
      data: { parentUniversityId: universityId },
      select: { id: true, canonicalName: true, parentUniversityId: true },
    });
  }

  async unlinkUniversityConstituent(
    universityId: string,
    institutionId: string,
  ) {
    const inst = await this.prisma.educationalInstitution.findFirst({
      where: { id: institutionId, parentUniversityId: universityId },
    });
    if (!inst) {
      throw new AppException(
        'Constituent institution link not found for this university',
        {
          statusCode: HttpStatus.NOT_FOUND,
          code: ErrorCode.NOT_FOUND,
        },
      );
    }
    await this.prisma.educationalInstitution.update({
      where: { id: institutionId },
      data: { parentUniversityId: null },
    });
    return { unlinked: true };
  }

  async linkUniversityAffiliation(
    universityId: string,
    dto: LinkUniversityAffiliationDto,
  ) {
    const duplicate = await this.prisma.institutionAffiliation.findFirst({
      where: {
        universityId,
        institutionId: dto.institutionId,
        isCurrent: true,
      },
    });
    if (duplicate) {
      throw new AppException(
        'This institution is already affiliated with this university.',
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        },
      );
    }
    return this.prisma.institutionAffiliation.create({
      data: {
        universityId,
        institutionId: dto.institutionId,
        affiliationType: dto.affiliationType.trim(),
        referenceNumber: dto.referenceNumber?.trim() || null,
        isCurrent: true,
      },
      include: {
        institution: {
          select: { id: true, canonicalName: true, slug: true },
        },
      },
    });
  }

  async unlinkUniversityAffiliation(
    universityId: string,
    affiliationId: string,
  ) {
    const existing = await this.prisma.institutionAffiliation.findFirst({
      where: { id: affiliationId, universityId },
    });
    if (!existing) {
      throw new AppException('University affiliation not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    await this.prisma.institutionAffiliation.delete({
      where: { id: affiliationId },
    });
    return { deleted: true };
  }

  deleteInstitution(id: string, actorId: string, correlationId?: string) {
    return executeAdminDelete(
      () => this.prisma.educationalInstitution.delete({ where: { id } }),
      'Institution',
      id,
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.institution.deleted',
        targetEntity: 'EducationalInstitution',
        correlationId,
      },
    );
  }

  bulkDeleteInstitutions(
    ids: string[],
    actorId: string,
    correlationId?: string,
  ) {
    return executeAdminBulkDelete(
      ids,
      () =>
        this.prisma.educationalInstitution.deleteMany({
          where: { id: { in: ids } },
        }),
      'Institutions',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.institution.bulk_deleted',
        targetEntity: 'EducationalInstitution',
        correlationId,
      },
    );
  }

  deleteUniversity(id: string, actorId: string, correlationId?: string) {
    return executeAdminDelete(
      () => this.prisma.university.delete({ where: { id } }),
      'University',
      id,
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.university.deleted',
        targetEntity: 'University',
        correlationId,
      },
    );
  }

  bulkDeleteUniversities(
    ids: string[],
    actorId: string,
    correlationId?: string,
  ) {
    return executeAdminBulkDelete(
      ids,
      () => this.prisma.university.deleteMany({ where: { id: { in: ids } } }),
      'Universities',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.university.bulk_deleted',
        targetEntity: 'University',
        correlationId,
      },
    );
  }

  deleteBoard(id: string, actorId: string, correlationId?: string) {
    return executeAdminDelete(
      () => this.prisma.educationBoard.delete({ where: { id } }),
      'Education board',
      id,
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.board.deleted',
        targetEntity: 'EducationBoard',
        correlationId,
      },
    );
  }

  bulkDeleteBoards(ids: string[], actorId: string, correlationId?: string) {
    return executeAdminBulkDelete(
      ids,
      () =>
        this.prisma.educationBoard.deleteMany({ where: { id: { in: ids } } }),
      'Education boards',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.board.bulk_deleted',
        targetEntity: 'EducationBoard',
        correlationId,
      },
    );
  }
}
