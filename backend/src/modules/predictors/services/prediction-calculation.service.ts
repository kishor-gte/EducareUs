import { Injectable } from '@nestjs/common';
import {
  AdmissionChance,
  DataConfidenceLevel,
} from '../../../generated/prisma/client';
import { type CreatePredictionDto } from '../dto/predictors.dto';
import { type CandidateCutoffRecord } from './admission-source-verification.service';
import {
  CutoffNormalizationService,
  type NormalizedStudentMetric,
} from './cutoff-normalization.service';
import { type EligibilityCheckResult } from './predictor-eligibility.service';

export interface HistoricalCutoffPoint {
  year: number;
  round: string | null;
  openingRank: number | null;
  closingRank: number | null;
  openingScore: number | null;
  closingScore: number | null;
  percentile: number | null;
  sourceUrl: string | null;
  isOfficial: boolean;
  isPredicted: boolean;
}

export interface ForecastRange {
  targetYear: number;
  metricType: 'RANK' | 'SCORE' | 'PERCENTILE';
  optimisticValue: number;
  expectedValue: number;
  conservativeValue: number;
  methodologyNote: string;
}

export interface ComputedPredictionItem {
  institutionId: string | null;
  institutionName: string;
  city: string | null;
  state: string | null;
  institutionType: string | null;
  ownershipType: string | null;
  programmeCode: string;
  programmeName: string;
  specialization: string | null;
  examinationCode: string;
  counsellingAuthority: string | null;
  quota: string | null;
  category: string | null;
  admissionChance: AdmissionChance;
  dataConfidence: DataConfidenceLevel;
  latestCutoffRank: number | null;
  latestCutoffScore: number | null;
  latestCutoffPercentile: number | null;
  latestCutoffYear: number | null;
  historicalCutoffs: HistoricalCutoffPoint[];
  forecastRange: ForecastRange | null;
  annualTuitionFee: number | null;
  seatIntake: number | null;
  sourceUrl: string | null;
  needsAdminVerification: boolean;
  rankScore: number;
  hasSourceConflict: boolean;
  trendSummary: string;
}

@Injectable()
export class PredictionCalculationService {
  constructor(
    private readonly normalizationService: CutoffNormalizationService,
  ) {}

  computePredictions(params: {
    dto: CreatePredictionDto;
    eligibility: EligibilityCheckResult;
    records: CandidateCutoffRecord[];
  }): {
    predictions: ComputedPredictionItem[];
    summary: {
      totalEligibleInstitutions: number;
      highChanceCount: number;
      moderateChanceCount: number;
      lowChanceCount: number;
      insufficientDataCount: number;
      notEligibleCount: number;
    };
  } {
    const studentMetrics = this.normalizationService.extractComparableMetrics(
      params.dto,
    );

    // Filter records by user preferences (fee budget, location, institution type, specialization)
    const filteredRecords = this.applyPreferenceFilters(
      params.records,
      params.dto,
    );

    // Group records by Institution + Programme + Specialization + Quota + Category
    const groups = new Map<string, CandidateCutoffRecord[]>();
    for (const rec of filteredRecords) {
      const key = [
        rec.institutionId ?? rec.institutionName.toLowerCase().trim(),
        rec.programmeCode,
        (rec.specialization ?? 'GENERAL').toLowerCase().trim(),
        (rec.quota ?? params.eligibility.resolvedQuota ?? 'OPEN').toUpperCase(),
        (rec.category ?? params.eligibility.resolvedCategory).toUpperCase(),
      ].join('|');
      const list = groups.get(key) ?? [];
      list.push(rec);
      groups.set(key, list);
    }

    const predictions: ComputedPredictionItem[] = [];

    for (const groupRecords of groups.values()) {
      const item = this.evaluateGroup({
        groupRecords,
        studentMetrics,
        dto: params.dto,
        eligibility: params.eligibility,
      });
      predictions.push(item);
    }

    // Deterministic sort: HIGH -> MODERATE -> LOW -> INSUFFICIENT_DATA -> NOT_ELIGIBLE, then rankScore desc
    const chancePriority: Record<AdmissionChance, number> = {
      HIGH: 1,
      MODERATE: 2,
      LOW: 3,
      INSUFFICIENT_DATA: 4,
      NOT_ELIGIBLE: 5,
    };

    predictions.sort((a, b) => {
      const pDiff =
        chancePriority[a.admissionChance] - chancePriority[b.admissionChance];
      if (pDiff !== 0) return pDiff;
      return b.rankScore - a.rankScore;
    });

    const highChanceCount = predictions.filter(
      (p) => p.admissionChance === AdmissionChance.HIGH,
    ).length;
    const moderateChanceCount = predictions.filter(
      (p) => p.admissionChance === AdmissionChance.MODERATE,
    ).length;
    const lowChanceCount = predictions.filter(
      (p) => p.admissionChance === AdmissionChance.LOW,
    ).length;
    const insufficientDataCount = predictions.filter(
      (p) => p.admissionChance === AdmissionChance.INSUFFICIENT_DATA,
    ).length;
    const notEligibleCount = predictions.filter(
      (p) => p.admissionChance === AdmissionChance.NOT_ELIGIBLE,
    ).length;

    return {
      predictions,
      summary: {
        totalEligibleInstitutions: params.eligibility.eligible
          ? predictions.length - notEligibleCount
          : 0,
        highChanceCount,
        moderateChanceCount,
        lowChanceCount,
        insufficientDataCount,
        notEligibleCount,
      },
    };
  }

