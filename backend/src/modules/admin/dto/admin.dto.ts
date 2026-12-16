import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import {
  AccountStatus,
  AuditOutcome,
  DeletionRequestStatus,
  ProfileCompletionLevel,
  SecurityEventSeverity,
  VerificationStatus,
} from '../../../generated/prisma/client';
import { UpdateStudentExaminationDto } from '../../students/dto/students.dto';

export enum StudentVerificationFilter {
  VERIFIED = 'VERIFIED',
  MOBILE_VERIFIED = 'MOBILE_VERIFIED',
  EMAIL_VERIFIED = 'EMAIL_VERIFIED',
  UNVERIFIED = 'UNVERIFIED',
}

export enum DeletionReviewDecision {
  APPROVE = 'APPROVE',
  REJECT = 'REJECT',
  COMPLETE = 'COMPLETE',
}

export class UpdateAdminProfileDto {
  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  displayName?: string;

  @ApiPropertyOptional({ maxLength: 128 })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  designation?: string;

  @ApiPropertyOptional({ maxLength: 128 })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  department?: string;

  @ApiPropertyOptional({ maxLength: 512 })
  @IsOptional()
  @IsString()
  @MaxLength(512)
  notes?: string;

  @ApiPropertyOptional({ maxLength: 512 })
  @IsOptional()
  @IsUrl({ require_protocol: true, protocols: ['https', 'http'] })
  @MaxLength(512)
  profileImageUrl?: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  preferredLanguage?: string;
}

export class AdminListStudentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Search by full name, normalised email, or E.164 mobile',
  })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : undefined,
  )
  search?: string;

  @ApiPropertyOptional({ enum: AccountStatus })
  @IsOptional()
  @IsEnum(AccountStatus)
  accountStatus?: AccountStatus;

  @ApiPropertyOptional({ enum: StudentVerificationFilter })
  @IsOptional()
  @IsEnum(StudentVerificationFilter)
  verificationStatus?: StudentVerificationFilter;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  stateId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  educationLevelId?: string;

  @ApiPropertyOptional({ description: 'ISO 8601 start date/time' })
  @IsOptional()
  @IsDateString()
  registeredFrom?: string;

  @ApiPropertyOptional({ description: 'ISO 8601 end date/time' })
  @IsOptional()
  @IsDateString()
  registeredTo?: string;

  @ApiPropertyOptional({ enum: ProfileCompletionLevel })
  @IsOptional()
  @IsEnum(ProfileCompletionLevel)
  profileCompletionStatus?: ProfileCompletionLevel;

  @ApiPropertyOptional({
    enum: ['createdAt', 'lastLoginAt', 'accountStatus', 'completionPercentage'],
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'lastLoginAt', 'accountStatus', 'completionPercentage'])
  override sortBy?: string = 'createdAt';
}

export class SuspendStudentDto {
  @ApiProperty({ minLength: 5, maxLength: 512 })
  @IsString()
  @MinLength(5)
  @MaxLength(512)
  reason!: string;
}

export class ReactivateStudentDto {
  @ApiPropertyOptional({ maxLength: 512 })
  @IsOptional()
  @IsString()
  @MaxLength(512)
  reason?: string;
}

export class RevokeStudentSessionsDto {
  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string;
}

export class AdminAuditLogQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  actorId?: string;

  @ApiPropertyOptional({ maxLength: 96 })
  @IsOptional()
  @IsString()
  @MaxLength(96)
  action?: string;

  @ApiPropertyOptional({ maxLength: 96 })
  @IsOptional()
  @IsString()
  @MaxLength(96)
  targetEntity?: string;

  @ApiPropertyOptional({ enum: AuditOutcome })
  @IsOptional()
  @IsEnum(AuditOutcome)
  outcome?: AuditOutcome;

  @ApiPropertyOptional({
    enum: ['createdAt', 'action', 'outcome', 'targetEntity'],
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'action', 'outcome', 'targetEntity'])
  override sortBy?: string = 'createdAt';
}

export class AdminSecurityEventQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  userId?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  eventType?: string;

  @ApiPropertyOptional({ enum: SecurityEventSeverity })
  @IsOptional()
  @IsEnum(SecurityEventSeverity)
  severity?: SecurityEventSeverity;

  @ApiPropertyOptional({
    enum: ['createdAt', 'eventType', 'severity'],
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'eventType', 'severity'])
  override sortBy?: string = 'createdAt';
}

export class AdminDeletionRequestsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: DeletionRequestStatus })
  @IsOptional()
  @IsEnum(DeletionRequestStatus)
  status?: DeletionRequestStatus;

  @ApiPropertyOptional({
    enum: ['requestedAt', 'status'],
    default: 'requestedAt',
  })
  @IsOptional()
  @IsIn(['requestedAt', 'status'])
  override sortBy?: string = 'requestedAt';
}

export class ReviewDeletionRequestDto {
  @ApiProperty({ enum: DeletionReviewDecision })
  @IsEnum(DeletionReviewDecision)
  decision!: DeletionReviewDecision;

  @ApiPropertyOptional({ maxLength: 512 })
  @IsOptional()
  @IsString()
  @MaxLength(512)
  reviewNotes?: string;
}

export class AdminStudentLocationLookupsQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  stateId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  districtId?: string;
}

export class AdminUpdateStudentDto {
  @ApiPropertyOptional({ maxLength: 255, nullable: true })
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  email?: string | null;

  @ApiPropertyOptional({ maxLength: 20, nullable: true })
  @IsOptional()
  @IsString()
  @Matches(/^\+[1-9]\d{6,14}$/, {
    message: 'mobileNumber must be in E.164 format (e.g. +919876543210)',
  })
  @MaxLength(20)
  mobileNumber?: string | null;

  @ApiPropertyOptional({ enum: AccountStatus })
  @IsOptional()
  @IsEnum(AccountStatus)
  accountStatus?: AccountStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  mobileVerified?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  emailVerified?: boolean;

  @ApiPropertyOptional({ maxLength: 512, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(512)
  suspensionReason?: string | null;

  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  fullName?: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string | null;

  @ApiPropertyOptional({ maxLength: 32, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  gender?: string | null;

  @ApiPropertyOptional({ maxLength: 32, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  preferredLanguage?: string | null;

  @ApiPropertyOptional({ maxLength: 512, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(512)
  profileImageUrl?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  countryId?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  stateId?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  districtId?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  cityId?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  domicileStateId?: string | null;

  @ApiPropertyOptional({ maxLength: 12, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(12)
  postalCode?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  currentEducationLevelId?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  highestQualificationId?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  currentStreamId?: string | null;
}

export class AdminUpdateStudentExaminationDto extends PartialType(
  UpdateStudentExaminationDto,
) {
  @ApiPropertyOptional({ enum: VerificationStatus })
  @IsOptional()
  @IsEnum(VerificationStatus)
  verificationStatus?: VerificationStatus;
}
