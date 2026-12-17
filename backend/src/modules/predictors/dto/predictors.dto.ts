import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  SUPPORTED_PROGRAMME_CODES,
  type SupportedProgrammeCode,
} from '../predictors.constants';

export class PredictorAcademicDetailsDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  class12Percentage?: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  class12Board?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  class12Stream?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  subjectsStudied?: string[];

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  pcmPercentage?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  pcbPercentage?: number;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  graduationQualification?: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  graduationSpecialization?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  graduationPercentage?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(10)
  graduationCgpa?: number;

  @IsOptional()
  @IsBoolean()
  hasMathematicsEligibility?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(240)
  workExperienceMonths?: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  gatePaper?: string;
}

export class PredictorPreferencesDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  domicileStateCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  domicileStateName?: string;

  @IsOptional()
  @IsIn(['ALL_INDIA', 'STATES', 'DISTRICTS', 'NO_PREFERENCE'])
  locationScope?: 'ALL_INDIA' | 'STATES' | 'DISTRICTS' | 'NO_PREFERENCE';

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredStates?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredDistrictsOrCities?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  institutionTypes?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  ownershipTypes?: string[];

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100000000)
  maxAnnualTuitionFee?: number;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  preferredSpecialization?: string;

  @IsOptional()
  @IsBoolean()
  willingToRelocate?: boolean;

  @IsOptional()
  @IsIn(['HOME_STATE', 'OTHER_STATE', 'ALL_INDIA'])
  stateEligibilityType?: 'HOME_STATE' | 'OTHER_STATE' | 'ALL_INDIA';
}

export class CreatePredictionDto {
  @IsIn(SUPPORTED_PROGRAMME_CODES, {
    message: 'Selected programme is not supported by the College Predictor.',
  })
  programmeCode!: SupportedProgrammeCode;

  @IsInt()
  @Min(2020)
  @Max(2030)
  admissionYear!: number;

  @IsString()
  @MaxLength(64)
  examinationCode!: string;

  @IsInt()
  @Min(2018)
  @Max(2030)
  examinationYear!: number;

  @IsOptional()
  @IsNumber()
  score?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxScore?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5000000)
  allIndiaRank?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5000000)
  stateRank?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5000000)
  categoryRank?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  percentile?: number;

  @IsString()
  @MaxLength(64)
  category!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  subcategory?: string;

  @IsOptional()
  @IsBoolean()
  pwdReservation?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  counsellingAuthority?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  quota?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  counsellingRound?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => PredictorAcademicDetailsDto)
  academicDetails?: PredictorAcademicDetailsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => PredictorPreferencesDto)
  preferences?: PredictorPreferencesDto;

  @IsOptional()
  @IsObject()
  customFields?: Record<string, string | number | boolean>;
}

export class PredictorFieldOptionDto {
  @IsString()
  @MaxLength(64)
  value!: string;

  @IsString()
  @MaxLength(128)
  label!: string;
}

export class CreatePredictorFieldDto {
  @IsString()
  @MaxLength(64)
  @Matches(/^[a-z][a-z0-9_]*$/, {
    message:
      'fieldKey must start with a lowercase letter and contain only lowercase letters, numbers, and underscores.',
  })
  fieldKey!: string;

  @IsString()
  @MaxLength(128)
  label!: string;

  @IsIn(['TEXT', 'NUMBER', 'SELECT', 'BOOLEAN'])
  fieldType!: 'TEXT' | 'NUMBER' | 'SELECT' | 'BOOLEAN';

  @IsIn(['ACADEMIC_EXAM', 'PREFERENCES'])
  section!: 'ACADEMIC_EXAM' | 'PREFERENCES';

  @IsOptional()
  @IsArray()
  @IsIn(SUPPORTED_PROGRAMME_CODES, { each: true })
  programmeCodes?: SupportedProgrammeCode[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  examinationCodes?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(192)
  placeholder?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  helpText?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PredictorFieldOptionDto)
  options?: PredictorFieldOptionDto[];

  @IsOptional()
  @IsNumber()
  minValue?: number;

  @IsOptional()
  @IsNumber()
  maxValue?: number;

  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10000)
  sortOrder?: number;
}

export class UpdatePredictorFieldDto {
  @IsOptional()
  @IsString()
  @MaxLength(128)
  label?: string;

  @IsOptional()
  @IsIn(['TEXT', 'NUMBER', 'SELECT', 'BOOLEAN'])
  fieldType?: 'TEXT' | 'NUMBER' | 'SELECT' | 'BOOLEAN';

  @IsOptional()
  @IsIn(['ACADEMIC_EXAM', 'PREFERENCES'])
  section?: 'ACADEMIC_EXAM' | 'PREFERENCES';

  @IsOptional()
  @IsArray()
  @IsIn(SUPPORTED_PROGRAMME_CODES, { each: true })
  programmeCodes?: SupportedProgrammeCode[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  examinationCodes?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(192)
  placeholder?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  helpText?: string | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PredictorFieldOptionDto)
  options?: PredictorFieldOptionDto[];

  @IsOptional()
  @IsNumber()
  minValue?: number | null;

  @IsOptional()
  @IsNumber()
  maxValue?: number | null;

  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10000)
  sortOrder?: number;
}

export class GetFiltersQueryDto {
  @IsIn(SUPPORTED_PROGRAMME_CODES)
  programmeCode!: SupportedProgrammeCode;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  examinationCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  counsellingAuthority?: string;
}

export class SavePredictedCollegeDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class ReviewPredictorSourceDto {
  @IsIn(['VERIFIED_BY_ADMIN', 'REJECTED'])
  status!: 'VERIFIED_BY_ADMIN' | 'REJECTED';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @IsOptional()
  @IsUUID()
  institutionId?: string;
}

export class ListPredictorHistoryQueryDto {
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 15;
}
