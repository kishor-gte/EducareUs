import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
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
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  ScholarshipClaimStatus,
  ScholarshipDifficultyLevel,
  ScholarshipExamStatus,
  ScholarshipLeaderboardVisibility,
  ScholarshipPayoutMode,
  ScholarshipQuestionType,
  ScholarshipViolationType,
} from '../../../generated/prisma/client';

// -----------------------------------------------------------------------------
// Taxonomy DTOs
// -----------------------------------------------------------------------------

export class CreateScholarshipCategoryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class CreateScholarshipSubjectDto {
  @IsUUID()
  categoryId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;
}

export class CreateScholarshipTopicDto {
  @IsUUID()
  subjectId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(140)
  name!: string;
}

// -----------------------------------------------------------------------------
// Exam CRUD & Query DTOs
// -----------------------------------------------------------------------------

export class ScholarshipExamQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsEnum(ScholarshipExamStatus)
  status?: ScholarshipExamStatus;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsEnum(ScholarshipDifficultyLevel)
  difficultyLevel?: ScholarshipDifficultyLevel;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @IsOptional()
  @IsString()
  sortBy?: 'createdAt' | 'examStartAt' | 'title' | 'totalPrizePoolInr';

  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc';
}

export class CreateScholarshipExamDto {
  // Step 1: Basic Information
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title!: string;

  @IsString()
  @MinLength(10)
  @MaxLength(5000)
  description!: string;

  @IsUUID()
  categoryId!: string;

  @IsOptional()
  @IsUUID()
  subjectId?: string | null;

  @IsOptional()
  @IsUUID()
  topicId?: string | null;

  @IsOptional()
  @IsEnum(ScholarshipDifficultyLevel)
  difficultyLevel?: ScholarshipDifficultyLevel;

  @IsString()
  @MinLength(5)
  @MaxLength(10000)
  instructions!: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  bannerImageUrl?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  language?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  organisingAuthority?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10000)
  termsAndConditions?: string | null;

  // Step 2: Eligibility & Registration
  @IsOptional()
  @IsBoolean()
  openToAllStudents?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  eligibleEducationLevels?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  eligibleStreams?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  eligibleStates?: string[];

  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(100)
  minAge?: number | null;

  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(100)
  maxAge?: number | null;

  @IsOptional()
  @IsBoolean()
  requireVerifiedEmail?: boolean;

  @IsOptional()
  @IsBoolean()
  requireVerifiedMobile?: boolean;

  @IsOptional()
  @IsBoolean()
  requireCompleteProfile?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000000)
  maxParticipants?: number | null;

  @IsOptional()
  @IsDateString()
  registrationOpenAt?: string | null;

  @IsOptional()
  @IsDateString()
  registrationCloseAt?: string | null;

  // Step 3: Schedule & Configuration
  @IsDateString()
  examStartAt!: string;

  @IsDateString()
  examEndAt!: string;

  @IsInt()
  @Min(1)
  @Max(600)
  durationMinutes!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  totalMarks?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  passingMarks?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  maxAttemptsPerUser?: number;

  @IsOptional()
  @IsBoolean()
  negativeMarkingEnabled?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  negativeMarksPerWrong?: number;

  @IsOptional()
  @IsNumber()
  @Min(0.25)
  marksPerCorrect?: number;

  @IsOptional()
  @IsBoolean()
  allowPrevNavigation?: boolean;

  @IsOptional()
  @IsBoolean()
  randomiseQuestions?: boolean;

  @IsOptional()
  @IsBoolean()
  randomiseOptions?: boolean;

  @IsOptional()
  @IsBoolean()
  autoSubmitOnTimeout?: boolean;

  @IsOptional()
  @IsBoolean()
  allowLateEntry?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(180)
  lateEntryGraceMinutes?: number;

  @IsOptional()
  @IsDateString()
  resultPublishAt?: string | null;

  // Step 5: Scholarship Prizes
  @IsOptional()
  @IsNumber()
  @Min(0)
  firstPrizeAmountInr?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  secondPrizeAmountInr?: number;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  scholarshipDescription?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  scholarshipEligibility?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  winnerVerificationReqs?: string | null;

  @IsOptional()
  @IsDateString()
  distributionDeadlineAt?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  tieBreakingRules?: string | null;

  @IsOptional()
  @IsBoolean()
  prizePoolFundedConfirmed?: boolean;

  // Step 6: Security & Restrictions
  @IsOptional()
  @IsBoolean()
  requireFullscreen?: boolean;

  @IsOptional()
  @IsBoolean()
  detectTabSwitch?: boolean;

  @IsOptional()
  @IsBoolean()
  detectWindowBlur?: boolean;

  @IsOptional()
  @IsBoolean()
  blockCopyPaste?: boolean;

  @IsOptional()
  @IsBoolean()
  blockRightClick?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  maxViolationsBeforeAutoEnd?: number;

  @IsOptional()
  @IsBoolean()
  preventMultipleDevices?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  warningLimit?: number;

  // Leaderboard & Publish
  @IsOptional()
  @IsEnum(ScholarshipLeaderboardVisibility)
  leaderboardVisibility?: ScholarshipLeaderboardVisibility;

  @IsOptional()
  @IsBoolean()
  showSolutionsOnResult?: boolean;

  @IsOptional()
  @IsDateString()
  scheduledPublishAt?: string | null;
}

export class UpdateScholarshipExamDto extends CreateScholarshipExamDto {}

export class UpdateExamStatusDto {
  @IsEnum(ScholarshipExamStatus)
  status!: ScholarshipExamStatus;

  @IsOptional()
  @IsBoolean()
  prizePoolFundedConfirmed?: boolean;
}

// -----------------------------------------------------------------------------
// Question Builder DTOs
// -----------------------------------------------------------------------------

