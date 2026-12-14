import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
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
} from '../../../generated/prisma/client';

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
