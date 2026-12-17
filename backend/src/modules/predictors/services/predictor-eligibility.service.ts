import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '../../../common';
import { type CreatePredictionDto } from '../dto/predictors.dto';
import {
  COUNSELLING_AUTHORITIES,
  EXAMINATIONS_REGISTRY,
  getCounsellingAuthoritiesForProgrammeAndExam,
  SUPPORTED_PROGRAMMES_REGISTRY,
  type SupportedProgrammeCode,
} from '../predictors.constants';

export interface EligibilityCheckResult {
  eligible: boolean;
  reasons: string[];
  warnings: string[];
  resolvedAuthority: string;
  resolvedQuota: string | null;
  resolvedCategory: string;
}

@Injectable()
export class PredictorEligibilityService {
  validateInputDto(dto: CreatePredictionDto): void {
    const programme = SUPPORTED_PROGRAMMES_REGISTRY[dto.programmeCode];
    if (!programme) {
      throw new AppException(
        `Programme "${dto.programmeCode}" is not supported by the College Predictor.`,
        { statusCode: HttpStatus.BAD_REQUEST, code: ErrorCode.BAD_REQUEST },
      );
    }

    if (!programme.supportedExaminations.includes(dto.examinationCode)) {
      throw new AppException(
        `Examination "${dto.examinationCode}" is not accepted for ${programme.shortName}. Supported: ${programme.supportedExaminations.join(', ')}.`,
        { statusCode: HttpStatus.BAD_REQUEST, code: ErrorCode.BAD_REQUEST },
      );
    }

    const exam = EXAMINATIONS_REGISTRY[dto.examinationCode];
    if (!exam) {
      throw new AppException(
        `Unknown examination "${dto.examinationCode}".`,
        { statusCode: HttpStatus.BAD_REQUEST, code: ErrorCode.BAD_REQUEST },
      );
    }

    if (
      dto.score === undefined &&
      dto.allIndiaRank === undefined &&
      dto.stateRank === undefined &&
      dto.categoryRank === undefined &&
      dto.percentile === undefined &&
      dto.academicDetails?.class12Percentage === undefined &&
      dto.academicDetails?.graduationPercentage === undefined
    ) {
      throw new AppException(
        'Please enter at least one valid score, rank, percentile, or qualifying percentage.',
        { statusCode: HttpStatus.BAD_REQUEST, code: ErrorCode.BAD_REQUEST },
      );
    }

    if (dto.score !== undefined) {
      const effectiveMax = dto.maxScore ?? exam.maxScore;
      if (!exam.allowsNegativeMarks && dto.score < 0) {
        throw new AppException(
          `${exam.shortName} does not allow negative marks.`,
          { statusCode: HttpStatus.BAD_REQUEST, code: ErrorCode.BAD_REQUEST },
        );
      }
      if (dto.score < exam.minScore) {
        throw new AppException(
          `Score ${dto.score} is below the minimum possible score (${exam.minScore}) for ${exam.shortName}.`,
          { statusCode: HttpStatus.BAD_REQUEST, code: ErrorCode.BAD_REQUEST },
        );
      }
      if (effectiveMax !== null && dto.score > effectiveMax) {
        throw new AppException(
          `Score ${dto.score} cannot exceed maximum score ${effectiveMax} for ${exam.shortName}.`,
          { statusCode: HttpStatus.BAD_REQUEST, code: ErrorCode.BAD_REQUEST },
        );
      }
    }

    if (dto.percentile !== undefined && (dto.percentile < 0 || dto.percentile > 100)) {
      throw new AppException('Percentile must be between 0 and 100.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    if (dto.examinationYear > dto.admissionYear) {
      throw new AppException(
        'Examination year cannot be later than the target admission year.',
        { statusCode: HttpStatus.BAD_REQUEST, code: ErrorCode.BAD_REQUEST },
      );
    }

    const authorities = getCounsellingAuthoritiesForProgrammeAndExam(
      dto.programmeCode,
      dto.examinationCode,
    );
    const resolvedAuthorityCode =
      dto.counsellingAuthority || authorities[0]?.code || 'INSTITUTION_DIRECT';
    const authority = COUNSELLING_AUTHORITIES[resolvedAuthorityCode];

    if (
      dto.counsellingAuthority &&
      authorities.length > 0 &&
      !authorities.some((a) => a.code === dto.counsellingAuthority)
    ) {
      throw new AppException(
        `Counselling authority "${dto.counsellingAuthority}" does not apply to ${programme.shortName} via ${exam.shortName}.`,
        { statusCode: HttpStatus.BAD_REQUEST, code: ErrorCode.BAD_REQUEST },
      );
    }

    if (dto.quota && authority) {
      const validQuota = authority.quotas.some((q) => q.code === dto.quota);
      if (!validQuota) {
        throw new AppException(
          `Quota "${dto.quota}" is not valid under ${authority.name}.`,
          { statusCode: HttpStatus.BAD_REQUEST, code: ErrorCode.BAD_REQUEST },
        );
      }
    }

    if (authority && dto.category) {
      const validCat = authority.categories.some((c) => c.code === dto.category);
      if (!validCat) {
        throw new AppException(
          `Category "${dto.category}" is not valid under ${authority.name}. Valid categories: ${authority.categories.map((c) => c.code).join(', ')}.`,
          { statusCode: HttpStatus.BAD_REQUEST, code: ErrorCode.BAD_REQUEST },
        );
      }
    }
  }

  evaluateEligibility(dto: CreatePredictionDto): EligibilityCheckResult {
    const reasons: string[] = [];
    const warnings: string[] = [];
    const programme = SUPPORTED_PROGRAMMES_REGISTRY[dto.programmeCode];
    const authorities = getCounsellingAuthoritiesForProgrammeAndExam(
      dto.programmeCode,
      dto.examinationCode,
    );
    const resolvedAuthority =
      dto.counsellingAuthority || authorities[0]?.code || 'INSTITUTION_DIRECT';
    const authoritySpec = COUNSELLING_AUTHORITIES[resolvedAuthority];
    const resolvedQuota =
      dto.quota || authoritySpec?.quotas[0]?.code || null;
    const resolvedCategory =
      dto.category || authoritySpec?.categories[0]?.code || 'GEN';

    const academic = dto.academicDetails;
    const isReserved =
      resolvedCategory !== 'GEN' &&
      resolvedCategory !== 'GM' &&
      resolvedCategory !== 'OPEN';

    // Medical / Dental / AYUSH UG eligibility (NMC / DCI / NCISM / NCH norms)
    if (
      dto.programmeCode === 'MBBS' ||
      dto.programmeCode === 'BDS' ||
      dto.programmeCode === 'BAMS' ||
      dto.programmeCode === 'BHMS'
    ) {
      const minPcb = isReserved ? 40 : 50;
      if (
        academic?.pcbPercentage !== undefined &&
        academic.pcbPercentage < minPcb
      ) {
        reasons.push(
          `Minimum ${minPcb}% aggregate in Physics, Chemistry, and Biology (PCB) in Class 12 is required for ${programme.shortName} (${resolvedCategory}).`,
        );
      } else if (
        academic?.class12Percentage !== undefined &&
        academic.class12Percentage < minPcb
      ) {
        reasons.push(
          `Minimum ${minPcb}% Class 12 aggregate is typically required for ${programme.shortName}.`,
        );
      }
    }

    // Engineering UG (BE/B.Tech)
    if (dto.programmeCode === 'BE_BTECH') {
      const minPct = isReserved ? 40 : 45;
      if (
        academic?.pcmPercentage !== undefined &&
        academic.pcmPercentage < minPct
      ) {
        reasons.push(
          `Minimum ${minPct}% in Physics, Chemistry, and Mathematics (PCM) is required for BE/B.Tech.`,
        );
      } else if (
        academic?.class12Percentage !== undefined &&
        academic.class12Percentage < minPct
      ) {
        reasons.push(
          `Minimum ${minPct}% in Class 12 is required for BE/B.Tech admissions.`,
        );
      }
    }

    // MCA Mathematics eligibility
    if (dto.programmeCode === 'MCA') {
      if (academic?.hasMathematicsEligibility === false) {
        reasons.push(
          'Mathematics at 10+2 or Graduation level is mandatory for NIMCET and most MCA programmes.',
        );
      }
      const minGrad = isReserved ? 55 : 60;
      if (
        dto.examinationCode === 'NIMCET' &&
        academic?.graduationPercentage !== undefined &&
        academic.graduationPercentage < minGrad
      ) {
        reasons.push(
          `NIMCET requires at least ${minGrad}% in graduation for ${resolvedCategory}.`,
        );
      }
    }

    // M.Tech
    if (dto.programmeCode === 'MTECH') {
      const minGrad = isReserved ? 55 : 60;
      if (
        academic?.graduationPercentage !== undefined &&
        academic.graduationPercentage < minGrad
      ) {
        reasons.push(
          `CCMT / IIT M.Tech admissions typically require at least ${minGrad}% (or equivalent CGPA) in BE/B.Tech.`,
        );
      }
    }

    // MBA
    if (dto.programmeCode === 'MBA') {
      const minGrad = isReserved ? 45 : 50;
      if (
        academic?.graduationPercentage !== undefined &&
        academic.graduationPercentage < minGrad
      ) {
        reasons.push(
          `Minimum ${minGrad}% in graduation is required for MBA admissions under AICTE/IIM norms.`,
        );
      }
    }

    // Rank vs Score warning if rank is missing for rank-based exam
    if (
      (dto.examinationCode === 'NEET_UG' ||
        dto.examinationCode === 'JEE_MAIN' ||
        dto.examinationCode === 'NEET_PG' ||
        dto.examinationCode === 'KCET' ||
        dto.examinationCode === 'NIMCET') &&
      dto.allIndiaRank === undefined &&
      dto.stateRank === undefined &&
      dto.categoryRank === undefined &&
      dto.score !== undefined
    ) {
      warnings.push(
        'Official counselling cutoffs are primarily rank-based. Entering your All India Rank or State Rank improves prediction accuracy; score-only comparison is limited to records with published score cutoffs.',
      );
    }

    return {
      eligible: reasons.length === 0,
      reasons,
      warnings,
      resolvedAuthority,
      resolvedQuota,
      resolvedCategory,
    };
  }
}
