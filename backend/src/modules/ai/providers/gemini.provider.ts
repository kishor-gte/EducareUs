import { GoogleGenAI, type Schema } from '@google/genai';
import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { AppException, ErrorCode } from '../../../common';
import { aiConfig } from '../../../config/ai.config';

export interface GeminiUsageMetrics {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  latencyMs: number;
}

export interface GroundedSourceChunk {
  title: string;
  uri: string;
}

export interface GeminiDiscoveryResult {
  text: string;
  groundingChunks: GroundedSourceChunk[];
  webSearchQueries: string[];
  model: string;
  usage: GeminiUsageMetrics;
}

export interface GeminiStructuredResult<T> {
  data: T;
  model: string;
  usage: GeminiUsageMetrics;
}

@Injectable()
export class GeminiProvider {
  private readonly logger = new Logger(GeminiProvider.name);
  private client: GoogleGenAI | null = null;

  constructor(
    @Inject(aiConfig.KEY)
    private readonly cfg: ConfigType<typeof aiConfig>,
  ) {}

  isConfigured(): boolean {
    return this.cfg.geminiEnabled && Boolean(this.cfg.geminiApiKey?.trim());
  }

  private getClient(): GoogleGenAI {
    if (!this.cfg.geminiEnabled) {
      throw new AppException('Gemini AI integration is currently disabled', {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        code: ErrorCode.PROVIDER_UNAVAILABLE,
      });
    }
    if (!this.cfg.geminiApiKey?.trim()) {
      throw new AppException('Gemini API key is not configured', {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        code: ErrorCode.PROVIDER_UNAVAILABLE,
      });
    }
    if (!this.client) {
      this.client = new GoogleGenAI({ apiKey: this.cfg.geminiApiKey.trim() });
    }
    return this.client;
  }

  private getCandidateModels(primary: string): string[] {
    return Array.from(
      new Set(
        [primary, 'gemini-3.5-flash-lite', 'gemini-3.5-flash'].filter(Boolean),
      ),
    );
  }

  private isModelNotFoundError(error: unknown): boolean {
    const msg = (error instanceof Error ? error.message : '').toLowerCase();
    return (
      msg.includes('not found') ||
      msg.includes('404') ||
      msg.includes('not supported')
    );
  }

  private classifyAndThrow(error: unknown): never {
    if (error instanceof AppException) {
      throw error;
    }

    const message =
      error instanceof Error ? error.message : 'Unknown Gemini API error';
    const lower = message.toLowerCase();
    this.logger.error(`Gemini API error: ${message}`);

    if (
      lower.includes('api key') ||
      lower.includes('unauthenticated') ||
      lower.includes('401') ||
      lower.includes('403') ||
      lower.includes('permission_denied')
    ) {
      throw new AppException(
        'Gemini authentication failed. Verify GEMINI_API_KEY configuration.',
        {
          statusCode: HttpStatus.BAD_GATEWAY,
          code: ErrorCode.PROVIDER_UNAVAILABLE,
        },
      );
    }

    if (
      lower.includes('429') ||
      lower.includes('quota') ||
      lower.includes('resource_exhausted') ||
      lower.includes('rate limit')
    ) {
      throw new AppException(
        'Gemini API quota or rate limit exceeded. Please retry later.',
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          code: ErrorCode.RATE_LIMIT_EXCEEDED,
        },
      );
    }

    if (lower.includes('not found') || lower.includes('404')) {
      throw new AppException(
        `Configured Gemini model is unavailable or unsupported (${message}).`,
        {
          statusCode: HttpStatus.BAD_GATEWAY,
          code: ErrorCode.PROVIDER_UNAVAILABLE,
        },
      );
    }

    if (lower.includes('abort') || lower.includes('timeout')) {
      throw new AppException('Gemini API request timed out.', {
        statusCode: HttpStatus.GATEWAY_TIMEOUT,
        code: ErrorCode.PROVIDER_UNAVAILABLE,
      });
    }

