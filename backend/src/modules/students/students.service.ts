import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { randomInt } from 'node:crypto';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { ErrorCode } from '../../common/enums/error-code.enum';
import { AppException } from '../../common/exceptions/app.exception';
import {
  ConsentType,
  GradingScaleType,
  Prisma,
  type ProfileCompletionLevel,
} from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { CommunicationQuotaService } from '../../infrastructure/realtime/communication-quota.service';
import {
  CounselorMessagingService,
  MESSAGE_RECORD_SELECT,
} from '../../infrastructure/realtime/counselor-messaging.service';
import { MessagesGateway } from '../../infrastructure/realtime/messages.gateway';
import { MailService } from '../../infrastructure/mail/mail.service';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { ConsentService } from '../consent/consent.service';
import type {
  CreateStudentEducationDto,
  CreateStudentExaminationDto,
  RequestEmailChangeDto,
  RequestMobileChangeDto,
  SaveProfileDraftDto,
  UpdateStudentEducationDto,
  UpdateStudentExaminationDto,
  UpdateStudentProfileDto,
  UpdateStudentSettingsDto,
  UpsertStudentPreferencesDto,
  VerifyEmailChangeDto,
  VerifyMobileChangeDto,
} from './dto/students.dto';

export interface ProfileCompletionReport {
  completionStatus: ProfileCompletionLevel;
  completionPercentage: number;
  completedSections: string[];
  pendingSections: string[];
  recommendedNextAction: string;
}

@Injectable()
export class StudentsService {
  private readonly logger = new Logger(StudentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly consentService: ConsentService,
    private readonly auditLogsService: AuditLogsService,
    private readonly redis: RedisService,
    private readonly messagesGateway: MessagesGateway,
    private readonly quotaService: CommunicationQuotaService,
    private readonly counselorMessaging: CounselorMessagingService,
    private readonly mailService: MailService,
  ) {}

  private draftKey(userId: string): string {
    return `student:profile-draft:${userId}`;
  }

