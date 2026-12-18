import {
  AdmissionChance,
  DataConfidenceLevel,
} from '../../../generated/prisma/client';
import {
  SUPPORTED_PROGRAMME_CODES,
  SUPPORTED_PROGRAMMES_REGISTRY,
} from '../predictors.constants';
import { AdmissionDataResearchService } from '../services/admission-data-research.service';
import {
  AdmissionSourceVerificationService,
  type CandidateCutoffRecord,
} from '../services/admission-source-verification.service';
import { CutoffNormalizationService } from '../services/cutoff-normalization.service';
import { PredictionCalculationService } from '../services/prediction-calculation.service';
import { PredictorEligibilityService } from '../services/predictor-eligibility.service';

describe('College Predictor Engine — Comprehensive Unit & Backtest Suite', () => {
  const eligibilityService = new PredictorEligibilityService();
  const normalizationService = new CutoffNormalizationService();
  const calculationService = new PredictionCalculationService(
    normalizationService,
  );

  describe('1. Strict 16-Programme Scope & Validation', () => {
    it('supports exactly the 16 specified programmes', () => {
      expect(SUPPORTED_PROGRAMME_CODES).toHaveLength(16);
      expect(Object.keys(SUPPORTED_PROGRAMMES_REGISTRY)).toHaveLength(16);
    });

    it.each(SUPPORTED_PROGRAMME_CODES)(
      'validates default examination and calculation for %s',
      (programmeCode) => {
        const spec = SUPPORTED_PROGRAMMES_REGISTRY[programmeCode];
        const dto = {
          programmeCode,
          admissionYear: 2027,
          examinationCode: spec.defaultExamination,
          examinationYear: 2026,
          allIndiaRank:
            spec.defaultExamination === 'CLASS_12_MERIT' ? undefined : 12000,
          score: spec.defaultExamination === 'CAT' ? 95 : undefined,
          percentile:
            spec.defaultExamination === 'CAT' ||
            spec.defaultExamination === 'CUET_UG'
              ? 94.5
              : undefined,
          academicDetails:
            spec.defaultExamination === 'CLASS_12_MERIT'
              ? { class12Percentage: 91 }
              : spec.requiresGraduation
                ? { graduationPercentage: 72, hasMathematicsEligibility: true }
                : { class12Percentage: 85 },
          category: 'GEN',
        };

        expect(() => eligibilityService.validateInputDto(dto)).not.toThrow();
        const elig = eligibilityService.evaluateEligibility(dto);
        expect(elig.eligible).toBe(true);

        const sampleRecords: CandidateCutoffRecord[] = [
          {
            institutionId: '11111111-1111-1111-1111-111111111111',
            institutionName: `National Institute for ${spec.shortName}`,
            city: 'Bengaluru',
            state: 'Karnataka',
            institutionType: 'Institute',
            ownershipType: 'Government',
            programmeCode,
            programmeName: spec.name,
            examinationCode: spec.defaultExamination,
            counsellingAuthority: elig.resolvedAuthority,
            quota: elig.resolvedQuota,
            category: 'GEN',
            rankType: 'ALL_INDIA_RANK',
            admissionYear: 2026,
            openingRank: 5000,
            closingRank: 18000,
            cutoffPercentile: 90,
            closingScore: 80,
            sourceUrl: 'https://mcc.nic.in/cutoff-2026',
            isOfficialSource: true,
            isDbVerified: true,
          },
        ];

        const output = calculationService.computePredictions({
          dto,
          eligibility: elig,
          records: sampleRecords,
        });

        expect(output.predictions).toHaveLength(1);
        expect([
          AdmissionChance.HIGH,
          AdmissionChance.MODERATE,
          AdmissionChance.LOW,
        ]).toContain(output.predictions[0].admissionChance);
      },
    );

    it('rejects unsupported programmes', () => {
      expect(() =>
        eligibilityService.validateInputDto({
          programmeCode: 'LLB' as never,
          admissionYear: 2027,
          examinationCode: 'CLAT',
          examinationYear: 2026,
          allIndiaRank: 500,
          category: 'GEN',
        }),
      ).toThrow(/not supported/i);
    });

    it('rejects invalid examination and programme combinations (e.g. JEE Main for MBBS)', () => {
      expect(() =>
        eligibilityService.validateInputDto({
          programmeCode: 'MBBS',
          admissionYear: 2027,
          examinationCode: 'JEE_MAIN',
          examinationYear: 2026,
          allIndiaRank: 2000,
          category: 'GEN',
        }),
      ).toThrow(/not accepted for MBBS/i);
    });

    it('rejects score exceeding examination maximum and negative marks where disallowed', () => {
      expect(() =>
        eligibilityService.validateInputDto({
          programmeCode: 'MBBS',
          admissionYear: 2027,
          examinationCode: 'NEET_UG',
          examinationYear: 2026,
          score: 750, // Max 720
          category: 'GEN',
        }),
      ).toThrow(/cannot exceed maximum score/i);

      expect(() =>
        eligibilityService.validateInputDto({
          programmeCode: 'BE_BTECH',
          admissionYear: 2027,
          examinationCode: 'KCET',
          examinationYear: 2026,
          score: -10, // KCET disallows negative marks
          category: 'GM',
          counsellingAuthority: 'KEA',
        }),
      ).toThrow(/does not allow negative marks/i);
    });

    it('enforces authority-specific categories and quotas (KEA vs MCC)', () => {
      expect(() =>
        eligibilityService.validateInputDto({
          programmeCode: 'BE_BTECH',
          admissionYear: 2027,
          examinationCode: 'KCET',
          examinationYear: 2026,
          allIndiaRank: 4500,
          counsellingAuthority: 'KEA',
          category: 'OBC_NCL', // Not a KEA category code; KEA uses 2AG/3AG/GM
        }),
      ).toThrow(/not valid under Karnataka Examinations Authority/i);
    });
  });

  describe('2. Normalization & Deterministic Comparison Rules', () => {
    it('never compares State Rank against All India Rank or NEET against JEE', () => {
      const metrics = normalizationService.extractComparableMetrics({
        programmeCode: 'BE_BTECH',
        admissionYear: 2027,
        examinationCode: 'JEE_MAIN',
        examinationYear: 2026,
        stateRank: 500, // Only state rank provided
        category: 'GEN',
      });

      const mismatchAir = normalizationService.matchComparableMetric(metrics, {
        examinationCode: 'JEE_MAIN',
        rankType: 'ALL_INDIA_RANK',
        closingRank: 1000,
      });
      expect(mismatchAir).toBeNull();

      const mismatchExam = normalizationService.matchComparableMetric(metrics, {
        examinationCode: 'NEET_UG',
        rankType: 'STATE_RANK',
        closingRank: 1000,
      });
      expect(mismatchExam).toBeNull();
    });

    it('marks mandatory eligibility failure as NOT_ELIGIBLE (e.g. MCA without Maths)', () => {
      const dto = {
        programmeCode: 'MCA' as const,
        admissionYear: 2027,
        examinationCode: 'NIMCET',
        examinationYear: 2026,
        allIndiaRank: 300,
        category: 'GEN',
        academicDetails: {
          hasMathematicsEligibility: false,
          graduationPercentage: 75,
        },
      };

      const elig = eligibilityService.evaluateEligibility(dto);
      expect(elig.eligible).toBe(false);
      expect(elig.reasons[0]).toMatch(/Mathematics/i);

      const res = calculationService.computePredictions({
        dto,
        eligibility: elig,
        records: [
          {
            institutionName: 'NIT Trichy',
            programmeCode: 'MCA',
            programmeName: 'MCA',
            examinationCode: 'NIMCET',
            admissionYear: 2026,
            closingRank: 500,
            isOfficialSource: true,
          },
        ],
      });
      expect(res.predictions[0].admissionChance).toBe(
        AdmissionChance.NOT_ELIGIBLE,
      );
    });

    it('separates data confidence from admission chance and detects source conflicts', () => {
      const dto = {
        programmeCode: 'MBBS' as const,
        admissionYear: 2027,
        examinationCode: 'NEET_UG',
        examinationYear: 2026,
        allIndiaRank: 1000,
        category: 'GEN',
      };
      const elig = eligibilityService.evaluateEligibility(dto);

      const conflictingRecords: CandidateCutoffRecord[] = [
        {
          institutionName: 'Sample Medical College',
          programmeCode: 'MBBS',
          programmeName: 'MBBS',
          examinationCode: 'NEET_UG',
          admissionYear: 2026,
          closingRank: 5000,
          sourceUrl: 'https://mcc.nic.in/r1',
          isOfficialSource: true,
        },
        {
          institutionName: 'Sample Medical College',
          programmeCode: 'MBBS',
          programmeName: 'MBBS',
          examinationCode: 'NEET_UG',
          admissionYear: 2026,
          closingRank: 9000, // >15% divergence conflict
          sourceUrl: 'https://example-blog.com/r1',
          isOfficialSource: false,
        },
      ];

      const res = calculationService.computePredictions({
        dto,
        eligibility: elig,
        records: conflictingRecords,
      });

      expect(res.predictions[0].admissionChance).toBe(AdmissionChance.HIGH);
      expect(res.predictions[0].hasSourceConflict).toBe(true);
      expect(res.predictions[0].dataConfidence).toBe(
        DataConfidenceLevel.MEDIUM,
      );
    });
  });

  describe('3. AI Source Verification & Anti-Hallucination', () => {
    it('rejects fabricated out-of-bounds cutoffs and ungrounded community URLs', async () => {
      const mockPrisma = {
        educationalInstitution: {
          findMany: jest.fn().mockResolvedValue([]),
        },
      };
      const mockUrlSecurity = {
        assertSafePublicUrl: jest.fn((raw: string) =>
          Promise.resolve(new URL(raw)),
        ),
      };

      const verifier = new AdmissionSourceVerificationService(
        mockPrisma as never,
        mockUrlSecurity as never,
      );

      const result = await verifier.verifyAndFilterAiRecords({
        expectedExaminationCode: 'NEET_UG',
        expectedProgrammeCode: 'MBBS',
        groundingChunks: [
          { title: 'MCC Official', uri: 'https://mcc.nic.in/cutoffs-2026' },
        ],
        records: [
          {
            institutionName: 'Valid Official College',
            programmeCode: 'MBBS',
            programmeName: 'MBBS',
            examinationCode: 'NEET_UG',
            admissionYear: 2026,
            openingRank: 100,
            closingRank: 2500,
            sourceUrl: 'https://mcc.nic.in/cutoffs-2026',
          },
          {
            institutionName: 'Fabricated High Score College',
            programmeCode: 'MBBS',
            programmeName: 'MBBS',
            examinationCode: 'NEET_UG',
            admissionYear: 2026,
            closingScore: 999, // Impossible NEET UG score (>720)
            sourceUrl: 'https://mcc.nic.in/cutoffs-2026',
          },
          {
            institutionName: 'Community Rumor College',
            programmeCode: 'MBBS',
            programmeName: 'MBBS',
            examinationCode: 'NEET_UG',
            admissionYear: 2026,
            closingRank: 5000,
            sourceUrl: 'https://reddit.com/r/indianmedschool/cutoff',
          },
        ],
      });

      expect(result.accepted).toHaveLength(1);
      expect(result.accepted[0].institutionName).toBe('Valid Official College');
      expect(result.rejectedCount).toBe(2);
    });
  });

  describe('4. Gemini Quota Failure Fallback & Redis Caching', () => {
    it('falls back to verified DB records when Gemini throws 429 quota error', async () => {
      const fetchSpy = jest
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue({ ok: false, status: 503 } as Response);
      try {
        const mockPrisma = {
          historicalCutoff: {
            findMany: jest.fn().mockResolvedValue([
              {
                openingRank: 1000,
                closingRank: 5000,
                openingScore: null,
                closingScore: null,
                cutoffPercentage: null,
                sourceUrl: 'https://josaa.nic.in/cutoff-2026',
                academicSession: { startYear: 2026 },
                examination: {
                  code: 'JEE_MAIN',
                  rankType: { code: 'ALL_INDIA_RANK' },
                },
                counsellingRound: {
                  roundName: 'Round 5',
                  counsellingScheme: {
                    admissionCycle: {
                      authority: { code: 'JOSAA', name: 'JoSAA' },
                    },
                  },
                },
                quota: { code: 'AI', name: 'All India' },
                reservationCategory: { code: 'GEN', name: 'General' },
                offering: {
                  totalIntake: 120,
                  programme: {
                    code: 'BE_BTECH',
                    name: 'BE / B.Tech',
                    specialisation: { name: 'Computer Science' },
                  },
                  institution: {
                    id: 'inst-1',
                    canonicalName: 'NIT Surathkal',
                    state: { name: 'Karnataka' },
                    district: { name: 'Dakshina Kannada' },
                    institutionType: { name: 'Institute' },
                    ownership: { name: 'Government' },
                  },
                  feeStructures: [{ totalAnnualAmount: 150000 }],
                  seatMatrices: [{ totalApprovedSeats: 120 }],
                },
              },
            ]),
          },
        };

        const mockRedis = {
          get: jest.fn().mockResolvedValue(null),
          set: jest.fn().mockResolvedValue(undefined),
        };

        const mockGemini = {
          isConfigured: jest.fn().mockReturnValue(true),
          discoverSourcesWithGrounding: jest
            .fn()
            .mockRejectedValue(new Error('429 RESOURCE_EXHAUSTED')),
          extractStructured: jest
            .fn()
            .mockRejectedValue(new Error('429 RESOURCE_EXHAUSTED')),
        };

        const mockVerifier = {
          verifyAndFilterAiRecords: jest.fn(),
        };

        const mockUrlSecurity = {
          assertSafePublicUrl: jest.fn((raw: string) =>
            Promise.resolve(new URL(raw)),
          ),
        };

        const research = new AdmissionDataResearchService(
          mockPrisma as never,
          mockRedis as never,
          mockGemini as never,
          mockVerifier as never,
          mockUrlSecurity as never,
        );

        const dto = {
          programmeCode: 'BE_BTECH' as const,
          admissionYear: 2027,
          examinationCode: 'JEE_MAIN',
          examinationYear: 2026,
          allIndiaRank: 3200,
          category: 'GEN',
        };
        const elig = eligibilityService.evaluateEligibility(dto);

        const dataset = await research.gatherAdmissionData(dto, elig);
        expect(dataset.fallbackUsed).toBe(true);
        expect(dataset.dbRecordCount).toBe(1);
        expect(dataset.records[0].institutionName).toBe('NIT Surathkal');
        expect(dataset.researchNote).toMatch(/429 RESOURCE_EXHAUSTED/i);
      } finally {
        fetchSpy.mockRestore();
      }
    });
  });

  describe('5. Historical Backtesting (No Future Leakage)', () => {
    it('backtests 2026 cycle using only <= 2025 historical data', () => {
      const dto = {
        programmeCode: 'MBBS' as const,
        admissionYear: 2026,
        examinationCode: 'NEET_UG',
        examinationYear: 2026,
        allIndiaRank: 8000,
        category: 'GEN',
      };
      const elig = eligibilityService.evaluateEligibility(dto);

      const historicalRecords: CandidateCutoffRecord[] = [
        // College A: consistently around 12000 -> Rank 8000 should be HIGH/MODERATE
        {
          institutionName: 'College A',
          programmeCode: 'MBBS',
          programmeName: 'MBBS',
          examinationCode: 'NEET_UG',
          admissionYear: 2024,
          closingRank: 11800,
          isOfficialSource: true,
        },
        {
          institutionName: 'College A',
          programmeCode: 'MBBS',
          programmeName: 'MBBS',
          examinationCode: 'NEET_UG',
          admissionYear: 2025,
          closingRank: 12200,
          isOfficialSource: true,
        },
        {
          institutionName: 'College A',
          programmeCode: 'MBBS',
          programmeName: 'MBBS',
          examinationCode: 'NEET_UG',
          admissionYear: 2026,
          closingRank: 12100,
          isOfficialSource: true,
        },
        // College B: consistently around 2000 -> Rank 8000 should be LOW
        {
          institutionName: 'College B',
          programmeCode: 'MBBS',
          programmeName: 'MBBS',
          examinationCode: 'NEET_UG',
          admissionYear: 2024,
          closingRank: 1900,
          isOfficialSource: true,
        },
        {
          institutionName: 'College B',
          programmeCode: 'MBBS',
          programmeName: 'MBBS',
          examinationCode: 'NEET_UG',
          admissionYear: 2025,
          closingRank: 2100,
          isOfficialSource: true,
        },
        {
          institutionName: 'College B',
          programmeCode: 'MBBS',
          programmeName: 'MBBS',
          examinationCode: 'NEET_UG',
          admissionYear: 2026,
          closingRank: 2050,
          isOfficialSource: true,
        },
      ];

      const backtest = calculationService.backtestHistoricalCycle({
        targetYear: 2026,
        historicalRecords,
        dto,
        eligibility: elig,
      });

      expect(backtest.testedInstitutions).toBe(2);
      expect(backtest.exactMatchRate).toBe(1);
    });
  });
});
