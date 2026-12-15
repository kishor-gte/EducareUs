import { IsOptional, IsString } from 'class-validator';

export class DiscoverAdmissionDto {
  @IsString()
  examinationName!: string;

  @IsString()
  academicYear!: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  importType?: string;

  @IsOptional()
  @IsString()
  officialUrl?: string;
}

export class AnalyzeAdmissionTrendsDto {
  @IsOptional()
  @IsString()
  examinationId?: string;

  @IsOptional()
  @IsString()
  academicSessionId?: string;
}