  private async getStudentProfileByUserId(userId: string) {
    const profile = await this.prisma.studentProfile.findUnique({
      where: { userId },
      include: {
        user: {
          include: {
            userProfile: true,
            userPreference: true,
          },
        },
        country: { select: { id: true, iso2: true, name: true } },
        state: { select: { id: true, code: true, name: true } },
        district: { select: { id: true, name: true } },
        city: { select: { id: true, name: true } },
        domicileState: { select: { id: true, code: true, name: true } },
        currentEducationLevel: {
          select: { id: true, code: true, name: true },
        },
        highestQualification: {
          select: { id: true, code: true, name: true },
        },
        currentStream: { select: { id: true, code: true, name: true } },
      },
    });

    if (!profile) {
      throw new AppException('Student profile not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return profile;
  }

  private async ensureIdsExist(
    ids: string[] | undefined,
    findCount: (uniqueIds: string[]) => Promise<number>,
    fieldName: string,
  ): Promise<string[]> {
    if (!ids || ids.length === 0) {
      return [];
    }
    const unique = [...new Set(ids)];
    const count = await findCount(unique);
    if (count !== unique.length) {
      throw new AppException(
        `One or more ${fieldName} references do not exist`,
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
          errors: [{ field: fieldName, messages: ['Invalid reference ID'] }],
        },
      );
    }
    return unique;
  }

  private async ensureSingleRefExists(
    id: string | undefined,
    findOne: (val: string) => Promise<unknown>,
    fieldName: string,
  ): Promise<void> {
    if (!id) {
      return;
    }
    const found = await findOne(id);
    if (!found) {
      throw new AppException(`Referenced ${fieldName} does not exist`, {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
        errors: [
          { field: fieldName, messages: ['Referenced record not found'] },
        ],
      });
    }
  }

  private async validateGeographyHierarchy(input: {
    countryId?: string | null;
    stateId?: string | null;
    districtId?: string | null;
    cityId?: string | null;
    domicileStateId?: string | null;
  }): Promise<void> {
    if (input.countryId) {
      await this.ensureSingleRefExists(
        input.countryId,
        (id) => this.prisma.country.findUnique({ where: { id } }),
        'countryId',
      );
    }

    if (input.stateId) {
      const state = await this.prisma.stateUnionTerritory.findUnique({
        where: { id: input.stateId },
      });
      if (!state) {
        throw new AppException('Referenced stateId does not exist', {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        });
      }
      if (input.countryId && state.countryId !== input.countryId) {
        throw new AppException('stateId does not belong to countryId', {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        });
      }
    }

    if (input.domicileStateId) {
      await this.ensureSingleRefExists(
        input.domicileStateId,
        (id) => this.prisma.stateUnionTerritory.findUnique({ where: { id } }),
        'domicileStateId',
      );
    }

    if (input.districtId) {
      const district = await this.prisma.district.findUnique({
        where: { id: input.districtId },
      });
      if (!district) {
        throw new AppException('Referenced districtId does not exist', {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        });
      }
      if (input.stateId && district.stateId !== input.stateId) {
        throw new AppException('districtId does not belong to stateId', {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        });
      }
    }

    if (input.cityId) {
      const city = await this.prisma.city.findUnique({
        where: { id: input.cityId },
      });
      if (!city) {
        throw new AppException('Referenced cityId does not exist', {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        });
      }
      if (input.districtId && city.districtId !== input.districtId) {
        throw new AppException('cityId does not belong to districtId', {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        });
      }
    }
  }

  private validateEducationMarks(input: {
    gradingScale?: GradingScaleType;
    percentage?: number | null;
    cgpa?: number | null;
    startYear?: number | null;
    completionYear?: number | null;
  }): void {
    if (
      input.startYear !== undefined &&
      input.startYear !== null &&
      input.completionYear !== undefined &&
      input.completionYear !== null &&
      input.completionYear < input.startYear
    ) {
      throw new AppException('completionYear cannot precede startYear', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    if (input.percentage !== undefined && input.percentage !== null) {
      if (input.percentage < 0 || input.percentage > 100) {
        throw new AppException('Percentage must be between 0 and 100', {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        });
      }
    }

    if (input.cgpa !== undefined && input.cgpa !== null) {
      const maxCgpa = input.gradingScale === GradingScaleType.CGPA_4 ? 4 : 10;
      if (input.cgpa < 0 || input.cgpa > maxCgpa) {
        throw new AppException(`CGPA must be between 0 and ${maxCgpa}`, {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        });
      }
    }
  }

  async recalculateProfileCompletion(
    studentProfileId: string,
  ): Promise<ProfileCompletionReport> {
    const profile = await this.prisma.studentProfile.findUniqueOrThrow({
      where: { id: studentProfileId },
      include: {
        user: {
          include: { userProfile: true },
        },
        currentEducationLevel: true,
        educationHistories: { select: { id: true } },
        educationPreference: {
          include: {
            preferredStreams: { select: { id: true } },
            preferredDisciplines: { select: { id: true } },
            preferredStates: { select: { id: true } },
          },
        },
        examinationRecords: { select: { id: true } },
      },
    });

    const completedSections: string[] = [];
    const pendingSections: string[] = [];

    if (profile.user.mobileVerifiedAt || profile.user.emailVerifiedAt) {
      completedSections.push('account_verification');
    } else {
      pendingSections.push('account_verification');
    }

    if (
      profile.user.userProfile?.fullName &&
      (profile.user.userProfile.dateOfBirth ||
        profile.user.userProfile.preferredLanguage)
    ) {
      completedSections.push('basic_info');
    } else {
      pendingSections.push('basic_info');
    }

    if (profile.countryId && profile.stateId) {
      completedSections.push('location');
    } else {
      pendingSections.push('location');
    }

    if (profile.currentEducationLevelId) {
      completedSections.push('current_education');
    } else {
      pendingSections.push('current_education');
    }

    const draft = await this.getProfileDraft(profile.userId);

    if (
      profile.educationHistories.length > 0 ||
      draft?.noPreviousAcademicRecords
    ) {
      completedSections.push('academic_history');
    } else {
      pendingSections.push('academic_history');
    }

    const pref = profile.educationPreference;
    const preferredCourseDraft = draft?.data?.preferredCourse as
      string | undefined;
    const hasPreferences =
      Boolean(pref?.desiredEducationLevelId) ||
      Boolean(preferredCourseDraft?.trim()) ||
      (pref?.preferredStreams.length ?? 0) > 0 ||
      (pref?.preferredDisciplines.length ?? 0) > 0 ||
      (pref?.preferredStates.length ?? 0) > 0;

    if (hasPreferences) {
      completedSections.push('education_preferences');
    } else {
      pendingSections.push('education_preferences');
    }

    const examParticipation = draft?.data?.examParticipation as
      string | undefined;
    const examsExplicitlyCompleted =
      profile.examinationRecords.length > 0 ||
      Boolean(draft?.noEntranceExamsYet) ||
      examParticipation === 'NO' ||
      examParticipation === 'PREPARING';

    if (examsExplicitlyCompleted) {
      completedSections.push('examination_records');
    } else {
      pendingSections.push('examination_records');
    }

    const totalApplicable = completedSections.length + pendingSections.length;
    const percentage =
      totalApplicable === 0
        ? 0
        : Math.round((completedSections.length / totalApplicable) * 100);

    let status: ProfileCompletionLevel = 'INCOMPLETE';
    if (percentage === 100) {
      status = 'COMPLETE';
    } else if (percentage >= 65) {
      status = 'INTERMEDIATE';
    } else if (percentage >= 30) {
      status = 'BASIC';
    }

    const actionLabels: Record<string, string> = {
      account_verification: 'Verify your mobile number or email address',
      basic_info:
        'Complete your basic personal information (date of birth / language)',
      location: 'Set your country and state/union territory',
      current_education: 'Select your current education level',
      academic_history: 'Add at least one academic history record',
      education_preferences:
        'Set your target streams, levels, or preferred states',
      examination_records:
        'Add relevant entrance or competitive examination records',
    };

    const recommendedNextAction =
      pendingSections.length > 0
        ? (actionLabels[pendingSections[0]] ??
          'Complete remaining profile sections')
        : 'Your student profile is complete';

    await this.prisma.studentProfile.update({
      where: { id: profile.id },
      data: {
        completionStatus: status,
        completionPercentage: percentage,
        completedSections,
        pendingSections,
      },
    });

    return {
      completionStatus: status,
      completionPercentage: percentage,
      completedSections,
      pendingSections,
      recommendedNextAction,
    };
  }

  async getMyProfile(userId: string) {
    const profile = await this.getStudentProfileByUserId(userId);
    const completion = await this.recalculateProfileCompletion(profile.id);

    return {
      userId: profile.userId,
      studentProfileId: profile.id,
      email: profile.user.email,
      mobileNumber: profile.user.mobileNumber,
      accountStatus: profile.user.accountStatus,
      mobileVerified: Boolean(profile.user.mobileVerifiedAt),
      emailVerified: Boolean(profile.user.emailVerifiedAt),
      fullName: profile.user.userProfile?.fullName ?? null,
      profileImageUrl: profile.user.userProfile?.profileImageUrl ?? null,
      dateOfBirth: profile.user.userProfile?.dateOfBirth ?? null,
      gender: profile.user.userProfile?.gender ?? null,
      preferredLanguage: profile.user.userProfile?.preferredLanguage ?? null,
      country: profile.country,
      state: profile.state,
      district: profile.district,
      city: profile.city,
      domicileState: profile.domicileState,
      postalCode: profile.postalCode,
      currentEducationLevel: profile.currentEducationLevel,
      highestQualification: profile.highestQualification,
      currentStream: profile.currentStream,
      completion,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
  }

  async updateMyProfile(
    userId: string,
    dto: UpdateStudentProfileDto,
    correlationId?: string,
  ) {
    const existing = await this.getStudentProfileByUserId(userId);

    if (dto.dateOfBirth !== undefined) {
      const parsedDob = new Date(dto.dateOfBirth);
      if (Number.isNaN(parsedDob.getTime())) {
        throw new AppException('Please enter a valid date of birth.', {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        });
      }
      const today = new Date();
      const todayOnly = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate(),
      );
      const dobOnly = new Date(
        parsedDob.getUTCFullYear(),
        parsedDob.getUTCMonth(),
        parsedDob.getUTCDate(),
      );
      if (dobOnly > todayOnly) {
        throw new AppException('Date of birth cannot be in the future.', {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        });
      }
      let age = todayOnly.getFullYear() - dobOnly.getFullYear();
      const monthDiff = todayOnly.getMonth() - dobOnly.getMonth();
      if (
        monthDiff < 0 ||
        (monthDiff === 0 && todayOnly.getDate() < dobOnly.getDate())
      ) {
        age--;
      }
      if (age < 18) {
        throw new AppException('You must be at least 18 years old.', {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        });
      }
    }

    await this.validateGeographyHierarchy({
      countryId: dto.countryId ?? existing.countryId,
      stateId: dto.stateId ?? existing.stateId,
      districtId: dto.districtId ?? existing.districtId,
      cityId: dto.cityId ?? existing.cityId,
      domicileStateId: dto.domicileStateId ?? existing.domicileStateId,
    });

    await Promise.all([
      this.ensureSingleRefExists(
        dto.currentEducationLevelId,
        (id) => this.prisma.educationLevel.findUnique({ where: { id } }),
        'currentEducationLevelId',
      ),
      this.ensureSingleRefExists(
        dto.highestQualificationId,
        (id) => this.prisma.qualification.findUnique({ where: { id } }),
        'highestQualificationId',
      ),
      this.ensureSingleRefExists(
        dto.currentStreamId,
        (id) => this.prisma.stream.findUnique({ where: { id } }),
        'currentStreamId',
      ),
    ]);

    await this.prisma.$transaction(async (tx) => {
      await tx.userProfile.update({
        where: { userId },
        data: {
          ...(dto.fullName !== undefined
            ? { fullName: dto.fullName.trim() }
            : {}),
          ...(dto.profileImageUrl !== undefined
            ? { profileImageUrl: dto.profileImageUrl }
            : {}),
          ...(dto.dateOfBirth !== undefined
            ? { dateOfBirth: new Date(dto.dateOfBirth) }
            : {}),
          ...(dto.gender !== undefined ? { gender: dto.gender } : {}),
          ...(dto.preferredLanguage !== undefined
            ? { preferredLanguage: dto.preferredLanguage }
            : {}),
        },
      });

      await tx.studentProfile.update({
        where: { id: existing.id },
        data: {
          ...(dto.countryId !== undefined ? { countryId: dto.countryId } : {}),
          ...(dto.stateId !== undefined ? { stateId: dto.stateId } : {}),
          ...(dto.districtId !== undefined
            ? { districtId: dto.districtId }
            : {}),
          ...(dto.cityId !== undefined ? { cityId: dto.cityId } : {}),
          ...(dto.domicileStateId !== undefined
            ? { domicileStateId: dto.domicileStateId }
            : {}),
          ...(dto.postalCode !== undefined
            ? { postalCode: dto.postalCode }
            : {}),
          ...(dto.currentEducationLevelId !== undefined
            ? { currentEducationLevelId: dto.currentEducationLevelId }
            : {}),
          ...(dto.highestQualificationId !== undefined
            ? { highestQualificationId: dto.highestQualificationId }
            : {}),
          ...(dto.currentStreamId !== undefined
            ? { currentStreamId: dto.currentStreamId }
            : {}),
          lastProfileUpdatedAt: new Date(),
        },
      });
    });

    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: 'STUDENT_PROFILE_UPDATED',
      targetEntity: 'StudentProfile',
      targetRecordId: existing.id,
      correlationId,
    });

    return this.getMyProfile(userId);
  }

  async getMyProfileCompletion(userId: string) {
    const profile = await this.getStudentProfileByUserId(userId);
    return this.recalculateProfileCompletion(profile.id);
  }

  async listEducationHistory(userId: string) {
    const profile = await this.getStudentProfileByUserId(userId);
    return this.prisma.studentEducationHistory.findMany({
      where: { studentProfileId: profile.id },
      orderBy: [
        { isHighestQualification: 'desc' },
        { completionYear: 'desc' },
        { createdAt: 'desc' },
      ],
      include: {
        educationLevel: { select: { id: true, code: true, name: true } },
        stream: { select: { id: true, code: true, name: true } },
        qualification: { select: { id: true, code: true, name: true } },
        programme: { select: { id: true, code: true, name: true } },
        branch: { select: { id: true, code: true, name: true } },
        specialisation: { select: { id: true, code: true, name: true } },
        institution: { select: { id: true, canonicalName: true } },
        educationBoard: { select: { id: true, code: true, name: true } },
        university: { select: { id: true, name: true } },
      },
    });
  }

  private async validateEducationReferences(
    dto: CreateStudentEducationDto | UpdateStudentEducationDto,
  ) {
    await Promise.all([
      this.ensureSingleRefExists(
        dto.educationLevelId,
        (id) => this.prisma.educationLevel.findUnique({ where: { id } }),
        'educationLevelId',
      ),
      this.ensureSingleRefExists(
        dto.entryQualificationLevelId,
        (id) =>
          this.prisma.entryQualificationLevel.findUnique({ where: { id } }),
        'entryQualificationLevelId',
      ),
      this.ensureSingleRefExists(
        dto.institutionId,
        (id) =>
          this.prisma.educationalInstitution.findUnique({ where: { id } }),
        'institutionId',
      ),
      this.ensureSingleRefExists(
        dto.educationBoardId,
        (id) => this.prisma.educationBoard.findUnique({ where: { id } }),
        'educationBoardId',
      ),
      this.ensureSingleRefExists(
        dto.universityId,
        (id) => this.prisma.university.findUnique({ where: { id } }),
        'universityId',
      ),
      this.ensureSingleRefExists(
        dto.streamId,
        (id) => this.prisma.stream.findUnique({ where: { id } }),
        'streamId',
      ),
      this.ensureSingleRefExists(
        dto.disciplineId,
        (id) => this.prisma.discipline.findUnique({ where: { id } }),
        'disciplineId',
      ),
      this.ensureSingleRefExists(
        dto.qualificationId,
        (id) => this.prisma.qualification.findUnique({ where: { id } }),
        'qualificationId',
      ),
      this.ensureSingleRefExists(
        dto.programmeId,
        (id) => this.prisma.programme.findUnique({ where: { id } }),
        'programmeId',
      ),
      this.ensureSingleRefExists(
        dto.branchId,
        (id) => this.prisma.branch.findUnique({ where: { id } }),
        'branchId',
      ),
      this.ensureSingleRefExists(
        dto.specialisationId,
        (id) => this.prisma.specialisation.findUnique({ where: { id } }),
        'specialisationId',
      ),
      this.ensureSingleRefExists(
        dto.subjectCombinationId,
        (id) => this.prisma.subjectCombination.findUnique({ where: { id } }),
        'subjectCombinationId',
      ),
      this.ensureSingleRefExists(
        dto.academicSessionId,
        (id) => this.prisma.academicSession.findUnique({ where: { id } }),
        'academicSessionId',
      ),
    ]);
  }

  async addEducationHistory(
    userId: string,
    dto: CreateStudentEducationDto,
    correlationId?: string,
  ) {
    const profile = await this.getStudentProfileByUserId(userId);
    this.validateEducationMarks(dto);
    await this.validateEducationReferences(dto);

    const created = await this.prisma.$transaction(async (tx) => {
      if (dto.isHighestQualification) {
        await tx.studentEducationHistory.updateMany({
          where: { studentProfileId: profile.id, isHighestQualification: true },
          data: { isHighestQualification: false },
        });
      }

      return tx.studentEducationHistory.create({
        data: {
          studentProfileId: profile.id,
          educationLevelId: dto.educationLevelId,
          entryQualificationLevelId: dto.entryQualificationLevelId,
          institutionId: dto.institutionId,
          customInstitutionName: dto.customInstitutionName,
          educationBoardId: dto.educationBoardId,
          customBoardName: dto.customBoardName,
          universityId: dto.universityId,
          customUniversityName: dto.customUniversityName,
          streamId: dto.streamId,
          disciplineId: dto.disciplineId,
          qualificationId: dto.qualificationId,
          programmeId: dto.programmeId,
          branchId: dto.branchId,
          specialisationId: dto.specialisationId,
          subjectCombinationId: dto.subjectCombinationId,
          academicSessionId: dto.academicSessionId,
          tradeOrCourseName: dto.tradeOrCourseName,
          startYear: dto.startYear,
          completionYear: dto.completionYear,
          completionStatus: dto.completionStatus,
          gradingScale: dto.gradingScale,
          percentage:
            dto.percentage !== undefined
              ? new Prisma.Decimal(dto.percentage)
              : undefined,
          cgpa:
            dto.cgpa !== undefined ? new Prisma.Decimal(dto.cgpa) : undefined,
          grade: dto.grade,
          isHighestQualification: Boolean(dto.isHighestQualification),
        },
      });
    });

    await this.recalculateProfileCompletion(profile.id);
    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: 'STUDENT_EDUCATION_ADDED',
      targetEntity: 'StudentEducationHistory',
      targetRecordId: created.id,
      correlationId,
    });

