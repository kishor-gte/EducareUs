import * as XLSX from 'xlsx';
import { AppException } from '../../../common';
import { GeminiProvider } from '../providers/gemini.provider';
import type { AiUsageService } from '../services/ai-usage.service';
import { DocumentExtractionService } from '../services/document-extraction.service';
import { DocumentFetcherService } from '../services/document-fetcher.service';
import {
  isPrivateOrReservedIp,
  UrlSecurityService,
} from '../services/url-security.service';

describe('AI Data Engine Unit Tests', () => {
  const urlSecurity = new UrlSecurityService();
  const baseAiCfg = {
    geminiApiKey: '',
    geminiEnabled: false,
    discoveryModel: 'gemini-2.5-flash',
    extractionModel: 'gemini-2.5-flash',
    aiImportEnabled: true,
    requireAdminApproval: true,
    maxConcurrentJobs: 3,
    maxRetries: 1,
    requestTimeoutMs: 10000,
    maxDocumentSizeMb: 5,
  };

  describe('UrlSecurityService (SSRF Protection)', () => {
    it('identifies private and reserved IP ranges', () => {
      expect(isPrivateOrReservedIp('127.0.0.1')).toBe(true);
      expect(isPrivateOrReservedIp('10.0.0.5')).toBe(true);
      expect(isPrivateOrReservedIp('172.16.0.1')).toBe(true);
      expect(isPrivateOrReservedIp('192.168.1.10')).toBe(true);
      expect(isPrivateOrReservedIp('169.254.169.254')).toBe(true);
      expect(isPrivateOrReservedIp('::1')).toBe(true);
      expect(isPrivateOrReservedIp('8.8.8.8')).toBe(false);
    });

    it('rejects localhost, private IPs, and non-HTTP schemes', async () => {
      await expect(
        urlSecurity.assertSafePublicUrl('http://localhost:4000/api'),
      ).rejects.toThrow(AppException);
      await expect(
        urlSecurity.assertSafePublicUrl('http://127.0.0.1/admin'),
      ).rejects.toThrow(AppException);
      await expect(
        urlSecurity.assertSafePublicUrl(
          'http://169.254.169.254/latest/meta-data',
        ),
      ).rejects.toThrow(AppException);
      await expect(
        urlSecurity.assertSafePublicUrl('file:///etc/passwd'),
      ).rejects.toThrow(AppException);
    });
  });

  describe('DocumentFetcherService (File Signature Validation)', () => {
    const fetcher = new DocumentFetcherService(baseAiCfg, urlSecurity);

    it('accepts valid PDF signature and rejects spoofed PDF or MZ executable', () => {
      const validPdf = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj', 'ascii');
      expect(fetcher.validateFileSignature(validPdf, 'cutoff.pdf')).toBe(
        'application/pdf',
      );

      const spoofedPdf = Buffer.from('NOT_A_PDF_FILE', 'ascii');
      expect(() =>
        fetcher.validateFileSignature(spoofedPdf, 'cutoff.pdf'),
      ).toThrow(AppException);

      const exeBuffer = Buffer.from([0x4d, 0x5a, 0x90, 0x00]);
      expect(() =>
        fetcher.validateFileSignature(exeBuffer, 'malware.pdf'),
      ).toThrow(AppException);
    });
  });

  describe('DocumentExtractionService (Deterministic CSV/XLSX)', () => {
    const mockGemini = {} as GeminiProvider;
    const mockUsage = {
      recordUsage: () => Promise.resolve(),
    } as unknown as AiUsageService;
    const extractor = new DocumentExtractionService(mockGemini, mockUsage);

    it('extracts Historical Cutoffs from CSV without calling Gemini and preserves null ranks', async () => {
      const csv = [
        'institutionCode,institutionName,programmeCode,programmeName,round,quota,category,openingRank,closingRank',
        'E001,RV College of Engineering,CS,Computer Science,Round 1,STATE,GM,-,1250',
        'E002,BMS College of Engineering,EC,Electronics,Round 1,STATE,2AG,900,2400',
      ].join('\n');

      const rows = await extractor.extractFromDocument({
        importBatchId: 'batch-1',
        importType: 'HISTORICAL_CUTOFFS',
        buffer: Buffer.from(csv, 'utf8'),
        mimeType: 'text/csv',
        fileName: 'kcet-2025.csv',
        academicYear: '2025',
      });

      expect(rows).toHaveLength(2);
      expect(rows[0].extractionMethod).toBe('DETERMINISTIC_CSV');
      expect(rows[0].normalizedPayload.openingRank).toBeNull();
      expect(rows[0].normalizedPayload.closingRank).toBe(1250);
      expect(rows[1].normalizedPayload.openingRank).toBe(900);
      expect(rows[1].normalizedPayload.closingRank).toBe(2400);
    });

    it('extracts Seat Matrices from XLSX deterministically', async () => {
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet([
        {
          institutionName: 'Bangalore Medical College',
          programmeName: 'MBBS',
          totalSanctionedSeats: 250,
          availableSeats: 42,
        },
      ]);
      XLSX.utils.book_append_sheet(wb, ws, 'Seats');
      const xlsxBuf = XLSX.write(wb, {
        type: 'buffer',
        bookType: 'xlsx',
      }) as Buffer;

      const rows = await extractor.extractFromDocument({
        importBatchId: 'batch-2',
        importType: 'SEAT_MATRICES',
        buffer: xlsxBuf,
        mimeType:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        fileName: 'seats.xlsx',
        academicYear: '2026',
      });

      expect(rows).toHaveLength(1);
      expect(rows[0].extractionMethod).toBe('DETERMINISTIC_XLSX');
      expect(rows[0].normalizedPayload.totalSanctionedSeats).toBe(250);
      expect(rows[0].normalizedPayload.availableSeats).toBe(42);
    });
  });

  describe('GeminiProvider (Configuration & Graceful Failure)', () => {
    it('throws meaningful error when Gemini is disabled or API key is missing', async () => {
      const disabledProvider = new GeminiProvider(baseAiCfg);
      expect(disabledProvider.isConfigured()).toBe(false);
      await expect(disabledProvider.testConnection()).rejects.toThrow(
        'Gemini AI integration is currently disabled',
      );

      const missingKeyProvider = new GeminiProvider({
        ...baseAiCfg,
        geminiEnabled: true,
        geminiApiKey: '',
      });
      await expect(missingKeyProvider.testConnection()).rejects.toThrow(
        'Gemini API key is not configured',
      );
    });
  });
});
