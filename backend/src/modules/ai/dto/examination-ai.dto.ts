import { IsOptional, IsString, IsInt, Min, Max } from 'class-validator';

export class DiscoverExaminationDto {
  @IsString()
  examinationName!: string;

  @IsString()
  country!: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  academicYear?: string;

  @IsOptional()
  @IsString()
  officialUrl?: string;
}

export class BulkDiscoverExaminationsDto {
  @IsString()
  country!: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  categoryName?: string;

  @IsOptional()
  @IsString()
  academicYear?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(25)
  maxCount?: number;
}
