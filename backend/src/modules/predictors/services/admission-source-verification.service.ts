import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { UrlSecurityService } from '../../ai/services/url-security.service';
import { type GroundedSourceChunk } from '../../ai/providers/gemini.provider';
import {
  EXAMINATIONS_REGISTRY,
  isOfficialDomain,
  UNTRUSTED_OR_COMMUNITY_DOMAINS,
} from '../predictors.constants';

export interface CandidateCutoffRecord {
  institutionName: string;
  city?: string | null;
  state?: string | null;
  institutionType?: string | null;
  ownershipType?: string | null;
  programmeCode: string;
  programmeName: string;
  specialization?: string | null;
  examinationCode: string;
  counsellingAuthority?: string | null;
  counsellingRound?: string | null;
  quota?: string | null;
  category?: string | null;
  rankType?: string | null;
  admissionYear: number;
  openingRank?: number | null;
  closingRank?: number | null;
  openingScore?: number | null;
  closingScore?: number | null;
  cutoffPercentile?: number | null;
  annualTuitionFee?: number | null;
  seatIntake?: number | null;
  sourceUrl?: string | null;
  sourceTitle?: string | null;
  publicationDate?: string | null;
  isOfficialSource?: boolean;
  isDbVerified?: boolean;
  institutionId?: string | null;
}

export interface VerifiedSourceRecord {
  title: string;
  url: string;
  domain: string;
  authorityName: string | null;
  isOfficial: boolean;
  verificationStatus: 'AUTO_VERIFIED' | 'PENDING_ADMIN_REVIEW' | 'REJECTED';
  publicationDate: string | null;
  supportingSnippet: string | null;
}

@Injectable()
export class AdmissionSourceVerificationService {
  private readonly logger = new Logger(AdmissionSourceVerificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly urlSecurity: UrlSecurityService,
  ) {}

  async verifyAndFilterAiRecords(params: {
    records: CandidateCutoffRecord[];
    groundingChunks: GroundedSourceChunk[];
    expectedExaminationCode: string;
    expectedProgrammeCode: string;
  }): Promise<{
    accepted: CandidateCutoffRecord[];
    rejectedCount: number;
    verifiedSources: VerifiedSourceRecord[];
  }> {
    const examSpec = EXAMINATIONS_REGISTRY[params.expectedExaminationCode];
    const groundedUrlSet = new Set(
      params.groundingChunks.map((c) => c.uri.trim().toLowerCase()),
    );
    const groundedDomainSet = new Set(
      params.groundingChunks
        .map((c) => {
          try {
            return new URL(c.uri).hostname.toLowerCase().replace(/^www\./, '');
          } catch {
            return '';
          }
        })
        .filter(Boolean),
    );

    const sourceMap = new Map<string, VerifiedSourceRecord>();
    const accepted: CandidateCutoffRecord[] = [];
    let rejectedCount = 0;

    // Pre-fetch verified institutions for fuzzy/canonical matching
    const verifiedInstitutions =
      await this.prisma.educationalInstitution.findMany({
        where: {
          isActive: true,
          publicationStatus: 'PUBLISHED',
        },
        select: {
          id: true,
          canonicalName: true,
          shortName: true,
          slug: true,
          state: { select: { name: true, code: true } },
          district: { select: { name: true } },
          institutionType: { select: { name: true } },
          ownership: { select: { name: true } },
        },
      });

    for (const chunk of params.groundingChunks) {
      await this.tryRegisterSource(
        chunk.uri,
        chunk.title,
        null,
        null,
        sourceMap,
      );
    }

    for (const rec of params.records) {
      if (!rec.institutionName || rec.institutionName.trim().length < 3) {
        rejectedCount++;
        continue;
      }

      // Reject records that do not match the requested examination or programme
      if (
        rec.examinationCode &&
        rec.examinationCode !== params.expectedExaminationCode
      ) {
        rejectedCount++;
        continue;
      }

      // Numeric sanity checks to block fabricated / hallucinated values
      if (rec.closingRank !== null && rec.closingRank !== undefined) {
        if (
          !Number.isFinite(rec.closingRank) ||
          rec.closingRank <= 0 ||
          rec.closingRank > 5000000
        ) {
          rejectedCount++;
          continue;
        }
      }
      if (rec.openingRank !== null && rec.openingRank !== undefined) {
        if (
          !Number.isFinite(rec.openingRank) ||
          rec.openingRank <= 0 ||
          rec.openingRank > 5000000
        ) {
          rejectedCount++;
          continue;
        }
      }
      if (
        rec.openingRank &&
        rec.closingRank &&
        rec.openingRank > rec.closingRank
      ) {
        rejectedCount++;
        continue;
      }

      if (
        rec.closingScore !== null &&
        rec.closingScore !== undefined &&
        examSpec
      ) {
        if (
          rec.closingScore < examSpec.minScore ||
          (examSpec.maxScore !== null && rec.closingScore > examSpec.maxScore)
        ) {
          rejectedCount++;
          continue;
        }
      }

      if (
        rec.cutoffPercentile !== null &&
        rec.cutoffPercentile !== undefined &&
        (rec.cutoffPercentile < 0 || rec.cutoffPercentile > 100)
      ) {
        rejectedCount++;
        continue;
      }

      if (
        rec.closingRank == null &&
        rec.closingScore == null &&
        rec.cutoffPercentile == null &&
        !rec.sourceUrl
      ) {
        rejectedCount++;
        continue;
      }

      // Source URL verification: must be present & supported by grounding or official domain
      const rawUrl = rec.sourceUrl?.trim();
      if (!rawUrl) {
        rejectedCount++;
        continue;
      }

      const sourceInfo = await this.tryRegisterSource(
        rawUrl,
        rec.sourceTitle ?? rec.institutionName,
        rec.counsellingAuthority ?? null,
        rec.publicationDate ?? null,
        sourceMap,
      );

      if (!sourceInfo || sourceInfo.verificationStatus === 'REJECTED') {
        rejectedCount++;
        continue;
      }

      // Ensure grounding actually backs the cited URL/domain when grounding chunks exist
      if (params.groundingChunks.length > 0) {
        const urlLower = rawUrl.toLowerCase();
        const isGrounded =
          groundedUrlSet.has(urlLower) ||
          groundedDomainSet.has(sourceInfo.domain) ||
          sourceInfo.isOfficial;
        if (!isGrounded) {
          rejectedCount++;
          continue;
        }
      }

      // Match against verified EducareUs directory
      const matchedInst = this.matchInstitution(
        rec.institutionName,
        verifiedInstitutions,
      );

      accepted.push({
        ...rec,
        programmeCode: params.expectedProgrammeCode,
        examinationCode: params.expectedExaminationCode,
        isOfficialSource: sourceInfo.isOfficial,
        isDbVerified: false,
        institutionId: matchedInst?.id ?? null,
        state: rec.state ?? matchedInst?.state?.name ?? null,
        city: rec.city ?? matchedInst?.district?.name ?? null,
        institutionType:
          rec.institutionType ?? matchedInst?.institutionType?.name ?? null,
        ownershipType:
          rec.ownershipType ?? matchedInst?.ownership?.name ?? null,
      });
    }

    return {
      accepted,
      rejectedCount,
      verifiedSources: Array.from(sourceMap.values()),
    };
  }