export class QuestionOptionDto {
  @IsString()
  @MaxLength(16)
  label!: string;

  @IsString()
  @MinLength(1)
  optionText!: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  imageUrl?: string | null;

  @IsBoolean()
  isCorrect!: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class CreateScholarshipQuestionDto {
  @IsEnum(ScholarshipQuestionType)
  questionType!: ScholarshipQuestionType;

  @IsString()
  @MinLength(3)
  questionText!: string;

  @IsOptional()
  @IsString()
  passageText?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  imageUrl?: string | null;

  @IsOptional()
  @IsString()
  codeSnippet?: string | null;

  @IsOptional()
  correctAnswerJson?: unknown;

  @IsOptional()
  @IsString()
  explanation?: string | null;

  @IsOptional()
  @IsNumber()
  @Min(0.25)
  marks?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  negativeMarks?: number;

  @IsOptional()
  @IsEnum(ScholarshipDifficultyLevel)
  difficultyLevel?: ScholarshipDifficultyLevel;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  categoryName?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  subjectName?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(140)
  topicName?: string | null;

  @IsOptional()
  @IsBoolean()
  isBankQuestion?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionDto)
  options?: QuestionOptionDto[];
}

export class ReorderQuestionsDto {
  @IsArray()
  @IsUUID('4', { each: true })
  questionIds!: string[];
}

export class GenerateAiQuestionsDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  categoryName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  subjectName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(140)
  topicName?: string;

  @IsEnum(ScholarshipDifficultyLevel)
  difficultyLevel!: ScholarshipDifficultyLevel;

  @IsInt()
  @Min(1)
  @Max(20)
  count!: number;

  @IsOptional()
  @IsEnum(ScholarshipQuestionType)
  questionType?: ScholarshipQuestionType;

  @IsOptional()
  @IsNumber()
  @Min(0.25)
  marks?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  negativeMarks?: number;
}

export class ImportQuestionsCommitDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateScholarshipQuestionDto)
  questions!: CreateScholarshipQuestionDto[];
}

// -----------------------------------------------------------------------------
// Student Attempt DTOs
// -----------------------------------------------------------------------------

export class StartAttemptDto {
  @IsBoolean()
  rulesAccepted!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(256)
  deviceFingerprint?: string;
}

export class SaveAnswerDto {
  @IsUUID()
  questionId!: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  selectedOptionIds?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(20000)
  textAnswer?: string | null;

  @IsOptional()
  @IsNumber()
  numericAnswer?: number | null;

  @IsOptional()
  @IsBoolean()
  isMarkedForReview?: boolean;

  @IsString()
  @MinLength(10)
  sessionToken!: string;
}

export class LogViolationDto {
  @IsEnum(ScholarshipViolationType)
  type!: ScholarshipViolationType;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  details?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  confidence?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(20)
  personCount?: number;

  @IsOptional()
  @IsString()
  @MaxLength(256)
  evidenceRef?: string;

  @IsString()
  @MinLength(10)
  sessionToken!: string;
}

export class SubmitExamConsentDto {
  @IsBoolean()
  recordingConsent!: boolean;

  @IsBoolean()
  proctoringConsent!: boolean;

  @IsBoolean()
  singleAttemptAck!: boolean;

  @IsOptional()
  @IsBoolean()
  isMinor?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  guardianName?: string;

  @IsOptional()
  @IsBoolean()
  guardianConsent?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  accommodationRequest?: string;
}

export class AttemptHeartbeatDto {
  @IsString()
  @MinLength(10)
  sessionToken!: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  cameraStatus?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  micStatus?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  recordingStatus?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(20)
  personCount?: number;
}

export class ReviewIntegrityDto {
  @IsString()
  @MaxLength(32)
  status!: 'CLEARED' | 'CONFIRMED_VIOLATION' | 'DISQUALIFIED';

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  reviewNote?: string;
}

export class SubmitAttemptDto {
  @IsString()
  @MinLength(10)
  sessionToken!: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  idempotencyKey?: string;
}

export class ViolationAppealDto {
  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  appealText!: string;
}

// -----------------------------------------------------------------------------
// Evaluation, Violation Review & Winner DTOs
// -----------------------------------------------------------------------------

export class ManualEvaluateAnswerDto {
  @IsNumber()
  @Min(0)
  marksAwarded!: number;

  @IsOptional()
  @IsBoolean()
  isCorrect?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  evaluatorNote?: string;
}

export class ReviewViolationDto {
  @IsString()
  @MaxLength(32)
  decision!: 'DISMISSED' | 'CONFIRMED' | 'DISQUALIFY';

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

// -----------------------------------------------------------------------------
// Scholarship Claim & Payout DTOs
// -----------------------------------------------------------------------------

export class SubmitScholarshipClaimDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  beneficiaryName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  bankAccountNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  ifscCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  upiId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  verificationDocUrl?: string;

  @IsOptional()
  @IsBoolean()
  isMinor?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  guardianName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  guardianRelation?: string;

  @IsOptional()
  @IsBoolean()
  guardianConsentGiven?: boolean;
}

export class ReviewScholarshipClaimDto {
  @IsEnum(ScholarshipClaimStatus)
  status!: ScholarshipClaimStatus;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  rejectionReason?: string;
}

export class RecordScholarshipPayoutDto {
  @IsString()
  @MinLength(6)
  @MaxLength(128)
  idempotencyKey!: string;

  @IsEnum(ScholarshipPayoutMode)
  mode!: ScholarshipPayoutMode;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  transactionRef?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  paymentProofUrl?: string;

  @IsEnum(ScholarshipClaimStatus)
  status!: ScholarshipClaimStatus;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  failureReason?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