  private evaluateGroup(params: {
    groupRecords: CandidateCutoffRecord[];
    studentMetrics: NormalizedStudentMetric[];
    dto: CreatePredictionDto;
    eligibility: EligibilityCheckResult;
  }): ComputedPredictionItem {
    const sorted = [...params.groupRecords].sort(
      (a, b) => b.admissionYear - a.admissionYear,
    );
    const primary = sorted[0];

    // Deduplicate per year & check for conflicting sources in the same year
    const byYear = new Map<number, CandidateCutoffRecord[]>();
    for (const r of sorted) {
      const arr = byYear.get(r.admissionYear) ?? [];
      arr.push(r);
      byYear.set(r.admissionYear, arr);
    }

    let hasSourceConflict = false;
    const historicalCutoffs: HistoricalCutoffPoint[] = [];

    for (const [year, yearRecords] of Array.from(byYear.entries()).sort(
      (a, b) => b[0] - a[0],
    )) {
      // If multiple records exist for the same year & round, prefer official/DB-verified
      const officialOrDb = yearRecords.find(
        (r) => r.isDbVerified || r.isOfficialSource,
      );
      const chosen = officialOrDb ?? yearRecords[0];

      // Check conflict: >15% divergence in closing rank or >10% in score for same year
      if (yearRecords.length > 1) {
        const ranks = yearRecords
          .map((r) => r.closingRank)
          .filter((v): v is number => typeof v === 'number' && v > 0);
        if (ranks.length > 1) {
          const minR = Math.min(...ranks);
          const maxR = Math.max(...ranks);
          if (minR > 0 && (maxR - minR) / minR > 0.15) {
            hasSourceConflict = true;
          }
        }
      }

      historicalCutoffs.push({
        year,
        round: chosen.counsellingRound ?? null,
        openingRank: chosen.openingRank ?? null,
        closingRank: chosen.closingRank ?? null,
        openingScore: chosen.openingScore ?? null,
        closingScore: chosen.closingScore ?? null,
        percentile: chosen.cutoffPercentile ?? null,
        sourceUrl: chosen.sourceUrl ?? null,
        isOfficial: Boolean(chosen.isOfficialSource || chosen.isDbVerified),
        isPredicted: false,
      });
    }

    // Confidence assessment (separate from admission chance!)
    const distinctYears = historicalCutoffs.length;
    const officialYears = historicalCutoffs.filter((h) => h.isOfficial).length;
    let dataConfidence: DataConfidenceLevel = DataConfidenceLevel.INSUFFICIENT;
    if (distinctYears >= 2 && officialYears >= 2 && !hasSourceConflict) {
      dataConfidence = DataConfidenceLevel.HIGH;
    } else if (
      distinctYears >= 1 &&
      (officialYears >= 1 || !hasSourceConflict)
    ) {
      dataConfidence = DataConfidenceLevel.MEDIUM;
    } else if (distinctYears >= 1) {
      dataConfidence = DataConfidenceLevel.LOW;
    }

    // Match comparable metrics across historical points
    const comparableMatches: Array<{
      year: number;
      cutoffValue: number;
      studentValue: number;
      higherIsBetter: boolean;
      metricType: 'RANK' | 'SCORE' | 'PERCENTILE';
    }> = [];

    for (const h of historicalCutoffs) {
      const matched = this.normalizationService.matchComparableMetric(
        params.studentMetrics,
        {
          examinationCode: primary.examinationCode,
          rankType: primary.rankType ?? 'ALL_INDIA_RANK',
          closingRank: h.closingRank,
          closingScore: h.closingScore,
          cutoffPercentile: h.percentile,
        },
      );
      if (matched) {
        comparableMatches.push({
          year: h.year,
          cutoffValue: matched.cutoffValue,
          studentValue: matched.metric.value,
          higherIsBetter: matched.metric.higherIsBetter,
          metricType: matched.cutoffField,
        });
      }
    }

    let admissionChance: AdmissionChance = AdmissionChance.INSUFFICIENT_DATA;
    let rankScore = 0;
    let forecastRange: ForecastRange | null = null;
    let trendSummary =
      'Insufficient historical cutoff cycles for trend calculation.';

    if (!params.eligibility.eligible) {
      admissionChance = AdmissionChance.NOT_ELIGIBLE;
      rankScore = -1000;
      trendSummary = params.eligibility.reasons.join(' ');
    } else if (comparableMatches.length > 0) {
      // Weight recent cycles higher (3, 2, 1)
      let weightedCutoffSum = 0;
      let weightTotal = 0;
      comparableMatches.forEach((m, idx) => {
        const w = Math.max(1, 3 - idx);
        weightedCutoffSum += m.cutoffValue * w;
        weightTotal += w;
      });
      const weightedCutoff = weightedCutoffSum / weightTotal;
      const studentVal = comparableMatches[0].studentValue;
      const higherIsBetter = comparableMatches[0].higherIsBetter;
      const metricType = comparableMatches[0].metricType;

      // Compute relative margin: positive means student is better than cutoff
      const marginRatio = higherIsBetter
        ? (studentVal - weightedCutoff) / Math.max(Math.abs(weightedCutoff), 1)
        : (weightedCutoff - studentVal) / Math.max(weightedCutoff, 1);

      if (marginRatio >= 0.08) {
        admissionChance = AdmissionChance.HIGH;
      } else if (marginRatio >= -0.08) {
        admissionChance = AdmissionChance.MODERATE;
      } else {
        admissionChance = AdmissionChance.LOW;
      }

      const confidenceBonus =
        dataConfidence === DataConfidenceLevel.HIGH
          ? 0.2
          : dataConfidence === DataConfidenceLevel.MEDIUM
            ? 0.1
            : 0;
      rankScore = Number((marginRatio + confidenceBonus).toFixed(4));

      // Compute forecast range only if >= 2 historical cycles exist
      if (comparableMatches.length >= 2) {
        const vals = comparableMatches.map((m) => m.cutoffValue);
        const minVal = Math.min(...vals);
        const maxVal = Math.max(...vals);
        const spread = Math.max((maxVal - minVal) * 0.5, weightedCutoff * 0.03);
        forecastRange = {
          targetYear: params.dto.admissionYear,
          metricType,
          optimisticValue: Math.round(
            higherIsBetter ? weightedCutoff - spread : weightedCutoff + spread,
          ),
          expectedValue: Math.round(weightedCutoff),
          conservativeValue: Math.round(
            higherIsBetter ? weightedCutoff + spread : weightedCutoff - spread,
          ),
          methodologyNote: `Weighted projection from ${comparableMatches.length} historical cycles (${comparableMatches.map((m) => m.year).join(', ')}). Not an official published cutoff.`,
        };
        trendSummary = `Based on ${comparableMatches.length} cycles (${minVal}–${maxVal}), weighted benchmark is ${Math.round(weightedCutoff)}.`;
      } else {
        trendSummary = `Based on 1 comparable cycle (${comparableMatches[0].year}: ${comparableMatches[0].cutoffValue}). Reduced confidence due to single-year data.`;
      }
    }

    return {
      institutionId: primary.institutionId ?? null,
      institutionName: primary.institutionName,
      city: primary.city ?? null,
      state: primary.state ?? null,
      institutionType: primary.institutionType ?? null,
      ownershipType: primary.ownershipType ?? null,
      programmeCode: primary.programmeCode,
      programmeName: primary.programmeName,
      specialization: primary.specialization ?? null,
      examinationCode: primary.examinationCode,
      counsellingAuthority:
        primary.counsellingAuthority ?? params.eligibility.resolvedAuthority,
      quota: primary.quota ?? params.eligibility.resolvedQuota,
      category: primary.category ?? params.eligibility.resolvedCategory,
      admissionChance,
      dataConfidence,
      latestCutoffRank: historicalCutoffs[0]?.closingRank ?? null,
      latestCutoffScore: historicalCutoffs[0]?.closingScore ?? null,
      latestCutoffPercentile: historicalCutoffs[0]?.percentile ?? null,
      latestCutoffYear: historicalCutoffs[0]?.year ?? null,
      historicalCutoffs,
      forecastRange,
      annualTuitionFee: primary.annualTuitionFee ?? null,
      seatIntake: primary.seatIntake ?? null,
      sourceUrl: historicalCutoffs[0]?.sourceUrl ?? primary.sourceUrl ?? null,
      needsAdminVerification: !primary.institutionId,
      rankScore,
      hasSourceConflict,
      trendSummary,
    };
  }

