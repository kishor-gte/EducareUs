import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class DiscoverSingleInstitutionDto {
  @ApiProperty({ example: 'RV College of Engineering' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  institutionName!: string;

  @ApiProperty()
  @IsUUID()
  countryId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  stateId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  districtId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  institutionTypeId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_protocol: true })
  officialWebsite?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  institutionCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  aisheCode?: string;
}

export class ExtractCompleteInstitutionDto {
  @ApiProperty({ example: 'RV College of Engineering' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  institutionName!: string;

  @ApiProperty({ example: 'https://www.rvce.edu.in' })
  @IsUrl({ require_protocol: true })
  sourceUrl!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  countryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  stateId?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  missingFieldsOnly?: string[];
}

export class SaveAiInstitutionDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(250)
  canonicalName!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  shortName?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  institutionCode?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  aisheCode?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1700)
  @Max(2100)
  establishedYear?: number | null;

  @ApiProperty()
  @IsUUID()
  countryId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  stateId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  districtId?: string | null;

  @ApiProperty()
  @IsUUID()
  institutionTypeId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  ownershipId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  universityId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  autonomyStatus?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_protocol: true })
  officialWebsite?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  officialEmail?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  admissionEmail?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  officialPhone?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  cityName?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  fullAddress?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  pincode?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  affiliatedUniversity?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(150)
  recognizingAuthority?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  accreditationBody?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  accreditationGrade?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  accreditationValidTo?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  sourceUrl?: string | null;

  @ApiPropertyOptional({ enum: ['DRAFT', 'VERIFIED', 'PUBLISHED'] })
  @IsOptional()
  @IsString()
  mode?: 'DRAFT' | 'VERIFIED' | 'PUBLISHED';
}

export class BulkDiscoverInstitutionsDto {
  @ApiProperty()
  @IsUUID()
  countryId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  stateId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  districtId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  institutionTypeId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  ownershipId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(30)
  academicYear?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_protocol: true })
  sourceUrl?: string;
}

export class DiscoverUniversitiesDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  universityName?: string;

  @ApiProperty()
  @IsUUID()
  countryId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  stateId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  universityType?: string;
}

export class SaveDiscoveredUniversityItemDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(250)
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  shortName?: string | null;

  @ApiProperty()
  @IsString()
  @MaxLength(60)
  universityCategory!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  aisheCode?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  ugcId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  establishedYear?: number | null;

  @ApiProperty()
  @IsUUID()
  countryId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  stateId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_protocol: true })
  websiteUrl?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sourceUrl?: string | null;
}

export class SaveDiscoveredUniversitiesDto {
  @ApiProperty({ type: [SaveDiscoveredUniversityItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SaveDiscoveredUniversityItemDto)
  universities!: SaveDiscoveredUniversityItemDto[];
}

export class DiscoverAffiliatedCollegesDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(30)
  academicYear?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  institutionTypeId?: string;
}

export class SaveAffiliatedCollegeItemDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(250)
  officialName!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  collegeCode?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  affiliationType?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_protocol: true })
  officialWebsite?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sourceUrl?: string | null;
}

export class SaveAffiliatedCollegesDto {
  @ApiProperty({ type: [SaveAffiliatedCollegeItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SaveAffiliatedCollegeItemDto)
  colleges!: SaveAffiliatedCollegeItemDto[];
}

export class SaveDiscoveredProgrammeItemDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(250)
  programmeName!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  programmeCode?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5000)
  sanctionedIntake?: number | null;
}

export class SaveDiscoveredProgrammesDto {
  @ApiProperty({ type: [SaveDiscoveredProgrammeItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SaveDiscoveredProgrammeItemDto)
  programmes!: SaveDiscoveredProgrammeItemDto[];
}

export class DiscoverBoardsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  boardName?: string;

  @ApiProperty()
  @IsUUID()
  countryId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  stateId?: string;
}

export class SaveDiscoveredBoardItemDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  code!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  shortName?: string | null;

  @ApiProperty()
  @IsString()
  @MaxLength(40)
  boardScope!: string;

  @ApiProperty()
  @IsUUID()
  countryId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  stateId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_protocol: true })
  websiteUrl?: string | null;
}

export class SaveDiscoveredBoardsDto {
  @ApiProperty({ type: [SaveDiscoveredBoardItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SaveDiscoveredBoardItemDto)
  boards!: SaveDiscoveredBoardItemDto[];
}

export class EnrichInstitutionDto {
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  fields?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl({ require_protocol: true })
  sourceUrl?: string;
}

export class ReviewChangeProposalDto {
  @ApiProperty({ enum: ['APPROVE', 'REJECT'] })
  @IsString()
  decision!: 'APPROVE' | 'REJECT';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reviewNotes?: string;
}

export class ResolveDuplicateGroupDto {
  @ApiProperty({ enum: ['MERGE', 'DISMISS'] })
  @IsString()
  action!: 'MERGE' | 'DISMISS';

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  primaryInstitutionId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  createAlias?: boolean;
}

export class InstitutionAiListQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;
}
