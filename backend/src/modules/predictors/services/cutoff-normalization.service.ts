import { Injectable } from '@nestjs/common';
import { type CreatePredictionDto } from '../dto/predictors.dto';

export type ComparableMetricType =
  | 'ALL_INDIA_RANK'
  | 'STATE_RANK'
  | 'CATEGORY_RANK'
  | 'SCORE'
  | 'PERCENTILE'
  | 'PERCENTAGE';

export interface NormalizedStudentMetric {
  examinationCode: string;
  metricType: ComparableMetricType;
  value: number;
  higherIsBetter: boolean;
}

@Injectable()
export class CutoffNormalizationService {
  /**
   * Extract strictly comparable student metrics without inventing conversions
   * between marks, ranks, or different examination scales.
   */
  extractComparableMetrics(
    dto: CreatePredictionDto,
  ): NormalizedStudentMetric[] {
    const metrics: NormalizedStudentMetric[] = [];

    if (dto.allIndiaRank !== undefined && dto.allIndiaRank > 0) {
      metrics.push({
        examinationCode: dto.examinationCode,
        metricType: 'ALL_INDIA_RANK',
        value: dto.allIndiaRank,
        higherIsBetter: false, // Smaller numerical rank is better
      });
    }

    if (dto.stateRank !== undefined && dto.stateRank > 0) {
      metrics.push({
        examinationCode: dto.examinationCode,
        metricType: 'STATE_RANK',
        value: dto.stateRank,
        higherIsBetter: false,
      });
    }

    if (dto.categoryRank !== undefined && dto.categoryRank > 0) {
      metrics.push({
        examinationCode: dto.examinationCode,
        metricType: 'CATEGORY_RANK',
        value: dto.categoryRank,
        higherIsBetter: false,
      });
    }

    if (dto.percentile !== undefined) {
      metrics.push({
        examinationCode: dto.examinationCode,
        metricType: 'PERCENTILE',
        value: dto.percentile,
        higherIsBetter: true,
      });
    }

    if (dto.score !== undefined) {
      metrics.push({
        examinationCode: dto.examinationCode,
        metricType: 'SCORE',
        value: dto.score,
        higherIsBetter: true,
      });
    }

    if (
      dto.examinationCode === 'CLASS_12_MERIT' &&
      dto.academicDetails?.class12Percentage !== undefined
    ) {
      metrics.push({
        examinationCode: dto.examinationCode,
        metricType: 'PERCENTAGE',
        value: dto.academicDetails.class12Percentage,
        higherIsBetter: true,
      });
    }

    return metrics;
  }

  /**
   * Determines whether a cutoff record's rank/score type is strictly comparable
   * to one of the student's provided metrics for the same examination.
   */
  matchComparableMetric(
    studentMetrics: NormalizedStudentMetric[],
    cutoff: {
      examinationCode: string;
      rankType?: string | null;
      closingRank?: number | null;
      closingScore?: number | null;
      cutoffPercentile?: number | null;
    },
  ): {
    metric: NormalizedStudentMetric;
    cutoffValue: number;
    cutoffField: 'RANK' | 'SCORE' | 'PERCENTILE';
  } | null {
    // Never compare across different examination systems
    if (
      cutoff.examinationCode &&
      studentMetrics[0]?.examinationCode &&
      cutoff.examinationCode !== studentMetrics[0].examinationCode
    ) {
      return null;
    }

    const rankTypeUpper = (cutoff.rankType ?? 'ALL_INDIA_RANK').toUpperCase();

    if (
      cutoff.closingRank !== null &&
      cutoff.closingRank !== undefined &&
      cutoff.closingRank > 0
    ) {
      let targetMetricType: ComparableMetricType = 'ALL_INDIA_RANK';
      if (rankTypeUpper.includes('STATE')) {
        targetMetricType = 'STATE_RANK';
      } else if (rankTypeUpper.includes('CATEGORY')) {
        targetMetricType = 'CATEGORY_RANK';
      }

      const matched = studentMetrics.find(
        (m) => m.metricType === targetMetricType,
      );
      if (matched) {
        return {
          metric: matched,
          cutoffValue: cutoff.closingRank,
          cutoffField: 'RANK',
        };
      }
    }

    if (
      cutoff.cutoffPercentile !== null &&
      cutoff.cutoffPercentile !== undefined &&
      cutoff.cutoffPercentile >= 0
    ) {
      const matched = studentMetrics.find((m) => m.metricType === 'PERCENTILE');
      if (matched) {
        return {
          metric: matched,
          cutoffValue: cutoff.cutoffPercentile,
          cutoffField: 'PERCENTILE',
        };
      }
    }

    if (cutoff.closingScore !== null && cutoff.closingScore !== undefined) {
      const matched = studentMetrics.find(
        (m) => m.metricType === 'SCORE' || m.metricType === 'PERCENTAGE',
      );
      if (matched) {
        return {
          metric: matched,
          cutoffValue: cutoff.closingScore,
          cutoffField: 'SCORE',
        };
      }
    }

    return null;
  }
}
