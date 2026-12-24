import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common';
import {
  PublicationStatus,
  VerificationStatus,
} from '../../../generated/prisma/client';

export class AdminListExaminationsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  authorityId?: string;

  @ApiPropertyOptional({ enum: VerificationStatus })
  @IsOptional()
  @IsEnum(VerificationStatus)
  verificationStatus?: VerificationStatus;
}

export class CreateExaminationDto {
  @ApiProperty({ example: 'NEET_UG' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  code!: string;

  @ApiProperty({ example: 'National Eligibility cum Entrance Test (UG)' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name!: string;

  @ApiPropertyOptional({ example: 'NEET UG' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  shortName?: string;

  @ApiProperty({ example: 'ADMISSION_ENTRANCE' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  examPurpose!: string;

  @ApiProperty({ example: 'NATIONAL' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  scopeLevel!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  countryId!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  stateId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateExaminationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  shortName?: string;

  @ApiPropertyOptional({ example: 'ADMISSION_ENTRANCE' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  examPurpose?: string;

  @ApiPropertyOptional({ example: 'NATIONAL' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  scopeLevel?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  countryId?: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' ? null : value))
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  stateId?: string | null;

  @ApiPropertyOptional({ enum: VerificationStatus })
  @IsOptional()
  @IsEnum(VerificationStatus)
  verificationStatus?: VerificationStatus;

  @ApiPropertyOptional({ enum: PublicationStatus })
  @IsOptional()
  @IsEnum(PublicationStatus)
  publicationStatus?: PublicationStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;
}

export class CreateExamAuthorityDto {
  @ApiProperty({ example: 'NTA' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  code!: string;

  @ApiProperty({ example: 'National Testing Agency' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name!: string;

  @ApiPropertyOptional({ example: 'NTA' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  shortName?: string;

  @ApiProperty({ example: 'NATIONAL' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  scope!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  countryId!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  stateId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(512)
  websiteUrl?: string;
}

export class UpdateExamAuthorityDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  shortName?: string;

  @ApiPropertyOptional({ example: 'NATIONAL' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  scope?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  countryId?: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' ? null : value))
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  stateId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(512)
  websiteUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateExamScheduleDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  academicSessionId!: string;

  @ApiProperty({ example: 'REGISTRATION' })
  @IsString()
  @IsNotEmpty()
  @IsIn([
    'REGISTRATION',
    'APPLICATION_DEADLINE',
    'ADMIT_CARD',
    'EXAMINATION',
    'EXAM_DATE',
    'RESULT',
    'COUNSELLING',
  ])
  eventType!: string;

  @ApiProperty({ example: 'Online Application Window' })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(192)
  eventName!: string;

  @ApiProperty({ example: '2026-02-01' })
  @IsDateString()
  @IsNotEmpty()
  startDate!: string;

  @ApiProperty({ example: '2026-02-28' })
  @IsDateString()
  @IsNotEmpty()
  endDate!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isTentative?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