    return created;
  }

  async updateEducationHistory(
    userId: string,
    recordId: string,
    dto: UpdateStudentEducationDto,
    correlationId?: string,
  ) {
    const profile = await this.getStudentProfileByUserId(userId);
    const existing = await this.prisma.studentEducationHistory.findUnique({
      where: { id: recordId },
    });

    if (!existing) {
      throw new AppException('Education history record not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    if (existing.studentProfileId !== profile.id) {
      throw new AppException(
        'You do not have permission to modify another student record',
        {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.ACCESS_DENIED,
        },
      );
    }

    this.validateEducationMarks({
      gradingScale: dto.gradingScale ?? existing.gradingScale,
      percentage:
        dto.percentage ??
        (existing.percentage ? Number(existing.percentage) : null),
      cgpa: dto.cgpa ?? (existing.cgpa ? Number(existing.cgpa) : null),
      startYear: dto.startYear ?? existing.startYear,
      completionYear: dto.completionYear ?? existing.completionYear,
    });
    await this.validateEducationReferences(dto);

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.isHighestQualification) {
        await tx.studentEducationHistory.updateMany({
          where: {
            studentProfileId: profile.id,
            isHighestQualification: true,
            id: { not: recordId },
          },
          data: { isHighestQualification: false },
        });
      }

      return tx.studentEducationHistory.update({
        where: { id: recordId },
        data: {
          ...(dto.educationLevelId !== undefined
            ? { educationLevelId: dto.educationLevelId }
            : {}),
          ...(dto.entryQualificationLevelId !== undefined
            ? { entryQualificationLevelId: dto.entryQualificationLevelId }
            : {}),
          ...(dto.institutionId !== undefined
            ? { institutionId: dto.institutionId }
            : {}),
          ...(dto.customInstitutionName !== undefined
            ? { customInstitutionName: dto.customInstitutionName }
            : {}),
          ...(dto.educationBoardId !== undefined
            ? { educationBoardId: dto.educationBoardId }
            : {}),
          ...(dto.customBoardName !== undefined
            ? { customBoardName: dto.customBoardName }
            : {}),
          ...(dto.universityId !== undefined
            ? { universityId: dto.universityId }
            : {}),
          ...(dto.customUniversityName !== undefined
            ? { customUniversityName: dto.customUniversityName }
            : {}),
          ...(dto.streamId !== undefined ? { streamId: dto.streamId } : {}),
          ...(dto.disciplineId !== undefined
            ? { disciplineId: dto.disciplineId }
            : {}),
          ...(dto.qualificationId !== undefined
            ? { qualificationId: dto.qualificationId }
            : {}),
          ...(dto.programmeId !== undefined
            ? { programmeId: dto.programmeId }
            : {}),
          ...(dto.branchId !== undefined ? { branchId: dto.branchId } : {}),
          ...(dto.specialisationId !== undefined
            ? { specialisationId: dto.specialisationId }
            : {}),
          ...(dto.subjectCombinationId !== undefined
            ? { subjectCombinationId: dto.subjectCombinationId }
            : {}),
          ...(dto.academicSessionId !== undefined
            ? { academicSessionId: dto.academicSessionId }
            : {}),
          ...(dto.tradeOrCourseName !== undefined
            ? { tradeOrCourseName: dto.tradeOrCourseName }
            : {}),
          ...(dto.startYear !== undefined ? { startYear: dto.startYear } : {}),
          ...(dto.completionYear !== undefined
            ? { completionYear: dto.completionYear }
            : {}),
          ...(dto.completionStatus !== undefined
            ? { completionStatus: dto.completionStatus }
            : {}),
          ...(dto.gradingScale !== undefined
            ? { gradingScale: dto.gradingScale }
            : {}),
          ...(dto.percentage !== undefined
            ? { percentage: new Prisma.Decimal(dto.percentage) }
            : {}),
          ...(dto.cgpa !== undefined
            ? { cgpa: new Prisma.Decimal(dto.cgpa) }
            : {}),
          ...(dto.grade !== undefined ? { grade: dto.grade } : {}),
          ...(dto.isHighestQualification !== undefined
            ? { isHighestQualification: dto.isHighestQualification }
            : {}),
        },
      });
    });

    await this.recalculateProfileCompletion(profile.id);
    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: 'STUDENT_EDUCATION_UPDATED',
      targetEntity: 'StudentEducationHistory',
      targetRecordId: recordId,
      correlationId,
    });

    return updated;
  }

  async deleteEducationHistory(
    userId: string,
    recordId: string,
    correlationId?: string,
  ) {
    const profile = await this.getStudentProfileByUserId(userId);
    const existing = await this.prisma.studentEducationHistory.findUnique({
      where: { id: recordId },
    });

    if (!existing) {
      throw new AppException('Education history record not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    if (existing.studentProfileId !== profile.id) {
      throw new AppException(
        'You do not have permission to delete another student record',
        {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.ACCESS_DENIED,
        },
      );
    }

    await this.prisma.studentEducationHistory.delete({
      where: { id: recordId },
    });

    await this.recalculateProfileCompletion(profile.id);
    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: 'STUDENT_EDUCATION_DELETED',
      targetEntity: 'StudentEducationHistory',
      targetRecordId: recordId,
      correlationId,
    });

    return { deleted: true, id: recordId };
  }

  async getEducationPreferences(userId: string) {
    const profile = await this.getStudentProfileByUserId(userId);
    const pref = await this.prisma.studentEducationPreference.findUnique({
      where: { studentProfileId: profile.id },
      include: {
        desiredEducationLevel: { select: { id: true, code: true, name: true } },
        preferredStreams: {
          include: { stream: { select: { id: true, code: true, name: true } } },
        },
        preferredDisciplines: {
          include: {
            discipline: { select: { id: true, code: true, name: true } },
          },
        },
        preferredProgrammes: {
          include: {
            programme: { select: { id: true, code: true, name: true } },
          },
        },
        preferredQualifications: {
          include: {
            qualification: { select: { id: true, code: true, name: true } },
          },
        },
        preferredBranches: {
          include: { branch: { select: { id: true, code: true, name: true } } },
        },
        preferredSpecialisations: {
          include: {
            specialisation: { select: { id: true, code: true, name: true } },
          },
        },
        preferredStates: {
          include: { state: { select: { id: true, code: true, name: true } } },
        },
        preferredDistricts: {
          include: { district: { select: { id: true, name: true } } },
        },
        preferredCities: {
          include: { city: { select: { id: true, name: true } } },
        },
        preferredInstitutions: {
          include: {
            institution: { select: { id: true, canonicalName: true } },
          },
        },
        preferredInstitutionTypes: {
          include: {
            institutionType: { select: { id: true, code: true, name: true } },
          },
        },
        preferredOwnerships: {
          include: {
            ownership: { select: { id: true, code: true, name: true } },
          },
        },
        preferredStudyModes: {
          include: {
            studyMode: { select: { id: true, code: true, name: true } },
          },
        },
        preferredAdmissionMethods: {
          include: {
            admissionMethod: { select: { id: true, code: true, name: true } },
          },
        },
      },
    });

    if (!pref) {
      return {
        studentProfileId: profile.id,
        desiredEducationLevel: null,
        minAnnualBudget: null,
        maxAnnualBudget: null,
        hostelRequired: false,
        notes: null,
        preferredStreams: [],
        preferredDisciplines: [],
        preferredProgrammes: [],
        preferredQualifications: [],
        preferredBranches: [],
        preferredSpecialisations: [],
        preferredStates: [],
        preferredDistricts: [],
        preferredCities: [],
        preferredInstitutions: [],
        preferredInstitutionTypes: [],
        preferredOwnerships: [],
        preferredStudyModes: [],
        preferredAdmissionMethods: [],
      };
    }

    return {
      id: pref.id,
      studentProfileId: pref.studentProfileId,
      desiredEducationLevel: pref.desiredEducationLevel,
      minAnnualBudget: pref.minAnnualBudget,
      maxAnnualBudget: pref.maxAnnualBudget,
      hostelRequired: pref.hostelRequired,
      notes: pref.notes,
      preferredStreams: pref.preferredStreams.map((x) => x.stream),
      preferredDisciplines: pref.preferredDisciplines.map((x) => x.discipline),
      preferredProgrammes: pref.preferredProgrammes.map((x) => x.programme),
      preferredQualifications: pref.preferredQualifications.map(
        (x) => x.qualification,
      ),
      preferredBranches: pref.preferredBranches.map((x) => x.branch),
      preferredSpecialisations: pref.preferredSpecialisations.map(
        (x) => x.specialisation,
      ),
      preferredStates: pref.preferredStates.map((x) => x.state),
      preferredDistricts: pref.preferredDistricts.map((x) => x.district),
      preferredCities: pref.preferredCities.map((x) => x.city),
      preferredInstitutions: pref.preferredInstitutions.map(
        (x) => x.institution,
      ),
      preferredInstitutionTypes: pref.preferredInstitutionTypes.map(
        (x) => x.institutionType,
      ),
      preferredOwnerships: pref.preferredOwnerships.map((x) => x.ownership),
      preferredStudyModes: pref.preferredStudyModes.map((x) => x.studyMode),
      preferredAdmissionMethods: pref.preferredAdmissionMethods.map(
        (x) => x.admissionMethod,
      ),
    };
  }

  async upsertEducationPreferences(
    userId: string,
    dto: UpsertStudentPreferencesDto,
    correlationId?: string,
  ) {
    const profile = await this.getStudentProfileByUserId(userId);

    if (
      dto.minAnnualBudget !== undefined &&
      dto.maxAnnualBudget !== undefined &&
      dto.maxAnnualBudget < dto.minAnnualBudget
    ) {
      throw new AppException(
        'maxAnnualBudget cannot be less than minAnnualBudget',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    await this.ensureSingleRefExists(
      dto.desiredEducationLevelId,
      (id) => this.prisma.educationLevel.findUnique({ where: { id } }),
      'desiredEducationLevelId',
    );

    const [
      streamIds,
      disciplineIds,
      programmeIds,
      qualificationIds,
      branchIds,
      specialisationIds,
      stateIds,
      districtIds,
      cityIds,
      institutionIds,
      instTypeIds,
      ownershipIds,
      studyModeIds,
      admissionMethodIds,
    ] = await Promise.all([
      this.ensureIdsExist(
        dto.preferredStreamIds,
        (ids) => this.prisma.stream.count({ where: { id: { in: ids } } }),
        'preferredStreamIds',
      ),
      this.ensureIdsExist(
        dto.preferredDisciplineIds,
        (ids) => this.prisma.discipline.count({ where: { id: { in: ids } } }),
        'preferredDisciplineIds',
      ),
      this.ensureIdsExist(
        dto.preferredProgrammeIds,
        (ids) => this.prisma.programme.count({ where: { id: { in: ids } } }),
        'preferredProgrammeIds',
      ),
      this.ensureIdsExist(
        dto.preferredQualificationIds,
        (ids) =>
          this.prisma.qualification.count({ where: { id: { in: ids } } }),
        'preferredQualificationIds',
      ),
      this.ensureIdsExist(
        dto.preferredBranchIds,
        (ids) => this.prisma.branch.count({ where: { id: { in: ids } } }),
        'preferredBranchIds',
      ),
      this.ensureIdsExist(
        dto.preferredSpecialisationIds,
        (ids) =>
          this.prisma.specialisation.count({ where: { id: { in: ids } } }),
        'preferredSpecialisationIds',
      ),
      this.ensureIdsExist(
        dto.preferredStateIds,
        (ids) =>
          this.prisma.stateUnionTerritory.count({ where: { id: { in: ids } } }),
        'preferredStateIds',
      ),
      this.ensureIdsExist(
        dto.preferredDistrictIds,
        (ids) => this.prisma.district.count({ where: { id: { in: ids } } }),
        'preferredDistrictIds',
      ),
      this.ensureIdsExist(
        dto.preferredCityIds,
        (ids) => this.prisma.city.count({ where: { id: { in: ids } } }),
        'preferredCityIds',
      ),
      this.ensureIdsExist(
        dto.preferredInstitutionIds,
        (ids) =>
          this.prisma.educationalInstitution.count({
            where: { id: { in: ids } },
          }),
        'preferredInstitutionIds',
      ),
      this.ensureIdsExist(
        dto.preferredInstitutionTypeIds,
        (ids) =>
          this.prisma.institutionType.count({ where: { id: { in: ids } } }),
        'preferredInstitutionTypeIds',
      ),
      this.ensureIdsExist(
        dto.preferredOwnershipIds,
        (ids) =>
          this.prisma.institutionOwnership.count({
            where: { id: { in: ids } },
          }),
        'preferredOwnershipIds',
      ),
      this.ensureIdsExist(
        dto.preferredStudyModeIds,
        (ids) => this.prisma.studyMode.count({ where: { id: { in: ids } } }),
        'preferredStudyModeIds',
      ),
      this.ensureIdsExist(
        dto.preferredAdmissionMethodIds,
        (ids) =>
          this.prisma.admissionMethod.count({ where: { id: { in: ids } } }),
        'preferredAdmissionMethodIds',
      ),
    ]);

    await this.prisma.$transaction(async (tx) => {
      const pref = await tx.studentEducationPreference.upsert({
        where: { studentProfileId: profile.id },
        update: {
          desiredEducationLevelId: dto.desiredEducationLevelId ?? null,
          minAnnualBudget:
            dto.minAnnualBudget !== undefined
              ? new Prisma.Decimal(dto.minAnnualBudget)
              : null,
          maxAnnualBudget:
            dto.maxAnnualBudget !== undefined
              ? new Prisma.Decimal(dto.maxAnnualBudget)
              : null,
          hostelRequired: Boolean(dto.hostelRequired),
          notes: dto.notes ?? null,
        },
        create: {
          studentProfileId: profile.id,
          desiredEducationLevelId: dto.desiredEducationLevelId ?? null,
          minAnnualBudget:
            dto.minAnnualBudget !== undefined
              ? new Prisma.Decimal(dto.minAnnualBudget)
              : null,
          maxAnnualBudget:
            dto.maxAnnualBudget !== undefined
              ? new Prisma.Decimal(dto.maxAnnualBudget)
              : null,
          hostelRequired: Boolean(dto.hostelRequired),
          notes: dto.notes ?? null,
        },
      });

      const pid = pref.id;

      await tx.studentPreferredStream.deleteMany({
        where: { preferenceId: pid },
      });
      if (streamIds.length) {
        await tx.studentPreferredStream.createMany({
          data: streamIds.map((streamId) => ({ preferenceId: pid, streamId })),
        });
      }

      await tx.studentPreferredDiscipline.deleteMany({
        where: { preferenceId: pid },
      });
      if (disciplineIds.length) {
        await tx.studentPreferredDiscipline.createMany({
          data: disciplineIds.map((disciplineId) => ({
            preferenceId: pid,
            disciplineId,
          })),
        });
      }

      await tx.studentPreferredProgramme.deleteMany({
        where: { preferenceId: pid },
      });
      if (programmeIds.length) {
        await tx.studentPreferredProgramme.createMany({
          data: programmeIds.map((programmeId) => ({
            preferenceId: pid,
            programmeId,
          })),
        });
      }

      await tx.studentPreferredQualification.deleteMany({
        where: { preferenceId: pid },
      });
      if (qualificationIds.length) {
        await tx.studentPreferredQualification.createMany({
          data: qualificationIds.map((qualificationId) => ({
            preferenceId: pid,
            qualificationId,
          })),
        });
      }

      await tx.studentPreferredBranch.deleteMany({
        where: { preferenceId: pid },
      });
      if (branchIds.length) {
        await tx.studentPreferredBranch.createMany({
          data: branchIds.map((branchId) => ({ preferenceId: pid, branchId })),
        });
      }

      await tx.studentPreferredSpecialisation.deleteMany({
        where: { preferenceId: pid },
      });
      if (specialisationIds.length) {
        await tx.studentPreferredSpecialisation.createMany({
          data: specialisationIds.map((specialisationId) => ({
            preferenceId: pid,
            specialisationId,
          })),
        });
      }

      await tx.studentPreferredState.deleteMany({
        where: { preferenceId: pid },
      });
      if (stateIds.length) {
        await tx.studentPreferredState.createMany({
          data: stateIds.map((stateId) => ({ preferenceId: pid, stateId })),
        });
      }

      await tx.studentPreferredDistrict.deleteMany({
        where: { preferenceId: pid },
      });
      if (districtIds.length) {
        await tx.studentPreferredDistrict.createMany({
          data: districtIds.map((districtId) => ({
            preferenceId: pid,
            districtId,
          })),
        });
      }

      await tx.studentPreferredCity.deleteMany({
        where: { preferenceId: pid },
      });
      if (cityIds.length) {
        await tx.studentPreferredCity.createMany({
          data: cityIds.map((cityId) => ({ preferenceId: pid, cityId })),
        });
      }

      await tx.studentPreferredInstitution.deleteMany({
        where: { preferenceId: pid },
      });
      if (institutionIds.length) {
        await tx.studentPreferredInstitution.createMany({
          data: institutionIds.map((institutionId) => ({
            preferenceId: pid,
            institutionId,
          })),
        });
      }

      await tx.studentPreferredInstitutionType.deleteMany({
        where: { preferenceId: pid },
      });
      if (instTypeIds.length) {
        await tx.studentPreferredInstitutionType.createMany({
          data: instTypeIds.map((institutionTypeId) => ({
            preferenceId: pid,
            institutionTypeId,
          })),
        });
      }

      await tx.studentPreferredOwnership.deleteMany({
        where: { preferenceId: pid },
      });
      if (ownershipIds.length) {
        await tx.studentPreferredOwnership.createMany({
          data: ownershipIds.map((ownershipId) => ({
            preferenceId: pid,
            ownershipId,
          })),
        });
      }

      await tx.studentPreferredStudyMode.deleteMany({
        where: { preferenceId: pid },
      });
      if (studyModeIds.length) {
        await tx.studentPreferredStudyMode.createMany({
          data: studyModeIds.map((studyModeId) => ({
            preferenceId: pid,
            studyModeId,
          })),
        });
      }

      await tx.studentPreferredAdmissionMethod.deleteMany({
        where: { preferenceId: pid },
      });
      if (admissionMethodIds.length) {
        await tx.studentPreferredAdmissionMethod.createMany({
          data: admissionMethodIds.map((admissionMethodId) => ({
            preferenceId: pid,
            admissionMethodId,
          })),
        });
      }
    });

    await this.recalculateProfileCompletion(profile.id);
    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: 'STUDENT_PREFERENCES_UPDATED',
      targetEntity: 'StudentEducationPreference',
      targetRecordId: profile.id,
      correlationId,
    });

    return this.getEducationPreferences(userId);
  }

  async listExaminationRecords(userId: string) {
    const profile = await this.getStudentProfileByUserId(userId);
    return this.prisma.studentExaminationRecord.findMany({
      where: { studentProfileId: profile.id },
      orderBy: [{ academicYear: 'desc' }, { createdAt: 'desc' }],
      include: {
        examination: { select: { id: true, code: true, name: true } },
        examinationCategory: { select: { id: true, code: true, name: true } },
        scoreType: { select: { id: true, code: true, name: true } },
        rankType: { select: { id: true, code: true, name: true } },
        academicSession: { select: { id: true, code: true, name: true } },
      },
    });
  }

  private async validateExaminationReferences(
    dto: CreateStudentExaminationDto | UpdateStudentExaminationDto,
  ) {
    if (
      dto.score !== undefined &&
      dto.maxScore !== undefined &&
      dto.score > dto.maxScore
    ) {
      throw new AppException('score cannot exceed maxScore', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    await Promise.all([
      this.ensureSingleRefExists(
        dto.examinationId,
        (id) => this.prisma.examination.findUnique({ where: { id } }),
        'examinationId',
      ),
      this.ensureSingleRefExists(
        dto.examinationCategoryId,
        (id) => this.prisma.examinationCategory.findUnique({ where: { id } }),
        'examinationCategoryId',
      ),
      this.ensureSingleRefExists(
        dto.examinationSessionId,
        (id) => this.prisma.examinationSession.findUnique({ where: { id } }),
        'examinationSessionId',
      ),
      this.ensureSingleRefExists(
        dto.academicSessionId,
        (id) => this.prisma.academicSession.findUnique({ where: { id } }),
        'academicSessionId',
      ),
      this.ensureSingleRefExists(
        dto.scoreTypeId,
        (id) => this.prisma.examinationScoreType.findUnique({ where: { id } }),
        'scoreTypeId',
      ),
      this.ensureSingleRefExists(
        dto.rankTypeId,
        (id) => this.prisma.examinationRankType.findUnique({ where: { id } }),
        'rankTypeId',
      ),
    ]);
  }

  async addExaminationRecord(
    userId: string,
    dto: CreateStudentExaminationDto,
    correlationId?: string,
  ) {
    const profile = await this.getStudentProfileByUserId(userId);
    if (!dto.examinationId && !dto.customExaminationName) {
      throw new AppException(
        'Either examinationId or customExaminationName must be provided',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    await this.validateExaminationReferences(dto);

    const created = await this.prisma.studentExaminationRecord.create({
      data: {
        studentProfileId: profile.id,
        examinationId: dto.examinationId,
        customExaminationName: dto.customExaminationName?.trim(),
        examinationCategoryId: dto.examinationCategoryId,
        examinationSessionId: dto.examinationSessionId,
        academicSessionId: dto.academicSessionId,
        academicYear: dto.academicYear,
        score:
          dto.score !== undefined ? new Prisma.Decimal(dto.score) : undefined,
        maxScore:
          dto.maxScore !== undefined
            ? new Prisma.Decimal(dto.maxScore)
            : undefined,
        scoreTypeId: dto.scoreTypeId,
        percentile:
          dto.percentile !== undefined
            ? new Prisma.Decimal(dto.percentile)
            : undefined,
        rank: dto.rank,
        rankTypeId: dto.rankTypeId,
        qualificationStatus: dto.qualificationStatus,
        attemptNumber: dto.attemptNumber,
        examDate: dto.examDate ? new Date(dto.examDate) : undefined,
      },
    });

    await this.recalculateProfileCompletion(profile.id);
    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: 'STUDENT_EXAMINATION_ADDED',
      targetEntity: 'StudentExaminationRecord',
      targetRecordId: created.id,
      correlationId,
    });

    return created;
  }

  async updateExaminationRecord(
    userId: string,
    recordId: string,
    dto: UpdateStudentExaminationDto,
    correlationId?: string,
  ) {
    const profile = await this.getStudentProfileByUserId(userId);
    const existing = await this.prisma.studentExaminationRecord.findUnique({
      where: { id: recordId },
    });

    if (!existing) {
      throw new AppException('Examination record not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    if (existing.studentProfileId !== profile.id) {
      throw new AppException(
        'You do not have permission to modify another student examination record',
        {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.ACCESS_DENIED,
        },
      );
    }

    await this.validateExaminationReferences({
      ...dto,
      score: dto.score ?? (existing.score ? Number(existing.score) : undefined),
      maxScore:
        dto.maxScore ??
        (existing.maxScore ? Number(existing.maxScore) : undefined),
    });

    const updated = await this.prisma.studentExaminationRecord.update({
      where: { id: recordId },
      data: {
        ...(dto.examinationId !== undefined
          ? { examinationId: dto.examinationId }
          : {}),
        ...(dto.customExaminationName !== undefined
          ? { customExaminationName: dto.customExaminationName.trim() }
          : {}),
        ...(dto.examinationCategoryId !== undefined
          ? { examinationCategoryId: dto.examinationCategoryId }
          : {}),
        ...(dto.examinationSessionId !== undefined
          ? { examinationSessionId: dto.examinationSessionId }
          : {}),
        ...(dto.academicSessionId !== undefined
          ? { academicSessionId: dto.academicSessionId }
          : {}),
        ...(dto.academicYear !== undefined
          ? { academicYear: dto.academicYear }
          : {}),
        ...(dto.score !== undefined
          ? { score: new Prisma.Decimal(dto.score) }
          : {}),
        ...(dto.maxScore !== undefined
          ? { maxScore: new Prisma.Decimal(dto.maxScore) }
          : {}),
        ...(dto.scoreTypeId !== undefined
          ? { scoreTypeId: dto.scoreTypeId }
          : {}),
        ...(dto.percentile !== undefined
          ? { percentile: new Prisma.Decimal(dto.percentile) }
          : {}),
        ...(dto.rank !== undefined ? { rank: dto.rank } : {}),
        ...(dto.rankTypeId !== undefined ? { rankTypeId: dto.rankTypeId } : {}),
        ...(dto.qualificationStatus !== undefined
          ? { qualificationStatus: dto.qualificationStatus }
          : {}),
        ...(dto.attemptNumber !== undefined
          ? { attemptNumber: dto.attemptNumber }
          : {}),
        ...(dto.examDate !== undefined
          ? { examDate: new Date(dto.examDate) }
          : {}),
      },
    });

    await this.recalculateProfileCompletion(profile.id);
    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: 'STUDENT_EXAMINATION_UPDATED',
      targetEntity: 'StudentExaminationRecord',
      targetRecordId: recordId,
      correlationId,
    });

    return updated;
  }

  async deleteExaminationRecord(
    userId: string,
    recordId: string,
    correlationId?: string,
  ) {
    const profile = await this.getStudentProfileByUserId(userId);
    const existing = await this.prisma.studentExaminationRecord.findUnique({
      where: { id: recordId },
    });

    if (!existing) {
      throw new AppException('Examination record not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    if (existing.studentProfileId !== profile.id) {
      throw new AppException(
        'You do not have permission to delete another student examination record',
        {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.ACCESS_DENIED,
        },
      );
    }

    await this.prisma.studentExaminationRecord.delete({
      where: { id: recordId },
    });

    await this.recalculateProfileCompletion(profile.id);
    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: 'STUDENT_EXAMINATION_DELETED',
      targetEntity: 'StudentExaminationRecord',
      targetRecordId: recordId,
      correlationId,
    });

    return { deleted: true, id: recordId };
  }

  async getSettings(userId: string) {
    const [pref, consents] = await Promise.all([
      this.prisma.userPreference.findUnique({ where: { userId } }),
      this.consentService.getUserConsentHistory(userId),
    ]);

    return {
      preferences: pref ?? {
        emailNotifications: true,
        smsNotifications: true,
        securityAlerts: true,
        marketingOptIn: false,
        preferredLanguage: 'en',
        timezone: 'Asia/Kolkata',
      },
      consents,
    };
  }

  async updateSettings(
    userId: string,
    dto: UpdateStudentSettingsDto,
    meta: { ipAddress?: string; userAgent?: string; correlationId?: string },
  ) {
    await this.prisma.userPreference.upsert({
      where: { userId },
      update: {
        ...(dto.emailNotifications !== undefined
          ? { emailNotifications: dto.emailNotifications }
          : {}),
        ...(dto.smsNotifications !== undefined
          ? { smsNotifications: dto.smsNotifications }
          : {}),
        ...(dto.securityAlerts !== undefined
          ? { securityAlerts: dto.securityAlerts }
          : {}),
        ...(dto.marketingOptIn !== undefined
          ? { marketingOptIn: dto.marketingOptIn }
          : {}),
        ...(dto.preferredLanguage !== undefined
          ? { preferredLanguage: dto.preferredLanguage }
          : {}),
        ...(dto.timezone !== undefined ? { timezone: dto.timezone } : {}),
      },
      create: {
        userId,
        emailNotifications: dto.emailNotifications ?? true,
        smsNotifications: dto.smsNotifications ?? true,
        securityAlerts: dto.securityAlerts ?? true,
        marketingOptIn: dto.marketingOptIn ?? false,
        preferredLanguage: dto.preferredLanguage ?? 'en',
        timezone: dto.timezone ?? 'Asia/Kolkata',
      },
    });

    if (dto.marketingOptIn !== undefined) {
      await this.consentService.updateOptionalConsent(
        userId,
        'STUDENT',
        {
          consentType: ConsentType.MARKETING_COMMUNICATION,
          isGranted: dto.marketingOptIn,
        },
        meta,
      );
    }

    return this.getSettings(userId);
  }

  async getProfileDraft(userId: string): Promise<{
    lastStep: number;
    noEntranceExamsYet: boolean;
    noPreviousAcademicRecords: boolean;
    lastSavedAt: string | null;
    data: Record<string, unknown>;
  } | null> {
    try {
      const raw = await this.redis.get('student:profile-draft', userId);
      if (!raw) return null;
      return JSON.parse(raw) as {
        lastStep: number;
        noEntranceExamsYet: boolean;
        noPreviousAcademicRecords: boolean;
        lastSavedAt: string | null;
        data: Record<string, unknown>;
      };
    } catch {
      return null;
    }
  }

  async saveProfileDraft(userId: string, dto: SaveProfileDraftDto) {
    const existing = await this.getProfileDraft(userId);
    const payload = {
      lastStep: dto.lastStep ?? existing?.lastStep ?? 1,
      noEntranceExamsYet:
        dto.noEntranceExamsYet ?? existing?.noEntranceExamsYet ?? false,
      noPreviousAcademicRecords:
        dto.noPreviousAcademicRecords ??
        existing?.noPreviousAcademicRecords ??
        false,
      lastSavedAt: new Date().toISOString(),
      data: {
        ...(existing?.data ?? {}),
        ...(dto.data ?? {}),
      },
    };
    await this.redis.set(
      'student:profile-draft',
      userId,
      JSON.stringify(payload),
      60 * 60 * 24 * 90,
    );
    const profile = await this.getStudentProfileByUserId(userId);
    await this.recalculateProfileCompletion(profile.id);
    return payload;
  }

  async completeProfile(userId: string, correlationId: string) {
    const profile = await this.getStudentProfileByUserId(userId);
    const report = await this.recalculateProfileCompletion(profile.id);
    if (report.pendingSections.length > 0) {
      throw new AppException(
        `Please complete all required sections before finishing: ${report.pendingSections.join(', ')}`,
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: 'STUDENT_PROFILE_COMPLETED',
      targetEntity: 'StudentProfile',
      targetRecordId: profile.id,
      correlationId,
    });

    return report;
  }

  async listCountries() {
    return this.prisma.country.findMany({
      where: { isActive: true },
      select: { id: true, iso2: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  async listStates(countryId?: string) {
    return this.prisma.stateUnionTerritory.findMany({
      where: {
        isActive: true,
        ...(countryId ? { countryId } : {}),
      },
      select: { id: true, code: true, name: true, countryId: true },
      orderBy: { name: 'asc' },
    });
  }

  async listDistricts(stateId?: string) {
    return this.prisma.district.findMany({
      where: {
        isActive: true,
        ...(stateId ? { stateId } : {}),
      },
      select: { id: true, name: true, stateId: true },
      orderBy: { name: 'asc' },
    });
  }

  async listSubDistricts(districtId?: string) {
    return this.prisma.subDistrict.findMany({
      where: {
        isActive: true,
        ...(districtId ? { districtId } : {}),
      },
      select: { id: true, name: true, districtId: true },
      orderBy: { name: 'asc' },
    });
  }

  async listCities(districtId?: string) {
    return this.prisma.city.findMany({
      where: {
        isActive: true,
        ...(districtId ? { districtId } : {}),
      },
      select: { id: true, name: true, districtId: true },
      orderBy: { name: 'asc' },
    });
  }

  async listEducationLevels() {
    return this.prisma.educationLevel.findMany({
      where: { isActive: true },
      select: { id: true, code: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  async listQualifications(educationLevelId?: string) {
    return this.prisma.qualification.findMany({
      where: {
        isActive: true,
        ...(educationLevelId ? { educationLevelId } : {}),
      },
      select: {
        id: true,
        code: true,
        name: true,
        educationLevelId: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async listStreams() {
    return this.prisma.stream.findMany({
      where: { isActive: true },
      select: { id: true, code: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  async listExaminationsMaster(categoryId?: string) {
    return this.prisma.examination.findMany({
      where: {
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
        ...(categoryId ? { categoryId } : {}),
      },
      select: {
        id: true,
        code: true,
        name: true,
        shortName: true,
        categoryId: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async listExaminationCategories() {
    return this.prisma.examinationCategory.findMany({
      where: { isActive: true },
      select: { id: true, code: true, name: true, sortOrder: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async uploadProfilePhoto(
    userId: string,
    file:
      | { mimetype: string; size: number; buffer: Buffer; originalname: string }
      | undefined,
    correlationId: string,
  ) {
    if (!file) {
      throw new AppException('Please select a valid image.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }
    const allowedMime = new Map<string, string>([
      ['image/jpeg', 'jpg'],
      ['image/jpg', 'jpg'],
      ['image/png', 'png'],
      ['image/webp', 'webp'],
    ]);
    const ext = allowedMime.get(file.mimetype);
    if (!ext) {
      throw new AppException(
        'Only JPG, JPEG, PNG and WebP images are supported.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new AppException(
        'Image size must not exceed the permitted limit.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    const buf = file.buffer;
    const isJpeg =
      buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const isPng =
      buf.length >= 4 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47;
    const isWebp =
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP';
    if (!isJpeg && !isPng && !isWebp) {
      throw new AppException(
        'Only JPG, JPEG, PNG and WebP images are supported.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    const dir = path.join(process.cwd(), 'uploads', 'students', userId);
    await fs.mkdir(dir, { recursive: true });
    for (const oldExt of ['jpg', 'png', 'webp']) {
      await fs.rm(path.join(dir, `avatar.${oldExt}`), { force: true });
    }
    const filePath = path.join(dir, `avatar.${ext}`);
    await fs.writeFile(filePath, file.buffer);

    const profileImageUrl = `/api/v1/students/me/profile-photo?v=${Date.now()}`;
    await this.prisma.userProfile.updateMany({
      where: { userId },
      data: { profileImageUrl },
    });

    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: 'STUDENT_PROFILE_PHOTO_UPDATED',
      targetEntity: 'UserProfile',
      targetRecordId: userId,
      correlationId,
    });

    return { profileImageUrl };
  }

  async removeProfilePhoto(userId: string, correlationId: string) {
    const dir = path.join(process.cwd(), 'uploads', 'students', userId);
    for (const ext of ['jpg', 'png', 'webp']) {
      await fs.rm(path.join(dir, `avatar.${ext}`), { force: true });
    }
    await this.prisma.userProfile.updateMany({
      where: { userId },
      data: { profileImageUrl: null },
    });
    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: 'STUDENT_PROFILE_PHOTO_REMOVED',
      targetEntity: 'UserProfile',
      targetRecordId: userId,
      correlationId,
    });
    return { removed: true };
  }

  async serveProfilePhoto(
    userId: string,
    res: {
      setHeader: (k: string, v: string) => void;
      sendFile: (p: string) => void;
      status: (c: number) => { json: (b: unknown) => void };
    },
  ) {
    const dir = path.join(process.cwd(), 'uploads', 'students', userId);
    for (const ext of ['jpg', 'png', 'webp']) {
      const candidate = path.join(dir, `avatar.${ext}`);
      try {
        await fs.access(candidate);
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.sendFile(candidate);
        return;
      } catch {
        // try next extension
      }
    }
    res.status(404).json({ success: false, message: 'Photo not found' });
  }

  private normalizeIndianMobile(raw: string): string {
    const digits = raw.replace(/\D/g, '');
    const tenDigits =
      digits.length === 12 && digits.startsWith('91')
        ? digits.slice(2)
        : digits;
    if (!/^[6-9]\d{9}$/.test(tenDigits)) {
      throw new AppException('Please enter a valid 10-digit mobile number.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }
    return `+91${tenDigits}`;
  }

  async requestMobileChangeOtp(userId: string, dto: RequestMobileChangeDto) {
    const normalized = this.normalizeIndianMobile(dto.mobileNumber);
    const existing = await this.prisma.user.findFirst({
      where: { mobileNumber: normalized, id: { not: userId } },
      select: { id: true },
    });
    if (existing) {
      throw new AppException('This mobile number is already registered.', {
        statusCode: HttpStatus.CONFLICT,
        code: ErrorCode.CONFLICT,
      });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    await this.redis.set(
      'student:contact-otp:mobile',
      `${userId}:${normalized}`,
      otp,
      600,
    );
    return { sent: true, expiresInSeconds: 600 };
  }

  async verifyMobileChangeOtp(
    userId: string,
    dto: VerifyMobileChangeDto,
    correlationId: string,
  ) {
    const normalized = this.normalizeIndianMobile(dto.mobileNumber);
    const savedOtp = await this.redis.get(
      'student:contact-otp:mobile',
      `${userId}:${normalized}`,
    );
    if (!savedOtp) {
      throw new AppException(
        'Verification code has expired. Please request a new one.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }
    if (savedOtp !== dto.otp.trim()) {
      throw new AppException('Invalid verification code.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { mobileNumber: normalized, mobileVerifiedAt: new Date() },
    });
    await this.redis.del(
      'student:contact-otp:mobile',
      `${userId}:${normalized}`,
    );
    const profile = await this.getStudentProfileByUserId(userId);
    await this.recalculateProfileCompletion(profile.id);
    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: 'STUDENT_MOBILE_UPDATED',
      targetEntity: 'User',
      targetRecordId: userId,
      correlationId,
    });
    return this.getMyProfile(userId);
  }

  async requestEmailChangeOtp(userId: string, dto: RequestEmailChangeDto) {
    const normalized = dto.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      throw new AppException('Please enter a valid email address.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }
    const existing = await this.prisma.user.findFirst({
      where: { email: normalized, id: { not: userId } },
      select: { id: true },
    });
    if (existing) {
      throw new AppException('This email address is already registered.', {
        statusCode: HttpStatus.CONFLICT,
        code: ErrorCode.CONFLICT,
      });
    }

    const otp = String(randomInt(100000, 1000000));
    await this.redis.set(
      'student:contact-otp:email',
      `${userId}:${normalized}`,
      otp,
      600,
    );

    try {
      await this.mailService.deliverNow({
        to: normalized,
        subject: 'Your EducarrUs Email Verification OTP',
        template: 'REGISTRATION_OTP',
        textBody: `Your EducarrUs email verification OTP is ${otp}. It is valid for 10 minutes. Do not share this code with anyone.`,
        htmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
            <h2 style="color: #14254C; margin: 0 0 12px;">Verify Your Email Address</h2>
            <p style="color: #475569; font-size: 14px; line-height: 1.5; margin: 0 0 20px;">
              Use the 6-digit verification code below to verify your email address on <strong>EducarrUs</strong>:
            </p>
            <div style="background: #E8F0FF; border: 1px solid #2455D6; border-radius: 10px; padding: 16px; text-align: center; margin: 0 0 20px;">
              <span style="font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #14254C;">${otp}</span>
            </div>
            <p style="color: #64748b; font-size: 12px; margin: 0;">
              This code is valid for <strong>10 minutes</strong>. If you did not request this, please ignore this email.
            </p>
          </div>
        `,
        testToken: otp,
      });
    } catch (err) {
      await this.redis.del(
        'student:contact-otp:email',
        `${userId}:${normalized}`,
      );
      const detail = err instanceof Error ? err.message : 'Unknown email error';
      this.logger.error(
        `Failed to send email verification OTP to ${normalized}: ${detail}`,
      );
      throw new AppException(
        'Unable to send verification OTP email right now. Please try again in a moment.',
        {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          code: ErrorCode.PROVIDER_UNAVAILABLE,
        },
      );
    }

    return { sent: true, expiresInSeconds: 600 };
  }

  async verifyEmailChangeOtp(
    userId: string,
    dto: VerifyEmailChangeDto,
    correlationId: string,
  ) {
    const normalized = dto.email.trim().toLowerCase();
    const savedOtp = await this.redis.get(
      'student:contact-otp:email',
      `${userId}:${normalized}`,
    );
    if (!savedOtp) {
      throw new AppException(
        'Verification code has expired. Please request a new one.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }
    if (savedOtp !== dto.otp.trim()) {
      throw new AppException('Invalid verification code.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { email: normalized, emailVerifiedAt: new Date() },
    });
    await this.redis.del(
      'student:contact-otp:email',
      `${userId}:${normalized}`,
    );
    const profile = await this.getStudentProfileByUserId(userId);
    await this.recalculateProfileCompletion(profile.id);
    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: 'STUDENT_EMAIL_UPDATED',
      targetEntity: 'User',
      targetRecordId: userId,
      correlationId,
    });
    return this.getMyProfile(userId);
  }

  async getOrAssignCounselor(studentUserId: string) {
    const formatAssignment = (assignment: {
      assignedAt: Date;
      counselor: {
        id: string;
        email: string | null;
        mobileNumber: string | null;
        userProfile: {
          fullName: string;
          profileImageUrl?: string | null;
        } | null;
      };
    }) => ({
      counselorUserId: assignment.counselor.id,
      fullName: assignment.counselor.userProfile?.fullName ?? 'Counselor',
      profileImageUrl:
        assignment.counselor.userProfile?.profileImageUrl ?? null,
      email: assignment.counselor.email,
      mobileNumber: assignment.counselor.mobileNumber,
      assignedAt: assignment.assignedAt,
    });

    // 1. Return existing permanent assignment if already matched
    const existing = await this.prisma.counselorAssignment.findUnique({
      where: { studentUserId },
      include: {
        counselor: {
          select: {
            id: true,
            email: true,
            mobileNumber: true,
            accountStatus: true,
            deletedAt: true,
            userProfile: { select: { fullName: true, profileImageUrl: true } },
          },
        },
      },
    });

    if (
      existing &&
      !existing.counselor.deletedAt &&
      existing.counselor.accountStatus === 'ACTIVE'
    ) {
      return formatAssignment(existing);
    }

    // 2. Fetch all active counselors with their current assigned student counts
    const activeCounselors = await this.prisma.user.findMany({
      where: {
        role: { code: 'COUNSELOR' },
        accountStatus: 'ACTIVE',
        deletedAt: null,
      },
      select: {
        id: true,
        email: true,
        mobileNumber: true,
        userProfile: { select: { fullName: true } },
        _count: {
          select: {
            assignedStudents: true,
          },
        },
      },
    });

    if (activeCounselors.length === 0) {
      // If previously assigned to an inactive counselor, still return that record; otherwise null
      return existing ? formatAssignment(existing) : null;
    }

    // 3. Pick randomly from the least-loaded active counselors so different users get different counselors
    const minAssigned = Math.min(
      ...activeCounselors.map((c) => c._count.assignedStudents),
    );
    const leastLoadedPool = activeCounselors.filter(
      (c) => c._count.assignedStudents === minAssigned,
    );
    const chosen =
      leastLoadedPool[Math.floor(Math.random() * leastLoadedPool.length)];

    try {
      const created = existing
        ? await this.prisma.counselorAssignment.update({
            where: { studentUserId },
            data: {
              counselorUserId: chosen.id,
              assignedAt: new Date(),
            },
            include: {
              counselor: {
                select: {
                  id: true,
                  email: true,
                  mobileNumber: true,
                  userProfile: { select: { fullName: true } },
                },
              },
            },
          })
        : await this.prisma.counselorAssignment.create({
            data: {
              studentUserId,
              counselorUserId: chosen.id,
            },
            include: {
              counselor: {
                select: {
                  id: true,
                  email: true,
                  mobileNumber: true,
                  userProfile: { select: { fullName: true } },
                },
              },
            },
          });

      return formatAssignment(created);
    } catch (err) {
      // Handle concurrent first-load race condition safely by reading the winner
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        const raced = await this.prisma.counselorAssignment.findUnique({
          where: { studentUserId },
          include: {
            counselor: {
              select: {
                id: true,
                email: true,
                mobileNumber: true,
                userProfile: { select: { fullName: true } },
              },
            },
          },
        });
        return raced ? formatAssignment(raced) : null;
      }
      throw err;
    }
  }

  async getMyMessages(studentUserId: string) {
    const counselor = await this.getOrAssignCounselor(studentUserId);
    if (!counselor) {
      return { counselor: null, quota: null, messages: [], callSessions: [] };
    }

    const [assignment, isOnline, quota] = await Promise.all([
      this.prisma.counselorAssignment.findUnique({
        where: { studentUserId },
        select: {
          id: true,
          messages: {
            where: { deletedForStudent: false },
            orderBy: { createdAt: 'asc' },
            select: MESSAGE_RECORD_SELECT,
          },
          callSessions: {
            orderBy: { initiatedAt: 'asc' },
            select: {
              id: true,
              callerUserId: true,
              receiverUserId: true,
              callType: true,
              status: true,
              initiatedAt: true,
              connectedAt: true,
              endedAt: true,
              durationSeconds: true,
              endedByUserId: true,
              terminationReason: true,
            },
          },
        },
      }),
      this.messagesGateway.isParticipantOnline(counselor.counselorUserId),
      this.quotaService.getQuotaForStudent(studentUserId),
    ]);

    if (assignment?.id) {
      await this.prisma.counselorMessage.updateMany({
        where: {
          assignmentId: assignment.id,
          senderUserId: { not: studentUserId },
          readAt: null,
        },
        data: { readAt: new Date() },
      });
    }

    return {
      counselor: {
        ...counselor,
        isOnline,
      },
      quota,
      messages: (assignment?.messages ?? []).map((m) =>
        this.counselorMessaging.toMessageDto(m, studentUserId),
      ),
      callSessions: (assignment?.callSessions ?? []).map((c) => ({
        id: c.id,
        callerUserId: c.callerUserId,
        receiverUserId: c.receiverUserId,
        isOutgoing: c.callerUserId === studentUserId,
        callType: c.callType,
        status: c.status,
        initiatedAt: c.initiatedAt,
        connectedAt: c.connectedAt,
        endedAt: c.endedAt,
        durationSeconds: c.durationSeconds,
        terminationReason: c.terminationReason,
      })),
    };
  }

  async sendMyMessage(
    studentUserId: string,
    bodyText: string,
    options?: {
      replyToMessageId?: string;
      file?: Express.Multer.File;
    },
  ) {
    const body = bodyText.trim();
    const file = options?.file;
    if (!body && !file) {
      throw new AppException('Message or attachment cannot be empty', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    const counselor = await this.getOrAssignCounselor(studentUserId);
    if (!counselor) {
      throw new AppException('No assigned counselor available to message', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    const assignment = await this.prisma.counselorAssignment.findUnique({
      where: { studentUserId },
      select: { id: true },
    });

    if (!assignment) {
      throw new AppException('Counselor assignment not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const replyToMessageId = await this.counselorMessaging.validateReplyTarget(
      assignment.id,
      options?.replyToMessageId,
    );

    const created = await this.prisma.counselorMessage.create({
      data: {
        assignmentId: assignment.id,
        senderUserId: studentUserId,
        body,
        replyToMessageId,
        ...(file
          ? {
              attachmentName: file.originalname || 'attachment',
              attachmentMimeType: file.mimetype || 'application/octet-stream',
              attachmentSizeBytes: BigInt(file.size ?? 0),
              attachmentStorageKey: file.filename,
            }
          : {}),
      },
      select: MESSAGE_RECORD_SELECT,
    });

    const dto = this.counselorMessaging.toMessageDto(created, studentUserId);

    this.messagesGateway.emitNewMessage(counselor.counselorUserId, {
      id: dto.id,
      senderUserId: dto.senderUserId,
      body: dto.body,
      createdAt: dto.createdAt,
      studentUserId,
      replyTo: dto.replyTo,
      attachment: dto.attachment,
      isDeletedForEveryone: dto.isDeletedForEveryone,
    });

    return dto;
  }

  async deleteMyMessage(
    studentUserId: string,
    messageId: string,
    scope: 'me' | 'everyone',
  ) {
    const assignment = await this.prisma.counselorAssignment.findUnique({
      where: { studentUserId },
      select: { id: true, counselorUserId: true },
    });
    if (!assignment) {
      throw new AppException('Counselor assignment not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return this.counselorMessaging.deleteMessage({
      assignmentId: assignment.id,
      messageId,
      requesterUserId: studentUserId,
      requesterRole: 'STUDENT',
      scope,
      studentUserId,
      counselorUserId: assignment.counselorUserId,
    });
  }

  async getMyMessageAttachment(studentUserId: string, messageId: string) {
    const assignment = await this.prisma.counselorAssignment.findUnique({
      where: { studentUserId },
      select: { id: true },
    });
    if (!assignment) {
      throw new AppException('Counselor assignment not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return this.counselorMessaging.getAttachmentFile({
      assignmentId: assignment.id,
      messageId,
      requesterRole: 'STUDENT',
    });
  }

  async markMyMessagesRead(studentUserId: string) {
    const assignment = await this.prisma.counselorAssignment.findUnique({
      where: { studentUserId },
      select: { id: true },
    });
    if (!assignment) {
      return { marked: 0 };
    }
    const res = await this.prisma.counselorMessage.updateMany({
      where: {
        assignmentId: assignment.id,
        senderUserId: { not: studentUserId },
        readAt: null,
      },
      data: { readAt: new Date() },
    });
    return { marked: res.count };
  }

  async getMyUnreadMessagesCount(studentUserId: string) {
    const unreadCount = await this.prisma.counselorMessage.count({
      where: {
        assignment: { studentUserId },
        senderUserId: { not: studentUserId },
        readAt: null,
        deletedForStudent: false,
        deletedForEveryoneAt: null,
      },
    });
    return { unreadCount };
  }
}
