import { Type, type Schema } from '@google/genai';

export type SupportedImportType =
  'HISTORICAL_CUTOFFS' | 'SEAT_MATRICES' | 'EXAMINATION_SCHEDULES';

export interface DiscoveredSourceItem {
  title: string;
  authorityName: string | null;
  url: string;
  documentType: string;
  academicYear: string | null;
  counsellingRound: string | null;
  publicationDate: string | null;
  relevanceSummary: string | null;
}

export interface ExtractedCutoffRow {
  institutionCode: string | null;
  institutionName: string;
  programmeCode: string | null;
  programmeName: string;
  counsellingRound: string | null;
  quota: string;
  category: string;
  openingRank: number | null;
  closingRank: number | null;
  rankType: string | null;
  stateName: string | null;
  sourcePage: number | null;
  sourceTableRef: string | null;
}

export interface ExtractedSeatMatrixRow {
  institutionCode: string | null;
  institutionName: string;
  programmeCode: string | null;
  programmeName: string;
  counsellingRound: string | null;
  quota: string | null;
  category: string | null;
  totalSanctionedSeats: number | null;
  availableSeats: number | null;
  sourcePage: number | null;
  sourceTableRef: string | null;
}

export interface ExtractedExamScheduleRow {
  eventType: string;
  eventName: string;
  startDate: string | null;
  endDate: string | null;
  isTentative: boolean;
  notes: string | null;
  sourcePage: number | null;
}

export const CUTOFF_EXTRACTION_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    records: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          institutionCode: { type: Type.STRING, nullable: true },
          institutionName: { type: Type.STRING },
          programmeCode: { type: Type.STRING, nullable: true },
          programmeName: { type: Type.STRING },
          counsellingRound: { type: Type.STRING, nullable: true },
          quota: { type: Type.STRING },
          category: { type: Type.STRING },
          openingRank: { type: Type.INTEGER, nullable: true },
          closingRank: { type: Type.INTEGER, nullable: true },
          rankType: { type: Type.STRING, nullable: true },
          stateName: { type: Type.STRING, nullable: true },
          sourcePage: { type: Type.INTEGER, nullable: true },
          sourceTableRef: { type: Type.STRING, nullable: true },
        },
        required: ['institutionName', 'programmeName', 'quota', 'category'],
      },
    },
  },
  required: ['records'],
};

export const SEAT_MATRIX_EXTRACTION_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    records: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          institutionCode: { type: Type.STRING, nullable: true },
          institutionName: { type: Type.STRING },
          programmeCode: { type: Type.STRING, nullable: true },
          programmeName: { type: Type.STRING },
          counsellingRound: { type: Type.STRING, nullable: true },
          quota: { type: Type.STRING, nullable: true },
          category: { type: Type.STRING, nullable: true },
          totalSanctionedSeats: { type: Type.INTEGER, nullable: true },
          availableSeats: { type: Type.INTEGER, nullable: true },
          sourcePage: { type: Type.INTEGER, nullable: true },
          sourceTableRef: { type: Type.STRING, nullable: true },
        },
        required: ['institutionName', 'programmeName'],
      },
    },
  },
  required: ['records'],
};

export const EXAM_SCHEDULE_EXTRACTION_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    records: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          eventType: { type: Type.STRING },
          eventName: { type: Type.STRING },
          startDate: { type: Type.STRING, nullable: true },
          endDate: { type: Type.STRING, nullable: true },
          isTentative: { type: Type.BOOLEAN },
          notes: { type: Type.STRING, nullable: true },
          sourcePage: { type: Type.INTEGER, nullable: true },
        },
        required: ['eventType', 'eventName', 'isTentative'],
      },
    },
  },
  required: ['records'],
};

export function getExtractionSchema(importType: SupportedImportType): Schema {
  switch (importType) {
    case 'HISTORICAL_CUTOFFS':
      return CUTOFF_EXTRACTION_SCHEMA;
    case 'SEAT_MATRICES':
      return SEAT_MATRIX_EXTRACTION_SCHEMA;
    case 'EXAMINATION_SCHEDULES':
      return EXAM_SCHEDULE_EXTRACTION_SCHEMA;
  }
}