  private async tryRegisterSource(
    rawUrl: string,
    title: string,
    authorityName: string | null,
    publicationDate: string | null,
    sourceMap: Map<string, VerifiedSourceRecord>,
  ): Promise<VerifiedSourceRecord | null> {
    const key = rawUrl.trim();
    if (sourceMap.has(key)) {
      return sourceMap.get(key) ?? null;
    }

    try {
      const parsed = await this.urlSecurity.assertSafePublicUrl(key);
      const domain = parsed.hostname.toLowerCase().replace(/^www\./, '');

      if (UNTRUSTED_OR_COMMUNITY_DOMAINS.has(domain)) {
        const rejected: VerifiedSourceRecord = {
          title: title.slice(0, 290),
          url: parsed.toString().slice(0, 1000),
          domain,
          authorityName,
          isOfficial: false,
          verificationStatus: 'REJECTED',
          publicationDate,
          supportingSnippet: 'Community or social domain rejected',
        };
        sourceMap.set(key, rejected);
        return rejected;
      }

      const official = isOfficialDomain(domain);
      const record: VerifiedSourceRecord = {
        title: title.slice(0, 290),
        url: parsed.toString().slice(0, 1000),
        domain,
        authorityName,
        isOfficial: official,
        verificationStatus: official ? 'AUTO_VERIFIED' : 'PENDING_ADMIN_REVIEW',
        publicationDate,
        supportingSnippet: null,
      };
      sourceMap.set(key, record);
      return record;
    } catch (err) {
      this.logger.debug(
        `Rejected unsafe or invalid URL "${rawUrl}": ${err instanceof Error ? err.message : String(err)}`,
      );
      return null;
    }
  }

  private matchInstitution(
    name: string,
    institutions: Array<{
      id: string;
      canonicalName: string;
      shortName: string | null;
      slug: string;
      state: { name: string; code: string } | null;
      district: { name: string } | null;
      institutionType: { name: string } | null;
      ownership: { name: string } | null;
    }>,
  ) {
    const norm = this.normalizeName(name);
    if (!norm) return null;

    for (const inst of institutions) {
      const cNorm = this.normalizeName(inst.canonicalName);
      const sNorm = inst.shortName ? this.normalizeName(inst.shortName) : '';
      if (
        cNorm === norm ||
        (sNorm && sNorm === norm) ||
        (cNorm.length > 8 && (cNorm.includes(norm) || norm.includes(cNorm)))
      ) {
        return inst;
      }
    }
    return null;
  }

  private normalizeName(input: string): string {
    return input
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
}
