import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { CareerActionTaskStatus } from '../../../generated/prisma/client';

export class ListCareersQueryDto {
  @ApiPropertyOptional({
    description: 'Search query or natural language interest',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  streamId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  educationLevelId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  entryQualificationLevelId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  skillId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  sector?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 12;
}

export class CompareCareersDto {
  @ApiProperty({ type: [String], minItems: 2, maxItems: 3 })
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(3)
  @IsString({ each: true })
  @MinLength(2, { each: true })
  @MaxLength(160, { each: true })
  careerSlugs!: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  careerTitles?: string[];

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  includeAiSummary?: boolean = true;
}

export class CareerAiGuidanceDto {
  @ApiProperty({ description: 'Natural-language career or education question' })
  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  question!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  conversationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(160)
  careerSlug?: string;
}

export class CareerRecommendationsDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  forceRegenerate?: boolean = false;
}

export class CareerAssessmentDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @IsString({ each: true })
  interests!: string[];

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @IsString({ each: true })
  preferredSubjects!: string[];

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @IsString({ each: true })
  strengths!: string[];

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @IsString({ each: true })
  preferredActivities!: string[];

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  workStyle!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  educationGoal!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  additionalNotes?: string;
}

export class CareerRoadmapDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  careerSlug!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  careerTitle!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  currentStage?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  preferredStream?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  save?: boolean = true;
}

export class SaveCareerDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  careerSlug!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  careerTitle!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(128)
  categoryName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  snapshotJson?: Record<string, unknown>;
}

export class ActionTaskInputDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(220)
  title!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(64)
  category!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  targetDate?: string;
}

export class CreateActionPlanDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  roadmapId?: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  careerSlug!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  title!: string;

  @ApiProperty({ type: [ActionTaskInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => ActionTaskInputDto)
  tasks!: ActionTaskInputDto[];
}

export class UpdateActionTaskDto {
  @ApiPropertyOptional({ enum: CareerActionTaskStatus })
  @IsOptional()
  @IsEnum(CareerActionTaskStatus)
  status?: CareerActionTaskStatus;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsDateString()
  targetDate?: string | null;
}

export class RequestCounselorGuidanceDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  careerSlug!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  careerTitle!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  shareRoadmapId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  shareRecommendationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  message?: string;

  @ApiProperty()
  @IsBoolean()
  consentConfirmed!: boolean;
}
