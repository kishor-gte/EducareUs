import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common';
import { BatchStatus } from '../../../generated/prisma/client';

export class AdminListImportsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  dataSourceId?: string;

  @ApiPropertyOptional({ enum: BatchStatus })
  @IsOptional()
  @IsEnum(BatchStatus)
  status?: BatchStatus;
}

export class CreateDataSourceDto {
  @ApiProperty({ example: 'MCC_COUNSELLING' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  code!: string;

  @ApiProperty({ example: 'Medical Counselling Committee Official Portal' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name!: string;

  @ApiPropertyOptional({ example: 'MCC' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  shortName?: string;

  @ApiProperty({ example: 'Directorate General of Health Services (DGHS)' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  organisationName!: string;

  @ApiProperty({ example: 'COUNSELLING_AUTHORITY' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  sourceCategory!: string;

  @ApiPropertyOptional({ example: 'mcc.nic.in' })
  @IsOptional()
  @IsString()
  @MaxLength(192)
  officialDomain?: string;

  @ApiPropertyOptional({ example: 'https://mcc.nic.in' })
  @IsOptional()
  @IsString()
  @MaxLength(512)
  officialUrl?: string;

  @ApiProperty({ example: 'NATIONAL' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  jurisdictionScope!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  stateId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isOfficial?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateDataSourceDto {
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
  officialUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateImportBatchDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  dataSourceId!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  academicSessionId?: string;

  @ApiPropertyOptional({ example: 'MCC-UG-2026-R1' })
  @IsOptional()
  @IsString()
  @MaxLength(96)
  batchCode?: string;

  @ApiPropertyOptional({ example: 250 })
  @IsOptional()
  @Transform(({ value }) =>
    value !== undefined && value !== '' ? Number(value) : 0,
  )
  @IsInt()
  @Min(0)
  totalRows?: number;
}

export class UpdateImportBatchDto {
  @ApiPropertyOptional({ enum: BatchStatus })
  @IsOptional()
  @IsEnum(BatchStatus)
  status?: BatchStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) =>
    value !== undefined && value !== '' ? Number(value) : undefined,
  )
  @IsInt()
  @Min(0)
  processedRows?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) =>
    value !== undefined && value !== '' ? Number(value) : undefined,
  )
  @IsInt()
  @Min(0)
  succeededRows?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) =>
    value !== undefined && value !== '' ? Number(value) : undefined,
  )
  @IsInt()
  @Min(0)
  failedRows?: number;
}