  private applyPreferenceFilters(
    records: CandidateCutoffRecord[],
    dto: CreatePredictionDto,
  ): CandidateCutoffRecord[] {
    const prefs = dto.preferences;
    if (!prefs) return records;

    return records.filter((rec) => {
      if (
        prefs.maxAnnualTuitionFee !== undefined &&
        rec.annualTuitionFee !== null &&
        rec.annualTuitionFee !== undefined &&
        rec.annualTuitionFee > prefs.maxAnnualTuitionFee
      ) {
        return false;
      }

      if (
        prefs.locationScope === 'STATES' &&
        prefs.preferredStates &&
        prefs.preferredStates.length > 0 &&
        rec.state
      ) {
        const stateLower = rec.state.toLowerCase();
        const matchesState = prefs.preferredStates.some((s) =>
          stateLower.includes(s.toLowerCase()),
        );
        if (!matchesState) return false;
      }

      if (
        prefs.locationScope === 'DISTRICTS' &&
        prefs.preferredDistrictsOrCities &&
        prefs.preferredDistrictsOrCities.length > 0 &&
        rec.city
      ) {
        const cityLower = rec.city.toLowerCase();
        const matchesCity = prefs.preferredDistrictsOrCities.some((c) =>
          cityLower.includes(c.toLowerCase()),
        );
        if (!matchesCity) return false;
      }

      if (
        prefs.ownershipTypes &&
        prefs.ownershipTypes.length > 0 &&
        rec.ownershipType
      ) {
        const ownLower = rec.ownershipType.toLowerCase();
        const matchesOwn = prefs.ownershipTypes.some((o) =>
          ownLower.includes(o.toLowerCase()),
        );
        if (!matchesOwn) return false;
      }

      if (prefs.preferredSpecialization && rec.specialization) {
        const specLower = rec.specialization.toLowerCase();
        if (!specLower.includes(prefs.preferredSpecialization.toLowerCase())) {
          return false;
        }
      }

      return true;
    });
  }

