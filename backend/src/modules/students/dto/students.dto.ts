import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  AcademicRecordStatus,
  GradingScaleType,
  StudentExamQualificationStatus,
} from '../../../generated/prisma/client';

export class UpdateStudentProfileDto {
  @ApiPropertyOptional({ example: 'Aarav Sharma' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  fullName?: string;

  @ApiPropertyOptional({
    example: 'https://cdn.educareus.in/avatars/sample.png',
  })
  @IsOptional()
  @IsString()
  @MaxLength(512)
  profileImageUrl?: string;

  @ApiPropertyOptional({ example: '2007-05-14' })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @ApiPropertyOptional({ example: 'MALE' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  gender?: string;

  @ApiPropertyOptional({ example: 'en' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  preferredLanguage?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  countryId?: string;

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
  cityId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  domicileStateId?: string;

  @ApiPropertyOptional({ example: '560001' })
  @IsOptional()
  @IsString()
  @MaxLength(12)
  postalCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  currentEducationLevelId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  highestQualificationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  currentStreamId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  subDistrictId?: string;
}

export class SaveProfileDraftDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(7)
  lastStep?: number;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  noEntranceExamsYet?: boolean;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  noPreviousAcademicRecords?: boolean;

  @ApiPropertyOptional({
    description: 'Partial draft payload for student-only wizard fields',
  })
  @IsOptional()
  data?: Record<string, unknown>;
}

export class RequestMobileChangeDto {
  @ApiProperty({ example: '+919876543210' })
  @IsString()
  @MaxLength(20)
  mobileNumber!: string;
}

export class VerifyMobileChangeDto {
  @ApiProperty({ example: '+919876543210' })
  @IsString()
  @MaxLength(20)
  mobileNumber!: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @MaxLength(10)
  otp!: string;
}

export class RequestEmailChangeDto {
  @ApiProperty({ example: 'student@example.com' })
  @IsString()
  @MaxLength(160)
  email!: string;
}

export class VerifyEmailChangeDto {
  @ApiProperty({ example: 'student@example.com' })
  @IsString()
  @MaxLength(160)
  email!: string;

  @ApiProperty({ example: '123456' })
  @IsString()
  @MaxLength(10)
  otp!: string;
}

export class CreateStudentEducationDto {
  @ApiProperty({
    description: 'EducationLevel UUID from Phase 2 reference data',
  })
  @IsUUID()
  educationLevelId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  entryQualificationLevelId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  institutionId?: string;

  @ApiPropertyOptional({ example: 'National Public School, Bengaluru' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  customInstitutionName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  educationBoardId?: string;

  @ApiPropertyOptional({ example: 'CBSE' })
  @IsOptional()
  @IsString()
  @MaxLength(192)
  customBoardName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  universityId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  customUniversityName?: string;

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

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  programmeId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  specialisationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  subjectCombinationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  academicSessionId?: string;

  @ApiPropertyOptional({ example: 'Electrician (NCVT) / PUC Science PCMB' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  tradeOrCourseName?: string;

  @ApiPropertyOptional({ example: 2023 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1950)
  @Max(2100)
  startYear?: number;

  @ApiPropertyOptional({ example: 2025 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1950)
  @Max(2100)
  completionYear?: number;

  @ApiPropertyOptional({
    enum: AcademicRecordStatus,
    default: AcademicRecordStatus.COMPLETED,
  })
  @IsOptional()
  @IsEnum(AcademicRecordStatus)
  completionStatus?: AcademicRecordStatus;

  @ApiPropertyOptional({
    enum: GradingScaleType,
    default: GradingScaleType.PERCENTAGE,
  })
  @IsOptional()
  @IsEnum(GradingScaleType)
  gradingScale?: GradingScaleType;

  @ApiPropertyOptional({ example: 92.4 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  percentage?: number;

  @ApiPropertyOptional({ example: 9.1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(10)
  cgpa?: number;

  @ApiPropertyOptional({ example: 'A1' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  grade?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isHighestQualification?: boolean;
}

export class UpdateStudentEducationDto {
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
  institutionId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  customInstitutionName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  educationBoardId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(192)
  customBoardName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  universityId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  customUniversityName?: string;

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

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  programmeId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  specialisationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  subjectCombinationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  academicSessionId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  tradeOrCourseName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1950)
  @Max(2100)
  startYear?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1950)
  @Max(2100)
  completionYear?: number;

  @ApiPropertyOptional({ enum: AcademicRecordStatus })
  @IsOptional()
  @IsEnum(AcademicRecordStatus)
  completionStatus?: AcademicRecordStatus;

  @ApiPropertyOptional({ enum: GradingScaleType })
  @IsOptional()
  @IsEnum(GradingScaleType)
  gradingScale?: GradingScaleType;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  percentage?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(10)
  cgpa?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(32)
  grade?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isHighestQualification?: boolean;
}

export class UpsertStudentPreferencesDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  desiredEducationLevelId?: string;

  @ApiPropertyOptional({ example: 50000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  minAnnualBudget?: number;

  @ApiPropertyOptional({ example: 250000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  maxAnnualBudget?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  scholarshipInterest?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  hostelRequired?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(512)
  notes?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  preferredStreamIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  preferredDisciplineIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  preferredProgrammeIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  preferredQualificationIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  preferredBranchIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  preferredSpecialisationIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  preferredStateIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  preferredDistrictIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  preferredCityIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  preferredInstitutionIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  preferredInstitutionTypeIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  preferredOwnershipIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  preferredStudyModeIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  preferredAdmissionMethodIds?: string[];
}

export class CreateStudentExaminationDto {
  @ApiPropertyOptional({
    description:
      'Reference to populated Examination master table when available',
  })
  @IsOptional()
  @IsUUID()
  examinationId?: string;

  @ApiPropertyOptional({ example: 'JEE Main 2026' })
  @IsOptional()
  @IsString()
  @MaxLength(192)
  customExaminationName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  examinationCategoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  examinationSessionId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  academicSessionId?: string;

  @ApiPropertyOptional({ example: 2026 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1950)
  @Max(2100)
  academicYear?: number;

  @ApiPropertyOptional({ example: 245 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  score?: number;

  @ApiPropertyOptional({ example: 300 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  maxScore?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  scoreTypeId?: string;

  @ApiPropertyOptional({ example: 98.45 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(100)
  percentile?: number;

  @ApiPropertyOptional({ example: 14250 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  rank?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  rankTypeId?: string;

  @ApiPropertyOptional({
    enum: StudentExamQualificationStatus,
    default: StudentExamQualificationStatus.APPEARED,
  })
  @IsOptional()
  @IsEnum(StudentExamQualificationStatus)
  qualificationStatus?: StudentExamQualificationStatus;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  attemptNumber?: number;

  @ApiPropertyOptional({ example: '2026-04-08' })
  @IsOptional()
  @IsDateString()
  examDate?: string;
}

export class UpdateStudentExaminationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  examinationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(192)
  customExaminationName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  examinationCategoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  examinationSessionId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  academicSessionId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1950)
  @Max(2100)
  academicYear?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  score?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  maxScore?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  scoreTypeId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(100)
  percentile?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  rank?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  rankTypeId?: string;

  @ApiPropertyOptional({ enum: StudentExamQualificationStatus })
  @IsOptional()
  @IsEnum(StudentExamQualificationStatus)
  qualificationStatus?: StudentExamQualificationStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  attemptNumber?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  examDate?: string;
}

export class UpdateStudentSettingsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  emailNotifications?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  smsNotifications?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  securityAlerts?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  marketingOptIn?: boolean;

  @ApiPropertyOptional({ example: 'en' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  preferredLanguage?: string;

  @ApiPropertyOptional({ example: 'Asia/Kolkata' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;
}
