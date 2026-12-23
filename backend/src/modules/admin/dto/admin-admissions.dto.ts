import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common';

export class AdminListAdmissionsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  academicSessionId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  examinationId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  quotaId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  reservationCategoryId?: string;
}

export class CreateAdmissionAuthorityDto {
  @ApiProperty({ example: 'MCC' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  code!: string;

  @ApiProperty({ example: 'Medical Counselling Committee' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name!: string;

  @ApiPropertyOptional({ example: 'MCC' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  shortName?: string;

  @ApiProperty({ example: 'CENTRAL' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  authorityScope!: string;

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

export class UpdateAdmissionAuthorityDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' ? null : value))
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(64)
  shortName?: string | null;

  @ApiPropertyOptional({ example: 'CENTRAL' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  authorityScope?: string;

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

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' ? null : value))
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(512)
  websiteUrl?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateAdmissionCycleDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  academicSessionId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  authorityId!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  stateId?: string;

  @ApiProperty({ example: 'MCC_UG_2026' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  cycleCode!: string;

  @ApiProperty({ example: 'MCC NEET UG Counselling 2026' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(192)
  cycleName!: string;
}

export class UpdateAdmissionCycleDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(192)
  cycleName?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  academicSessionId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  authorityId?: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' ? null : value))
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  stateId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export const SUPPORTED_CUTOFF_TYPES = [
  'ALL_INDIA_RANK',
  'STATE_RANK',
  'SCORE',
  'PERCENTAGE',
] as const;

export class CreateCutoffDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  offeringId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  academicSessionId!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === '' ? undefined : value,
  )
  @IsUUID()
  examinationId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === '' ? undefined : value,
  )
  @IsUUID()
  counsellingRoundId?: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  quotaId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  reservationCategoryId!: string;

  @ApiProperty({ enum: SUPPORTED_CUTOFF_TYPES, example: 'ALL_INDIA_RANK' })
  @IsString()
  @IsIn(SUPPORTED_CUTOFF_TYPES)
  cutoffType!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) =>
    value !== undefined && value !== '' ? Number(value) : undefined,
  )
  @IsInt()
  @Min(1)
  openingRank?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) =>
    value !== undefined && value !== '' ? Number(value) : undefined,
  )
  @IsInt()
  @Min(1)
  closingRank?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) =>
    value !== undefined && value !== '' ? Number(value) : undefined,
  )
  @IsNumber()
  @Min(0)
  openingScore?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) =>
    value !== undefined && value !== '' ? Number(value) : undefined,
  )
  @IsNumber()
  @Min(0)
  closingScore?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) =>
    value !== undefined && value !== '' ? Number(value) : undefined,
  )
  @IsNumber()
  @Min(0)
  @Max(100)
  cutoffPercentage?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(512)
  sourceUrl?: string;
}

export class CreateSeatMatrixDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  admissionCycleId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  offeringId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  academicSessionId!: string;

  @ApiProperty({ example: 150 })
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  totalApprovedSeats!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  intakeNotes?: string;
}

export class UpdateCutoffDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  offeringId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  academicSessionId?: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' ? null : value))
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  examinationId?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' ? null : value))
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  counsellingRoundId?: string | null;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  quotaId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  reservationCategoryId?: string;

  @ApiPropertyOptional({ enum: SUPPORTED_CUTOFF_TYPES })
  @IsOptional()
  @IsString()
  @IsIn(SUPPORTED_CUTOFF_TYPES)
  cutoffType?: string;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(({ value }) =>
    value === '' || value === null ? null : Number(value),
  )
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(1)
  openingRank?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(({ value }) =>
    value === '' || value === null ? null : Number(value),
  )
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(1)
  closingRank?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(({ value }) =>
    value === '' || value === null ? null : Number(value),
  )
  @ValidateIf((_, value) => value !== null)
  @IsNumber()
  @Min(0)
  openingScore?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(({ value }) =>
    value === '' || value === null ? null : Number(value),
  )
  @ValidateIf((_, value) => value !== null)
  @IsNumber()
  @Min(0)
  closingScore?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(({ value }) =>
    value === '' || value === null ? null : Number(value),
  )
  @ValidateIf((_, value) => value !== null)
  @IsNumber()
  @Min(0)
  @Max(100)
  cutoffPercentage?: number | null;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' ? null : value))
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(512)
  sourceUrl?: string | null;
}

export class UpdateSeatMatrixDto {
  @ApiPropertyOptional({ example: 150 })
  @IsOptional()
  @Transform(({ value }) =>
    value !== undefined && value !== '' ? Number(value) : undefined,
  )
  @IsInt()
  @Min(1)
  totalApprovedSeats?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  intakeNotes?: string;
}

export class CreateFeeStructureDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  offeringId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  academicSessionId!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  quotaId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  reservationCategoryId?: string;

  @ApiProperty({ example: 200000 })
  @Transform(({ value }) => Number(value))
  @Min(0)
  totalAnnualAmount!: number;

  @ApiPropertyOptional({ example: 800000 })
  @IsOptional()
  @Transform(({ value }) =>
    value !== undefined && value !== '' ? Number(value) : undefined,
  )
  @Min(0)
  totalProgrammeAmount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateFeeStructureDto {
  @ApiPropertyOptional({ example: 225000 })
  @IsOptional()
  @Transform(({ value }) =>
    value !== undefined && value !== '' ? Number(value) : undefined,
  )
  @Min(0)
  totalAnnualAmount?: number;

  @ApiPropertyOptional({ example: 900000 })
  @IsOptional()
  @Transform(({ value }) =>
    value !== undefined && value !== '' ? Number(value) : undefined,
  )
  @Min(0)
  totalProgrammeAmount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
