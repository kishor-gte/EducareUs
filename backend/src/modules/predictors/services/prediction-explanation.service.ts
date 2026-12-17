import { Injectable, Logger } from '@nestjs/common';
import { Type, type Schema } from '@google/genai';
import { GeminiProvider } from '../../ai/providers/gemini.provider';
import { type CreatePredictionDto } from '../dto/predictors.dto';
import { type ComputedPredictionItem } from './prediction-calculation.service';

const EXPLANATION_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    explanations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          institutionName: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: ['institutionName', 'explanation'],
      },
    },
  },
  required: ['explanations'],
};

@Injectable()
export class PredictionExplanationService {
  private readonly logger = new Logger(PredictionExplanationService.name);

  constructor(private readonly gemini: GeminiProvider) {}

  async generateExplanations(params: {
    dto: CreatePredictionDto;
    predictions: ComputedPredictionItem[];
  }): Promise<Map<string, string>> {
    const map = new Map<string, string>();
    if (params.predictions.length === 0) return map;

    const topItems = params.predictions.slice(0, 15);

    if (this.gemini.isConfigured()) {
      try {
        const summaryLines = topItems.map((p) => {
          const cutoffInfo = p.latestCutoffRank
            ? `latest closing rank ${p.latestCutoffRank} (${p.latestCutoffYear ?? 'N/A'})`
            : p.latestCutoffPercentile !== null
              ? `latest percentile ${p.latestCutoffPercentile}% (${p.latestCutoffYear ?? 'N/A'})`
              : p.latestCutoffScore !== null
                ? `latest score ${p.latestCutoffScore} (${p.latestCutoffYear ?? 'N/A'})`
                : 'no numeric cutoff';
          return `- ${p.institutionName} | Chance: ${p.admissionChance} | Confidence: ${p.dataConfidence} | ${cutoffInfo} | ${p.trendSummary}`;
        });

        const prompt = [
          `Write a clear, 1-2 sentence admission explanation in simple language for each college below.`,
          `Rules: Do NOT guarantee admission. Do NOT invent numbers. Mention only the verified chance, data confidence, and cutoff trend provided.`,
          `Student context: Programme ${params.dto.programmeCode}, Exam ${params.dto.examinationCode}, Category ${params.dto.category}, Target Year ${params.dto.admissionYear}.`,
          ``,
          ...summaryLines,
        ].join('\n');

        const res = await this.gemini.extractStructured<{
          explanations: Array<{ institutionName: string; explanation: string }>;
        }>({
          prompt,
          schema: EXPLANATION_SCHEMA,
          temperature: 0.2,
        });

        for (const item of res.data.explanations ?? []) {
          map.set(item.institutionName.toLowerCase().trim(), item.explanation);
        }
      } catch (err) {
        this.logger.warn(
          `Gemini explanation generation failed, using deterministic fallback: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    // Fill any remaining items with deterministic, honest explanations
    for (const p of params.predictions) {
      const key = p.institutionName.toLowerCase().trim();
      if (!map.has(key)) {
        map.set(key, this.buildDeterministicExplanation(p, params.dto));
      }
    }

    return map;
  }

  private buildDeterministicExplanation(
    item: ComputedPredictionItem,
    dto: CreatePredictionDto,
  ): string {
    if (item.admissionChance === 'NOT_ELIGIBLE') {
      return `Does not meet mandatory eligibility criteria for ${dto.programmeCode}. ${item.trendSummary}`;
    }
    if (item.admissionChance === 'INSUFFICIENT_DATA') {
      return `Insufficient verified comparable cutoff records for ${dto.examinationCode} (${item.category ?? dto.category}) to classify admission chance.`;
    }
    const cutoffText = item.latestCutoffRank
      ? `latest closing rank ${item.latestCutoffRank.toLocaleString('en-IN')} (${item.latestCutoffYear ?? 'recent cycle'})`
      : item.latestCutoffPercentile !== null
        ? `latest cutoff ${item.latestCutoffPercentile}%ile (${item.latestCutoffYear ?? 'recent cycle'})`
        : item.latestCutoffScore !== null
          ? `latest cutoff score ${item.latestCutoffScore} (${item.latestCutoffYear ?? 'recent cycle'})`
          : 'available historical data';

    const chanceLabel =
      item.admissionChance === 'HIGH'
        ? 'comfortably competitive'
        : item.admissionChance === 'MODERATE'
          ? 'close to the historical boundary'
          : 'below the recent closing trend';

    return `Your ${dto.examinationCode} profile is ${chanceLabel} compared to ${cutoffText} (${item.dataConfidence.toLowerCase()} data confidence). Final allotment depends on official ${dto.admissionYear} counselling rounds.`;
  }
}
