import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common';

export enum ImportTypeEnum {
  HISTORICAL_CUTOFFS = 'HISTORICAL_CUTOFFS',
  SEAT_MATRICES = 'SEAT_MATRICES',
  EXAMINATION_SCHEDULES = 'EXAMINATION_SCHEDULES',
}

export class DiscoverSourcesDto {
  @ApiProperty({ enum: ImportTypeEnum })
  @IsEnum(ImportTypeEnum)
  importType!: ImportTypeEnum;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  examinationId?: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  academicSessionId!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  stateId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(64)
  counsellingRound?: string;
}

export class ValidateManualUrlDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(1024)
  url!: string;
}

export class SelectedSourceInputDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  authorityName?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sourceUrl?: string | null;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  documentType!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  academicYear?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  counsellingRound?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  publicationDate?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  verificationStatus?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  dataSourceId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  storagePath?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  checksumSha256?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  mimeType?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  fileSizeBytes?: number | null;
}

export class CreateAiImportBatchDto {
  @ApiProperty({ enum: ImportTypeEnum })
  @IsEnum(ImportTypeEnum)
  importType!: ImportTypeEnum;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  dataSourceId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  examinationId?: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  academicSessionId!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  stateId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  counsellingRound?: string;

  @ApiProperty({ enum: ['AI_DISCOVERY', 'MANUAL_URL', 'FILE_UPLOAD'] })
  @IsEnum(['AI_DISCOVERY', 'MANUAL_URL', 'FILE_UPLOAD'])
  sourceMethod!: 'AI_DISCOVERY' | 'MANUAL_URL' | 'FILE_UPLOAD';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(96)
  batchCode?: string;

  @ApiProperty({ type: [SelectedSourceInputDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SelectedSourceInputDto)
  sources!: SelectedSourceInputDto[];
}

export class ListBatchRecordsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  validationStatus?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reviewStatus?: string;
}

export class UpdateStagingRecordDto {
  @ApiProperty()
  @IsObject()
  normalizedPayload!: Record<string, unknown>;
}

export class ResolveMappingDto {
  @ApiProperty({ enum: ['INSTITUTION', 'PROGRAMME'] })
  @IsEnum(['INSTITUTION', 'PROGRAMME'])
  entityType!: 'INSTITUTION' | 'PROGRAMME';

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  aliasText!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  targetId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  saveAlias?: boolean;
}

export class ApproveRecordsDto {
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  recordIds?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  approveAllValid?: boolean;
}

export class RejectRecordsDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  recordIds!: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class PublishBatchDto {
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  recordIds?: string[];
}