    this.logger.error(`Gemini API call failed: ${message}`);
    throw new AppException('Gemini AI service is temporarily unavailable.', {
      statusCode: HttpStatus.BAD_GATEWAY,
      code: ErrorCode.PROVIDER_UNAVAILABLE,
    });
  }

  private async withRetry<T>(fn: () => Promise<T>): Promise<T> {
    const maxRetries = Math.max(0, this.cfg.maxRetries);
    let lastError: unknown;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message.toLowerCase() : '';
        const retryable =
          msg.includes('429') ||
          msg.includes('503') ||
          msg.includes('500') ||
          msg.includes('timeout') ||
          msg.includes('econnreset');
        if (!retryable || attempt === maxRetries) {
          break;
        }
        const delayMs = Math.min(1000 * 2 ** attempt, 10000);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }

    this.classifyAndThrow(lastError);
  }

  async testConnection(): Promise<{
    connected: boolean;
    model: string;
    latencyMs: number;
  }> {
    const client = this.getClient();
    const candidates = this.getCandidateModels(this.cfg.discoveryModel);
    const start = Date.now();
    let lastError: unknown;

    for (const model of candidates) {
      try {
        await client.models.generateContent({
          model,
          contents: 'Reply with OK.',
          config: {
            maxOutputTokens: 8,
            abortSignal: AbortSignal.timeout(
              Math.min(this.cfg.requestTimeoutMs, 15000),
            ),
          },
        });
        return {
          connected: true,
          model,
          latencyMs: Date.now() - start,
        };
      } catch (error) {
        lastError = error;
        if (!this.isModelNotFoundError(error)) {
          this.classifyAndThrow(error);
        }
      }
    }

    this.classifyAndThrow(lastError);
  }

  async discoverSourcesWithGrounding(
    prompt: string,
  ): Promise<GeminiDiscoveryResult> {
    const client = this.getClient();
    const candidates = this.getCandidateModels(this.cfg.discoveryModel);
    const start = Date.now();
    let lastError: unknown;

    for (const model of candidates) {
      try {
        return await this.withRetry(async () => {
          const response = await client.models.generateContent({
            model,
            contents: prompt,
            config: {
              tools: [{ googleSearch: {} }],
              temperature: 0.1,
              abortSignal: AbortSignal.timeout(this.cfg.requestTimeoutMs),
            },
          });

          const candidate = response.candidates?.[0];
          const groundingMeta = candidate?.groundingMetadata;
          const chunks: GroundedSourceChunk[] = [];

          if (Array.isArray(groundingMeta?.groundingChunks)) {
            for (const chunk of groundingMeta.groundingChunks) {
              if (chunk.web?.uri) {
                chunks.push({
                  title: chunk.web.title ?? chunk.web.uri,
                  uri: chunk.web.uri,
                });
              }
            }
          }

          const usageMeta = response.usageMetadata;
          return {
            text: response.text ?? '',
            groundingChunks: chunks,
            webSearchQueries: groundingMeta?.webSearchQueries ?? [],
            model,
            usage: {
              inputTokens: usageMeta?.promptTokenCount ?? 0,
              outputTokens: usageMeta?.candidatesTokenCount ?? 0,
              totalTokens: usageMeta?.totalTokenCount ?? 0,
              latencyMs: Date.now() - start,
            },
          };
        });
      } catch (error) {
        lastError = error;
        if (!this.isModelNotFoundError(error)) {
          throw error;
        }
        this.logger.warn(
          `Model ${model} unavailable for discovery, trying fallback...`,
        );
      }
    }

    this.classifyAndThrow(lastError);
  }

  async extractStructured<T>(params: {
    prompt: string;
    schema: Schema;
    inlineData?: { data: string; mimeType: string };
    useUrlContext?: boolean;
    temperature?: number;
  }): Promise<GeminiStructuredResult<T>> {
    const client = this.getClient();
    const candidates = this.getCandidateModels(this.cfg.extractionModel);
    const start = Date.now();
    let lastError: unknown;

    for (const model of candidates) {
      try {
        return await this.withRetry(async () => {
          const contents = params.inlineData
            ? [
                {
                  inlineData: {
                    data: params.inlineData.data,
                    mimeType: params.inlineData.mimeType,
                  },
                },
                params.prompt,
              ]
            : params.prompt;

          const response = await client.models.generateContent({
            model,
            contents,
            config: {
              temperature: params.temperature ?? 0,
              responseMimeType: 'application/json',
              responseSchema: params.schema,
              ...(params.useUrlContext ? { tools: [{ urlContext: {} }] } : {}),
              abortSignal: AbortSignal.timeout(this.cfg.requestTimeoutMs),
            },
          });

          const rawText = response.text ?? '{}';
          const parsed = JSON.parse(rawText) as T;
          const usageMeta = response.usageMetadata;

          return {
            data: parsed,
            model,
            usage: {
              inputTokens: usageMeta?.promptTokenCount ?? 0,
              outputTokens: usageMeta?.candidatesTokenCount ?? 0,
              totalTokens: usageMeta?.totalTokenCount ?? 0,
              latencyMs: Date.now() - start,
            },
          };
        });
      } catch (error) {
        lastError = error;
        if (!this.isModelNotFoundError(error)) {
          throw error;
        }
        this.logger.warn(
          `Model ${model} unavailable for extraction, trying fallback...`,
        );
      }
    }

    this.classifyAndThrow(lastError);
  }
}
