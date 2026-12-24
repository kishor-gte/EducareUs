import { createHash } from 'node:crypto';

export const SCHOLARSHIP_EXAM_QUEUE = 'scholarship-exam-lifecycle';

export type ScholarshipExamJobName =
  'attempt-deadline-submit' | 'exam-reminder';

export interface ScholarshipExamJobPayload {
  examId: string;
  attemptId?: string;
}

export const DEFAULT_SCHOLARSHIP_CATEGORIES: ReadonlyArray<{
  name: string;
  description: string;
}> = [
  {
    name: 'General Knowledge',
    description: 'Static GK, India, world facts, awards, and milestones.',
  },
  {
    name: 'Current Affairs',
    description: 'Recent national, international, science, and policy news.',
  },
  {
    name: 'Mathematics',
    description: 'Algebra, calculus, geometry, probability, and trigonometry.',
  },
  {
    name: 'Science',
    description: 'Physics, chemistry, biology, and environmental science.',
  },
  {
    name: 'English',
    description: 'Grammar, comprehension, vocabulary, and verbal ability.',
  },
  {
    name: 'Logical Reasoning',
    description: 'Puzzles, syllogisms, series, and analytical reasoning.',
  },
  {
    name: 'Quantitative Aptitude',
    description: 'Data interpretation, percentages, ratios, and speed math.',
  },
  {
    name: 'Computer Science',
    description: 'Operating systems, DBMS, networks, and CS fundamentals.',
  },
  {
    name: 'Programming',
    description: 'Data structures, algorithms, and coding concepts.',
  },
  {
    name: 'Engineering',
    description: 'Core engineering aptitude and technical fundamentals.',
  },
  {
    name: 'Medical',
    description: 'Human physiology, anatomy, biology, and medical aptitude.',
  },
  {
    name: 'Commerce',
    description: 'Accountancy, economics, finance, and business studies.',
  },
  {
    name: 'Arts and Humanities',
    description: 'History, geography, political science, and sociology.',
  },
  {
    name: 'Agriculture',
    description: 'Agronomy, soil science, horticulture, and rural economy.',
  },
  {
    name: 'Law',
    description: 'Constitutional law, legal reasoning, and jurisprudence.',
  },
  {
    name: 'Management',
    description: 'Business strategy, marketing, HR, and operations.',
  },
  {
    name: 'Banking',
    description: 'Banking awareness, financial markets, and RBI norms.',
  },
  {
    name: 'Competitive Examinations',
    description: 'Cross-domain aptitude tests for national and state exams.',
  },
  {
    name: 'School Education',
    description: 'Foundational exams for Class 10, 11, and 12 students.',
  },
  {
    name: 'General Scholarship Examinations',
    description: 'All-round merit tests for EducareUs scholarships.',
  },
];

export const OBJECTIVE_QUESTION_TYPES = new Set([
  'MCQ_SINGLE',
  'MCQ_MULTI',
  'TRUE_FALSE',
  'NUMERICAL',
]);

export function slugifyText(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || `item-${Date.now()}`;
}

export function computeQuestionHash(
  questionText: string,
  questionType: string,
): string {
  const normalized = `${questionType}:${questionText
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()}`;
  return createHash('sha256').update(normalized, 'utf8').digest('hex');
}

export function maskBankAccount(accountNumber: string): string {
  const clean = accountNumber.replace(/\s+/g, '');
  if (clean.length <= 4) return '••••';
  return `${'•'.repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`;
}

export function maskIfscCode(ifsc: string): string {
  const clean = ifsc.trim().toUpperCase();
  if (clean.length <= 4) return '••••';
  return `${clean.slice(0, 4)}••••${clean.slice(-2)}`;
}

export function maskUpiId(upi: string): string {
  const clean = upi.trim();
  const atIdx = clean.indexOf('@');
  if (atIdx <= 1) return '••••';
  return `${clean.slice(0, 2)}••••${clean.slice(atIdx)}`;
}

export function getEncryptionKeyMaterial(): string {
  const key =
    process.env.SCHOLARSHIP_ENCRYPTION_KEY?.trim() ||
    process.env.JWT_ACCESS_SECRET?.trim() ||
    process.env.ENCRYPTION_KEY?.trim() ||
    '';
  if (!key) {
    throw new Error(
      'Missing SCHOLARSHIP_ENCRYPTION_KEY or JWT_ACCESS_SECRET for encrypting financial data.',
    );
  }
  return key;
}

export function deterministicShuffle<T>(items: T[], seed?: string): T[] {
  const arr = [...items];
  if (arr.length <= 1) return arr;
  let state = seed
    ? createHash('sha256').update(seed).digest().readUInt32BE(0)
    : Math.floor(Math.random() * 0xffffffff);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const j = state % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
