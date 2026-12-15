import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class DiscoverSingleProgrammeDto {
  @ApiProperty({ example: 'B.Tech Artificial Intelligence and Data Science' })
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  programmeName!: string;

  @ApiProperty({ example: 'India' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  country!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  educationLevelId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  streamId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  qualificationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  disciplineId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(512)
  officialUrl?: string;
}

export class BulkDiscoverProgrammesDto {
  @ApiProperty({ example: 'India' })
  @IsString()
  @MinLength(2)
  country!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  educationLevelId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  streamId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  disciplineId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  qualificationId?: string;

  @ApiProperty({ example: 'COMPLETE' })
  @IsString()
  extractionMode!: string;

  @ApiProperty({ example: 'AUTO_DISCOVERY' })
  @IsString()
  sourceMethod!: string;

  @ApiPropertyOptional({ example: 'ACAD-UG-ENGINEERING-2026-0001' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  batchCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(512)
  sourceUrl?: string;
}

export class ClassifyProgrammeDto {
  @ApiProperty({ example: 'Bachelor of Technology in AI and Data Science' })
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  programmeName!: string;
}

export class ResolveDuplicateProgrammesDto {
  @ApiProperty()
  @IsUUID()
  canonicalProgrammeId!: string;

  @ApiProperty()
  @IsUUID()
  duplicateProgrammeId!: string;

  @ApiProperty({ example: 'MERGE_ALIAS' })
  @IsString()
  action!: 'MERGE_ALIAS' | 'MARK_DISTINCT' | 'REJECT';
}

export class ResolveOfferingMappingDto {
  @ApiProperty()
  @IsUUID()
  offeringId!: string;

  @ApiProperty()
  @IsUUID()
  programmeId!: string;
}

export class ResolveOfferingMappingsDto {
  @ApiProperty({ type: [ResolveOfferingMappingDto] })
  @IsArray()
  mappings!: ResolveOfferingMappingDto[];
}
