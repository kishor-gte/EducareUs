import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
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

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateCutoffDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  offeringId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  academicSessionId!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  examinationId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  counsellingRoundId?: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  quotaId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  reservationCategoryId!: string;

  @ApiProperty({ example: 'ALL_INDIA_RANK' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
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
  @IsString()
  @MaxLength(512)
  sourceUrl?: string;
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
