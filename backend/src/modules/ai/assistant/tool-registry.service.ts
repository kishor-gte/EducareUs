import { Injectable } from '@nestjs/common';

export type ToolRiskLevel = 1 | 2 | 3 | 4;

export interface AssistantToolDefinition {
  name: string;
  description: string;
  module:
    'institutions' | 'academics' | 'examinations' | 'admissions' | 'system';
  riskLevel: ToolRiskLevel;
  requiresConfirmation: boolean;
}

@Injectable()
export class ToolRegistryService {
  private readonly tools: AssistantToolDefinition[] = [
    {
      name: 'getInstitutionStats',
      description:
        'Get verified institution, university, and education board counts.',
      module: 'institutions',
      riskLevel: 1,
      requiresConfirmation: false,
    },
    {
      name: 'getAcademicStats',
      description:
        'Get academic programmes, levels, streams, and disciplines counts.',
      module: 'academics',
      riskLevel: 1,
      requiresConfirmation: false,
    },
    {
      name: 'getExaminationStats',
      description: 'Get examination, session, and schedule counts.',
      module: 'examinations',
      riskLevel: 1,
      requiresConfirmation: false,
    },
    {
      name: 'getAdmissionStats',
      description:
        'Get historical cutoff, seat matrix, and counselling round counts.',
      module: 'admissions',
      riskLevel: 1,
      requiresConfirmation: false,
    },
    {
      name: 'runGlobalDataQualityAudit',
      description:
        'Audit data quality across institutions, academics, examinations, and admissions.',
      module: 'system',
      riskLevel: 1,
      requiresConfirmation: false,
    },
    {
      name: 'prepareCutoffImport',
      description:
        'Prepare an official historical cutoff import batch (requires confirmation).',
      module: 'admissions',
      riskLevel: 2,
      requiresConfirmation: true,
    },
  ];

  listCapabilities() {
    return this.tools;
  }

  getTool(name: string): AssistantToolDefinition | undefined {
    return this.tools.find((t) => t.name === name);
  }
}
