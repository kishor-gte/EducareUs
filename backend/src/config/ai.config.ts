import { registerAs } from '@nestjs/config';

export const aiConfig = registerAs('ai', () => ({
  geminiApiKey: process.env.GEMINI_API_KEY ?? '',
  geminiEnabled:
    (process.env.GEMINI_ENABLED ?? 'false').toLowerCase() === 'true',
  discoveryModel: process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite',
  extractionModel:
    process.env.GEMINI_EXTRACTION_MODEL ?? 'gemini-3.5-flash-lite',
  aiImportEnabled:
    (process.env.AI_IMPORT_ENABLED ?? 'true').toLowerCase() === 'true',
  requireAdminApproval:
    (process.env.AI_REQUIRE_ADMIN_APPROVAL ?? 'true').toLowerCase() === 'true',
  maxConcurrentJobs: Number(process.env.AI_MAX_CONCURRENT_JOBS ?? 3),
  maxRetries: Number(process.env.AI_MAX_RETRIES ?? 3),
  requestTimeoutMs: Number(process.env.AI_REQUEST_TIMEOUT_MS ?? 120000),
  maxDocumentSizeMb: Number(process.env.AI_MAX_DOCUMENT_SIZE_MB ?? 20),
}));
