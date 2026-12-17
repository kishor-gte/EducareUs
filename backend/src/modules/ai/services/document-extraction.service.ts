import { Injectable, Logger } from '@nestjs/common';
import * as XLSX from 'xlsx';
import { buildExtractionPrompt } from '../prompts/extraction.prompts';
import { GeminiProvider } from '../providers/gemini.provider';
import {
  getExtractionSchema,
  type SupportedImportType,
} from '../schemas/extraction.schemas';
import { AiUsageService } from './ai-usage.service';

export interface ExtractedRawRow {
  rawPayload: Record<string, unknown>;
  normalizedPayload: Record<string, unknown>;
  sourcePage: number | null;
  sourceTableRef: string | null;
  extractionMethod:
    | 'DETERMINISTIC_CSV'
    | 'DETERMINISTIC_XLSX'
    | 'GEMINI_MULTIMODAL'
    | 'GEMINI_URL_CONTEXT';
  modelIdentifier: string | null;
}

function asStr(val: unknown): string {
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  return '';
}

function parseNullableInt(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  const str = asStr(val).trim();
  if (
    !str ||
    str === '-' ||
    str === '--' ||
    str.toLowerCase() === 'na' ||
    str.toLowerCase() === 'n/a'
  ) {
    return null;
  }
  const cleaned = str.replace(/,/g, '');
  if (!/^\d+$/.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function parseNonNegativeInt(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  const str = asStr(val).trim();
  if (!str || str === '-' || str === '--') return null;
  const cleaned = str.replace(/,/g, '');
  if (!/^\d+$/.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isSafeInteger(num) && num >= 0 ? num : null;
}

function pickField(
  row: Record<string, unknown>,
  candidates: string[],
): string | null {
  const lowerMap = new Map<string, unknown>();
  for (const [k, v] of Object.entries(row)) {
    lowerMap.set(k.toLowerCase().replace(/[^a-z0-9]/g, ''), v);
  }
  for (const cand of candidates) {
    const val = lowerMap.get(cand.toLowerCase().replace(/[^a-z0-9]/g, ''));
    const strVal = asStr(val).trim();
    if (val !== undefined && val !== null && strVal !== '') {
      return strVal;
    }
  }
  return null;
}

@Injectable()
export class DocumentExtractionService {
  private readonly logger = new Logger(DocumentExtractionService.name);

  constructor(
    private readonly geminiProvider: GeminiProvider,
    private readonly usageService: AiUsageService,
  ) {}

  async extractFromDocument(params: {
    importBatchId: string;
    importType: SupportedImportType;
    buffer: Buffer;
    mimeType: string;
    fileName: string;
    sourceUrl?: string | null;
    examinationName?: string;
    academicYear: string;
    counsellingRound?: string;
    actorId?: string;
  }): Promise<ExtractedRawRow[]> {
    const isSpreadsheet =
      params.mimeType.includes('csv') ||
      params.mimeType.includes('spreadsheetml') ||
      params.fileName.toLowerCase().endsWith('.csv') ||
      params.fileName.toLowerCase().endsWith('.xlsx');

    if (isSpreadsheet) {
      return this.extractDeterministicSpreadsheet(params);
    }

    return this.extractWithGemini(params);
  }

  private extractDeterministicSpreadsheet(params: {
    importType: SupportedImportType;
    buffer: Buffer;
    mimeType: string;
    fileName: string;
  }): ExtractedRawRow[] {
    const workbook = XLSX.read(params.buffer, { type: 'buffer' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) return [];

    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: null,
    });

    const isCsv =
      params.mimeType.includes('csv') ||
      params.fileName.toLowerCase().endsWith('.csv');
    const method = isCsv ? 'DETERMINISTIC_CSV' : 'DETERMINISTIC_XLSX';

    return rows.map((row, idx) => ({
      rawPayload: row,
      normalizedPayload: this.normalizeSpreadsheetRow(params.importType, row),
      sourcePage: 1,
      sourceTableRef: `${firstSheetName}:R${idx + 2}`,
      extractionMethod: method,
      modelIdentifier: null,
    }));
  }

  private normalizeSpreadsheetRow(
    importType: SupportedImportType,
    row: Record<string, unknown>,
  ): Record<string, unknown> {
    if (importType === 'HISTORICAL_CUTOFFS') {
      return {
        institutionCode: pickField(row, [
          'institutionCode',
          'collegeCode',
          'instCode',
          'code',
        ]),
        institutionName: pickField(row, [
          'institutionName',
          'collegeName',
          'college',
          'institution',
          'institute',
        ]),
        programmeCode: pickField(row, [
          'programmeCode',
          'courseCode',
          'branchCode',
        ]),
        programmeName: pickField(row, [
          'programmeName',
          'courseName',
          'course',
          'programme',
          'branch',
        ]),
        counsellingRound: pickField(row, [
          'counsellingRound',
          'round',
          'roundName',
        ]),
        quota:
          pickField(row, ['quota', 'quotaCode', 'seatType']) ?? 'ALL_INDIA',
        category:
          pickField(row, ['category', 'categoryCode', 'reservationCategory']) ??
          'GEN',
        openingRank: parseNullableInt(
          pickField(row, ['openingRank', 'openRank', 'or']),
        ),
        closingRank: parseNullableInt(
          pickField(row, [
            'closingRank',
            'closeRank',
            'cr',
            'cutoffRank',
            'rank',
          ]),
        ),
        rankType: pickField(row, ['rankType']) ?? 'ALL_INDIA_RANK',
        stateName: pickField(row, ['state', 'stateName']),
      };
    }

    if (importType === 'SEAT_MATRICES') {
      return {
        institutionCode: pickField(row, [
          'institutionCode',
          'collegeCode',
          'instCode',
          'code',
        ]),
        institutionName: pickField(row, [
          'institutionName',
          'collegeName',
          'college',
          'institution',
        ]),
        programmeCode: pickField(row, [
          'programmeCode',
          'courseCode',
          'branchCode',
        ]),
        programmeName: pickField(row, [
          'programmeName',
          'courseName',
          'course',
          'programme',
        ]),
        counsellingRound: pickField(row, ['counsellingRound', 'round']),
        quota: pickField(row, ['quota', 'quotaCode']),
        category: pickField(row, ['category', 'categoryCode']),
        totalSanctionedSeats: parseNonNegativeInt(
          pickField(row, [
            'totalSanctionedSeats',
            'sanctionedSeats',
            'totalApprovedSeats',
            'totalSeats',
            'seats',
          ]),
        ),
        availableSeats: parseNonNegativeInt(
          pickField(row, ['availableSeats', 'vacantSeats']),
        ),
      };
    }

    return {
      eventType: (
        pickField(row, ['eventType', 'type']) ?? 'EXAM_DATE'
      ).toUpperCase(),
      eventName: pickField(row, ['eventName', 'event', 'title', 'name']),
      startDate: pickField(row, ['startDate', 'date', 'fromDate']),
      endDate: pickField(row, ['endDate', 'toDate']),
      isTentative:
        String(
          pickField(row, ['isTentative', 'tentative']) ?? 'false',
        ).toLowerCase() === 'true',
      notes: pickField(row, ['notes', 'remarks', 'description']),
    };
  }

  private async extractWithGemini(params: {
    importBatchId: string;
    importType: SupportedImportType;
    buffer: Buffer;
    mimeType: string;
    sourceUrl?: string | null;
    examinationName?: string;
    academicYear: string;
    counsellingRound?: string;
    actorId?: string;
  }): Promise<ExtractedRawRow[]> {
    const prompt = buildExtractionPrompt({
      importType: params.importType,
      examinationName: params.examinationName,
      academicYear: params.academicYear,
      counsellingRound: params.counsellingRound,
      sourceUrl: params.sourceUrl ?? undefined,
    });

    const schema = getExtractionSchema(params.importType);
    let effectiveBuffer = params.buffer;
    if (params.mimeType.includes('html')) {
      const cleanedText = params.buffer
        .toString('utf8')
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 60000);
      effectiveBuffer = Buffer.from(cleanedText, 'utf8');
    }
    const base64Data = effectiveBuffer.toString('base64');

    try {
      const result = await this.geminiProvider.extractStructured<{
        records?: Array<Record<string, unknown>>;
      }>({
        prompt,
        schema,
        inlineData: {
          data: base64Data,
          mimeType:
            params.mimeType === 'text/html' ? 'text/plain' : params.mimeType,
        },
      });

      await this.usageService.recordUsage({
        operation: `EXTRACT_${params.importType}`,
        model: result.model,
        importBatchId: params.importBatchId,
        status: 'SUCCESS',
        inputTokens: result.usage.inputTokens,
        outputTokens: result.usage.outputTokens,
        totalTokens: result.usage.totalTokens,
        latencyMs: result.usage.latencyMs,
        createdBy: params.actorId,
      });

      const records = Array.isArray(result.data?.records)
        ? result.data.records
        : [];

      return records.map((rec, idx) => ({
        rawPayload: rec,
        normalizedPayload: rec,
        sourcePage: typeof rec.sourcePage === 'number' ? rec.sourcePage : null,
        sourceTableRef:
          typeof rec.sourceTableRef === 'string'
            ? rec.sourceTableRef
            : `AI-R${idx + 1}`,
        extractionMethod: 'GEMINI_MULTIMODAL',
        modelIdentifier: result.model,
      }));
    } catch (error) {
      await this.usageService.recordUsage({
        operation: `EXTRACT_${params.importType}`,
        model: 'gemini',
        importBatchId: params.importBatchId,
        status: 'FAILED',
        errorCode: 'EXTRACTION_FAILED',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
        createdBy: params.actorId,
      });
      this.logger.error(
        `Gemini extraction failed for batch ${params.importBatchId}: ${error instanceof Error ? error.message : 'unknown'}`,
      );
      throw error;
    }
  }
}