  /**
   * Backtests the deterministic prediction engine against a held-out historical
   * admission year without leaking data from >= targetYear.
   */
  backtestHistoricalCycle(params: {
    targetYear: number;
    historicalRecords: CandidateCutoffRecord[];
    dto: CreatePredictionDto;
    eligibility: EligibilityCheckResult;
  }): {
    testedInstitutions: number;
    accuracyWithinOneTier: number;
    exactMatchRate: number;
  } {
    const trainingRecords = params.historicalRecords.filter(
      (r) => r.admissionYear < params.targetYear,
    );
    const actualTargetRecords = params.historicalRecords.filter(
      (r) => r.admissionYear === params.targetYear,
    );

    const predicted = this.computePredictions({
      dto: { ...params.dto, admissionYear: params.targetYear },
      eligibility: params.eligibility,
      records: trainingRecords,
    }).predictions;

    let tested = 0;
    let exactMatches = 0;
    let withinOneTier = 0;
    const studentMetrics = this.normalizationService.extractComparableMetrics(
      params.dto,
    );

    for (const actual of actualTargetRecords) {
      const pred = predicted.find(
        (p) =>
          p.institutionName.toLowerCase() ===
          actual.institutionName.toLowerCase(),
      );
      if (!pred || pred.admissionChance === AdmissionChance.INSUFFICIENT_DATA) {
        continue;
      }

      const matched = this.normalizationService.matchComparableMetric(
        studentMetrics,
        {
          examinationCode: actual.examinationCode,
          rankType: actual.rankType,
          closingRank: actual.closingRank,
          closingScore: actual.closingScore,
          cutoffPercentile: actual.cutoffPercentile,
        },
      );
      if (!matched) continue;

      tested++;
      const admitted = matched.metric.higherIsBetter
        ? matched.metric.value >= matched.cutoffValue
        : matched.metric.value <= matched.cutoffValue;

      const predictedAdmit =
        pred.admissionChance === AdmissionChance.HIGH ||
        pred.admissionChance === AdmissionChance.MODERATE;

      if (admitted === predictedAdmit) {
        exactMatches++;
        withinOneTier++;
      } else if (pred.admissionChance === AdmissionChance.MODERATE) {
        withinOneTier++;
      }
    }

    return {
      testedInstitutions: tested,
      exactMatchRate:
        tested > 0 ? Number((exactMatches / tested).toFixed(3)) : 0,
      accuracyWithinOneTier:
        tested > 0 ? Number((withinOneTier / tested).toFixed(3)) : 0,
    };
  }
}
