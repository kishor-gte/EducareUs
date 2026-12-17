export const PREDICTOR_METHODOLOGY_VERSION = 'v1.0.0';
export const PREDICTOR_QUEUE_NAME = 'college-predictor';

export const PREDICTOR_CACHE_TTLS = {
  LATEST_RESEARCH_SEC: 6 * 60 * 60, // 6 hours
  HISTORICAL_DATA_SEC: 7 * 24 * 60 * 60, // 7 days
  PREDICTION_RESULT_SEC: 30 * 60, // 30 minutes
} as const;

export const SUPPORTED_PROGRAMME_CODES = [
  'MBBS',
  'MD_MEDICAL',
  'BDS',
  'MDS',
  'BHMS',
  'MD_HOMOEOPATHY',
  'BAMS',
  'MD_AYURVEDA',
  'MS_AYURVEDA',
  'BBA',
  'BBM',
  'MBA',
  'BE_BTECH',
  'MTECH',
  'BCA',
  'MCA',
] as const;

export type SupportedProgrammeCode = (typeof SUPPORTED_PROGRAMME_CODES)[number];

export type ProgrammeDomainCategory =
  | 'MEDICAL'
  | 'DENTAL'
  | 'HOMOEOPATHY'
  | 'AYURVEDA'
  | 'MANAGEMENT'
  | 'ENGINEERING'
  | 'COMPUTER_APPLICATIONS';

export type ScoreInputMode = 'RANK' | 'SCORE' | 'PERCENTILE' | 'PERCENTAGE';

export interface ExaminationRuleSpec {
  code: string;
  name: string;
  shortName: string;
  maxScore: number | null;
  minScore: number;
  allowsNegativeMarks: boolean;
  supportsRank: boolean;
  supportsScore: boolean;
  supportsPercentile: boolean;
  supportsStateRank: boolean;
  supportsCategoryRank: boolean;
  counsellingAuthorities: string[];
}

export interface CounsellingAuthoritySpec {
  code: string;
  name: string;
  scope: 'NATIONAL' | 'STATE' | 'UNIVERSITY';
  stateCode?: string;
  quotas: { code: string; name: string }[];
  categories: { code: string; name: string }[];
  rounds: string[];
}

export interface SupportedProgrammeSpec {
  code: SupportedProgrammeCode;
  name: string;
  shortName: string;
  category: ProgrammeDomainCategory;
  educationLevel: 'UG' | 'PG';
  supportedExaminations: string[];
  defaultExamination: string;
  requiresClass12: boolean;
  requiresGraduation: boolean;
  requiresMathEligibility: boolean;
  supportsSpecialization: boolean;
  supportsWorkExperience: boolean;
  supportsGatePaper: boolean;
  supportsClass12Stream: boolean;
  supportsSubjectMarks: boolean;
  supportsHomeStateEligibility: boolean;
}

export const CENTRAL_CATEGORIES = [
  { code: 'GEN', name: 'General / Unreserved (UR)' },
  { code: 'EWS', name: 'Economically Weaker Section (EWS)' },
  { code: 'OBC_NCL', name: 'OBC-NCL (Central List)' },
  { code: 'SC', name: 'Scheduled Caste (SC)' },
  { code: 'ST', name: 'Scheduled Tribe (ST)' },
];

export const KARNATAKA_CATEGORIES = [
  { code: 'GM', name: 'General Merit (GM)' },
  { code: '1G', name: 'Category 1 (1G)' },
  { code: '2AG', name: 'Category 2A (2AG)' },
  { code: '2BG', name: 'Category 2B (2BG)' },
  { code: '3AG', name: 'Category 3A (3AG)' },
  { code: '3BG', name: 'Category 3B (3BG)' },
  { code: 'SCG', name: 'Scheduled Caste (SCG)' },
  { code: 'STG', name: 'Scheduled Tribe (STG)' },
];

export const MAHARASHTRA_CATEGORIES = [
  { code: 'OPEN', name: 'Open / General' },
  { code: 'OBC', name: 'OBC' },
  { code: 'SC', name: 'SC' },
  { code: 'ST', name: 'ST' },
  { code: 'VJ_DT', name: 'VJ / DT(A)' },
  { code: 'NT_B', name: 'NT-B / NT-C / NT-D' },
  { code: 'SEBC', name: 'SEBC / EWS' },
];

export const WEST_BENGAL_CATEGORIES = [
  { code: 'OPEN', name: 'Open / General' },
  { code: 'OBC_A', name: 'OBC-A' },
  { code: 'OBC_B', name: 'OBC-B' },
  { code: 'SC', name: 'SC' },
  { code: 'ST', name: 'ST' },
  { code: 'EWS', name: 'EWS' },
];

export const COUNSELLING_AUTHORITIES: Record<string, CounsellingAuthoritySpec> =
  {
    MCC: {
      code: 'MCC',
      name: 'Medical Counselling Committee (MCC)',
      scope: 'NATIONAL',
      quotas: [
        { code: 'AIQ', name: '15% All India Quota (AIQ)' },
        {
          code: 'CENTRAL_UNIVERSITY',
          name: 'Central University / AIIMS / JIPMER',
        },
        { code: 'DEEMED', name: 'Deemed Universities' },
        { code: 'ESIC', name: 'ESIC Insured Persons Quota' },
        { code: 'AFMC', name: 'AFMC / Armed Forces' },
      ],
      categories: CENTRAL_CATEGORIES,
      rounds: ['Round 1', 'Round 2', 'Round 3', 'Stray Vacancy'],
    },
    STATE_MEDICAL: {
      code: 'STATE_MEDICAL',
      name: 'State Medical / Dental Counselling Authority',
      scope: 'STATE',
      quotas: [
        { code: 'STATE_QUOTA', name: '85% State Domicile Quota' },
        { code: 'MANAGEMENT', name: 'Private / Management Quota' },
        { code: 'NRI', name: 'NRI Quota' },
      ],
      categories: [
        ...CENTRAL_CATEGORIES,
        { code: 'BC', name: 'State Backward Class (BC/OBC)' },
      ],
      rounds: ['Round 1', 'Round 2', 'Mop-Up Round', 'Stray Vacancy'],
    },
    AIIMS_INICET: {
      code: 'AIIMS_INICET',
      name: 'AIIMS / INI-CET Central Counselling',
      scope: 'NATIONAL',
      quotas: [
        { code: 'INI_OPEN', name: 'INI-CET Open / Institutional' },
        { code: 'SPONSORED', name: 'Sponsored / Foreign National' },
      ],
      categories: CENTRAL_CATEGORIES,
      rounds: ['Mock Round', 'Round 1', 'Round 2', 'Open Round'],
    },
    AACCC: {
      code: 'AACCC',
      name: 'AYUSH Admissions Central Counseling Committee (AACCC)',
      scope: 'NATIONAL',
      quotas: [
        { code: 'AIQ', name: '15% All India Quota (AIQ)' },
        {
          code: 'CENTRAL_UNIVERSITY',
          name: 'Central Universities / National Institutes',
        },
        { code: 'DEEMED', name: 'Deemed Universities (AYUSH)' },
      ],
      categories: CENTRAL_CATEGORIES,
      rounds: ['Round 1', 'Round 2', 'Round 3', 'Stray Vacancy'],
    },
    STATE_AYUSH: {
      code: 'STATE_AYUSH',
      name: 'State AYUSH Counselling Authority',
      scope: 'STATE',
      quotas: [
        { code: 'STATE_QUOTA', name: '85% State Quota' },
        { code: 'MANAGEMENT', name: 'Private / Management Quota' },
      ],
      categories: CENTRAL_CATEGORIES,
      rounds: ['Round 1', 'Round 2', 'Mop-Up Round'],
    },
    JOSAA: {
      code: 'JOSAA',
      name: 'Joint Seat Allocation Authority (JoSAA)',
      scope: 'NATIONAL',
      quotas: [
        { code: 'AI', name: 'All India (AI) — IITs / IIITs / GFTIs' },
        { code: 'HS', name: 'Home State (HS) — NITs' },
        { code: 'OS', name: 'Other State (OS) — NITs' },
        { code: 'FEMALE_ONLY', name: 'Female-Only Supernumerary' },
      ],
      categories: CENTRAL_CATEGORIES,
      rounds: ['Round 1', 'Round 2', 'Round 3', 'Round 4', 'Round 5'],
    },
    CSAB: {
      code: 'CSAB',
      name: 'Central Seat Allocation Board (CSAB Special)',
      scope: 'NATIONAL',
      quotas: [
        { code: 'AI', name: 'All India (AI)' },
        { code: 'HS', name: 'Home State (HS)' },
        { code: 'OS', name: 'Other State (OS)' },
      ],
      categories: CENTRAL_CATEGORIES,
      rounds: ['CSAB Special Round 1', 'CSAB Special Round 2'],
    },
    KEA: {
      code: 'KEA',
      name: 'Karnataka Examinations Authority (KEA)',
      scope: 'STATE',
      stateCode: 'KA',
      quotas: [
        { code: 'STATE_QUOTA', name: 'Karnataka State Quota' },
        { code: 'HK', name: 'Hyderabad-Karnataka (371J) Quota' },
        { code: 'SNQ', name: 'Supernumerary Quota (SNQ)' },
        { code: 'MANAGEMENT', name: 'Private / Management Quota' },
      ],
      categories: KARNATAKA_CATEGORIES,
      rounds: ['Round 1', 'Round 2', 'Second Extended Round'],
    },
    COMEDK: {
      code: 'COMEDK',
      name: 'COMEDK UGET Counselling',
      scope: 'STATE',
      stateCode: 'KA',
      quotas: [
        { code: 'GM_COMEDK', name: 'COMEDK General Merit' },
        { code: 'HK_COMEDK', name: 'COMEDK Kalyana Karnataka (HK)' },
      ],
      categories: [{ code: 'GM', name: 'General Merit (GM)' }],
      rounds: ['Round 1', 'Round 2', 'Round 3'],
    },
    MAHACET: {
      code: 'MAHACET',
      name: 'Maharashtra State CET Cell (CAP)',
      scope: 'STATE',
      stateCode: 'MH',
      quotas: [
        { code: 'HOME_UNIVERSITY', name: 'Home University (HU)' },
        { code: 'OTHER_THAN_HU', name: 'Other Than Home University (OHU)' },
        { code: 'AI_CAP', name: 'All India (AI) CAP Seats' },
        { code: 'TFWS', name: 'Tuition Fee Waiver Scheme (TFWS)' },
      ],
      categories: MAHARASHTRA_CATEGORIES,
      rounds: ['CAP Round 1', 'CAP Round 2', 'CAP Round 3'],
    },
    WBJEEB: {
      code: 'WBJEEB',
      name: 'West Bengal Joint Entrance Examinations Board (WBJEEB)',
      scope: 'STATE',
      stateCode: 'WB',
      quotas: [
        { code: 'HOME_STATE', name: 'West Bengal Domicile Quota' },
        { code: 'ALL_INDIA', name: 'All India / Open Quota' },
        { code: 'TFW', name: 'Tuition Fee Waiver (TFW)' },
      ],
      categories: WEST_BENGAL_CATEGORIES,
      rounds: ['Round 1', 'Round 2', 'Mop-Up Round'],
    },
    CCMT: {
      code: 'CCMT',
      name: 'Centralized Counselling for M.Tech/M.Arch/M.Plan (CCMT)',
      scope: 'NATIONAL',
      quotas: [
        { code: 'REGULAR', name: 'Regular GATE Seat' },
        { code: 'SPONSORED', name: 'Sponsored / Part-Time' },
      ],
      categories: CENTRAL_CATEGORIES,
      rounds: [
        'Round 1',
        'Round 2',
        'Round 3',
        'Special Round 1',
        'Special Round 2',
      ],
    },
    COAP: {
      code: 'COAP',
      name: 'Common Offer Acceptance Portal (COAP — IITs/IISc)',
      scope: 'NATIONAL',
      quotas: [{ code: 'REGULAR', name: 'GATE Regular Admission' }],
      categories: CENTRAL_CATEGORIES,
      rounds: ['Round 1', 'Round 2', 'Round 3', 'Round 4', 'Round 5'],
    },
    NIMCET: {
      code: 'NIMCET',
      name: 'NIMCET Centralised Counselling (NITs / IIITs)',
      scope: 'NATIONAL',
      quotas: [{ code: 'AI', name: 'All India (AI)' }],
      categories: CENTRAL_CATEGORIES,
      rounds: ['Round 1', 'Round 2', 'Round 3', 'Special Round'],
    },
    CUET_PORTAL: {
      code: 'CUET_PORTAL',
      name: 'University / CUET Centralised Admission Portal',
      scope: 'UNIVERSITY',
      quotas: [
        { code: 'AI', name: 'All India / Unreserved' },
        { code: 'STATE_QUOTA', name: 'State University Domicile' },
      ],
      categories: CENTRAL_CATEGORIES,
      rounds: ['Merit List 1', 'Merit List 2', 'Merit List 3', 'Spot Round'],
    },
    INSTITUTION_DIRECT: {
      code: 'INSTITUTION_DIRECT',
      name: 'Institute / University / Management Admission Process',
      scope: 'UNIVERSITY',
      quotas: [
        { code: 'OPEN', name: 'Open / Merit' },
        { code: 'STATE_QUOTA', name: 'State Quota' },
        { code: 'MANAGEMENT', name: 'Institutional / Management' },
      ],
      categories: CENTRAL_CATEGORIES,
      rounds: ['Round 1', 'Round 2', 'Final Merit List'],
    },
  };

export const EXAMINATIONS_REGISTRY: Record<string, ExaminationRuleSpec> = {
  NEET_UG: {
    code: 'NEET_UG',
    name: 'National Eligibility cum Entrance Test (NEET UG)',
    shortName: 'NEET UG',
    maxScore: 720,
    minScore: -180,
    allowsNegativeMarks: true,
    supportsRank: true,
    supportsScore: true,
    supportsPercentile: true,
    supportsStateRank: true,
    supportsCategoryRank: true,
    counsellingAuthorities: ['MCC', 'STATE_MEDICAL', 'AACCC', 'STATE_AYUSH'],
  },
  NEET_PG: {
    code: 'NEET_PG',
    name: 'National Eligibility cum Entrance Test (NEET PG)',
    shortName: 'NEET PG',
    maxScore: 800,
    minScore: -200,
    allowsNegativeMarks: true,
    supportsRank: true,
    supportsScore: true,
    supportsPercentile: true,
    supportsStateRank: true,
    supportsCategoryRank: true,
    counsellingAuthorities: ['MCC', 'STATE_MEDICAL'],
  },
  INI_CET: {
    code: 'INI_CET',
    name: 'Institute of National Importance Combined Entrance Test (INI-CET)',
    shortName: 'INI-CET',
    maxScore: 200,
    minScore: -67,
    allowsNegativeMarks: true,
    supportsRank: true,
    supportsScore: false,
    supportsPercentile: true,
    supportsStateRank: false,
    supportsCategoryRank: true,
    counsellingAuthorities: ['AIIMS_INICET'],
  },
  NEET_MDS: {
    code: 'NEET_MDS',
    name: 'National Eligibility cum Entrance Test (NEET MDS)',
    shortName: 'NEET MDS',
    maxScore: 960,
    minScore: -240,
    allowsNegativeMarks: true,
    supportsRank: true,
    supportsScore: true,
    supportsPercentile: true,
    supportsStateRank: true,
    supportsCategoryRank: true,
    counsellingAuthorities: ['MCC', 'STATE_MEDICAL'],
  },
  AIAPGET: {
    code: 'AIAPGET',
    name: 'All India AYUSH Post Graduate Entrance Test (AIAPGET)',
    shortName: 'AIAPGET',
    maxScore: 480,
    minScore: -120,
    allowsNegativeMarks: true,
    supportsRank: true,
    supportsScore: true,
    supportsPercentile: true,
    supportsStateRank: true,
    supportsCategoryRank: true,
    counsellingAuthorities: ['AACCC', 'STATE_AYUSH'],
  },
  JEE_MAIN: {
    code: 'JEE_MAIN',
    name: 'Joint Entrance Examination Main (JEE Main)',
    shortName: 'JEE Main',
    maxScore: 300,
    minScore: -75,
    allowsNegativeMarks: true,
    supportsRank: true,
    supportsScore: true,
    supportsPercentile: true,
    supportsStateRank: false,
    supportsCategoryRank: true,
    counsellingAuthorities: ['JOSAA', 'CSAB', 'INSTITUTION_DIRECT'],
  },
  JEE_ADVANCED: {
    code: 'JEE_ADVANCED',
    name: 'Joint Entrance Examination Advanced (JEE Advanced)',
    shortName: 'JEE Advanced',
    maxScore: 360,
    minScore: -100,
    allowsNegativeMarks: true,
    supportsRank: true,
    supportsScore: true,
    supportsPercentile: false,
    supportsStateRank: false,
    supportsCategoryRank: true,
    counsellingAuthorities: ['JOSAA'],
  },
  KCET: {
    code: 'KCET',
    name: 'Karnataka Common Entrance Test (KCET)',
    shortName: 'KCET',
    maxScore: 180,
    minScore: 0,
    allowsNegativeMarks: false,
    supportsRank: true,
    supportsScore: true,
    supportsPercentile: false,
    supportsStateRank: true,
    supportsCategoryRank: true,
    counsellingAuthorities: ['KEA'],
  },
  COMEDK: {
    code: 'COMEDK',
    name: 'COMEDK UGET',
    shortName: 'COMEDK',
    maxScore: 180,
    minScore: 0,
    allowsNegativeMarks: false,
    supportsRank: true,
    supportsScore: true,
    supportsPercentile: false,
    supportsStateRank: false,
    supportsCategoryRank: false,
    counsellingAuthorities: ['COMEDK'],
  },
  MHT_CET: {
    code: 'MHT_CET',
    name: 'Maharashtra Common Entrance Test (MHT CET)',
    shortName: 'MHT CET',
    maxScore: 200,
    minScore: 0,
    allowsNegativeMarks: false,
    supportsRank: true,
    supportsScore: true,
    supportsPercentile: true,
    supportsStateRank: true,
    supportsCategoryRank: true,
    counsellingAuthorities: ['MAHACET'],
  },
  WBJEE: {
    code: 'WBJEE',
    name: 'West Bengal Joint Entrance Examination (WBJEE)',
    shortName: 'WBJEE',
    maxScore: 200,
    minScore: -50,
    allowsNegativeMarks: true,
    supportsRank: true,
    supportsScore: true,
    supportsPercentile: false,
    supportsStateRank: true,
    supportsCategoryRank: true,
    counsellingAuthorities: ['WBJEEB'],
  },
  GATE: {
    code: 'GATE',
    name: 'Graduate Aptitude Test in Engineering (GATE)',
    shortName: 'GATE',
    maxScore: 1000,
    minScore: 0,
    allowsNegativeMarks: false,
    supportsRank: true,
    supportsScore: true,
    supportsPercentile: false,
    supportsStateRank: false,
    supportsCategoryRank: true,
    counsellingAuthorities: ['CCMT', 'COAP', 'INSTITUTION_DIRECT'],
  },
  CAT: {
    code: 'CAT',
    name: 'Common Admission Test (CAT)',
    shortName: 'CAT',
    maxScore: 198,
    minScore: -66,
    allowsNegativeMarks: true,
    supportsRank: false,
    supportsScore: true,
    supportsPercentile: true,
    supportsStateRank: false,
    supportsCategoryRank: false,
    counsellingAuthorities: ['INSTITUTION_DIRECT'],
  },
  XAT: {
    code: 'XAT',
    name: 'Xavier Aptitude Test (XAT)',
    shortName: 'XAT',
    maxScore: 100,
    minScore: -25,
    allowsNegativeMarks: true,
    supportsRank: false,
    supportsScore: true,
    supportsPercentile: true,
    supportsStateRank: false,
    supportsCategoryRank: false,
    counsellingAuthorities: ['INSTITUTION_DIRECT'],
  },
  MAT: {
    code: 'MAT',
    name: 'Management Aptitude Test (MAT)',
    shortName: 'MAT',
    maxScore: 800,
    minScore: 200,
    allowsNegativeMarks: false,
    supportsRank: false,
    supportsScore: true,
    supportsPercentile: true,
    supportsStateRank: false,
    supportsCategoryRank: false,
    counsellingAuthorities: ['INSTITUTION_DIRECT'],
  },
  CMAT: {
    code: 'CMAT',
    name: 'Common Management Admission Test (CMAT)',
    shortName: 'CMAT',
    maxScore: 400,
    minScore: -100,
    allowsNegativeMarks: true,
    supportsRank: true,
    supportsScore: true,
    supportsPercentile: true,
    supportsStateRank: false,
    supportsCategoryRank: false,
    counsellingAuthorities: ['INSTITUTION_DIRECT', 'MAHACET'],
  },
  ATMA: {
    code: 'ATMA',
    name: 'AIMS Test for Management Admissions (ATMA)',
    shortName: 'ATMA',
    maxScore: 180,
    minScore: -45,
    allowsNegativeMarks: true,
    supportsRank: false,
    supportsScore: true,
    supportsPercentile: true,
    supportsStateRank: false,
    supportsCategoryRank: false,
    counsellingAuthorities: ['INSTITUTION_DIRECT'],
  },
  SNAP: {
    code: 'SNAP',
    name: 'Symbiosis National Aptitude Test (SNAP)',
    shortName: 'SNAP',
    maxScore: 60,
    minScore: -15,
    allowsNegativeMarks: true,
    supportsRank: false,
    supportsScore: true,
    supportsPercentile: true,
    supportsStateRank: false,
    supportsCategoryRank: false,
    counsellingAuthorities: ['INSTITUTION_DIRECT'],
  },
  NMAT: {
    code: 'NMAT',
    name: 'NMAT by GMAC',
    shortName: 'NMAT',
    maxScore: 360,
    minScore: 36,
    allowsNegativeMarks: false,
    supportsRank: false,
    supportsScore: true,
    supportsPercentile: false,
    supportsStateRank: false,
    supportsCategoryRank: false,
    counsellingAuthorities: ['INSTITUTION_DIRECT'],
  },
  KMAT: {
    code: 'KMAT',
    name: 'Karnataka Management Aptitude Test (KMAT)',
    shortName: 'KMAT',
    maxScore: 120,
    minScore: 0,
    allowsNegativeMarks: false,
    supportsRank: true,
    supportsScore: true,
    supportsPercentile: true,
    supportsStateRank: false,
    supportsCategoryRank: false,
    counsellingAuthorities: ['INSTITUTION_DIRECT'],
  },
  KARNATAKA_PGCET: {
    code: 'KARNATAKA_PGCET',
    name: 'Karnataka Post Graduate Common Entrance Test (PGCET)',
    shortName: 'Karnataka PGCET',
    maxScore: 100,
    minScore: 0,
    allowsNegativeMarks: false,
    supportsRank: true,
    supportsScore: true,
    supportsPercentile: false,
    supportsStateRank: true,
    supportsCategoryRank: true,
    counsellingAuthorities: ['KEA'],
  },
  CUET_UG: {
    code: 'CUET_UG',
    name: 'Common University Entrance Test (CUET UG)',
    shortName: 'CUET UG',
    maxScore: 1000,
    minScore: -250,
    allowsNegativeMarks: true,
    supportsRank: false,
    supportsScore: true,
    supportsPercentile: true,
    supportsStateRank: false,
    supportsCategoryRank: false,
    counsellingAuthorities: ['CUET_PORTAL', 'INSTITUTION_DIRECT'],
  },
  CUET_PG: {
    code: 'CUET_PG',
    name: 'Common University Entrance Test (CUET PG)',
    shortName: 'CUET PG',
    maxScore: 300,
    minScore: -75,
    allowsNegativeMarks: true,
    supportsRank: false,
    supportsScore: true,
    supportsPercentile: true,
    supportsStateRank: false,
    supportsCategoryRank: false,
    counsellingAuthorities: ['CUET_PORTAL', 'INSTITUTION_DIRECT'],
  },
  NIMCET: {
    code: 'NIMCET',
    name: 'NIT MCA Common Entrance Test (NIMCET)',
    shortName: 'NIMCET',
    maxScore: 1000,
    minScore: -250,
    allowsNegativeMarks: true,
    supportsRank: true,
    supportsScore: true,
    supportsPercentile: false,
    supportsStateRank: false,
    supportsCategoryRank: true,
    counsellingAuthorities: ['NIMCET'],
  },
  CLASS_12_MERIT: {
    code: 'CLASS_12_MERIT',
    name: 'Class 12 Board Merit-Based Admission',
    shortName: 'Class 12 Merit',
    maxScore: 100,
    minScore: 0,
    allowsNegativeMarks: false,
    supportsRank: false,
    supportsScore: true,
    supportsPercentile: true,
    supportsStateRank: false,
    supportsCategoryRank: false,
    counsellingAuthorities: ['INSTITUTION_DIRECT', 'CUET_PORTAL'],
  },
  UNIVERSITY_ENTRANCE: {
    code: 'UNIVERSITY_ENTRANCE',
    name: 'University / State Entrance Examination',
    shortName: 'University Entrance',
    maxScore: null,
    minScore: 0,
    allowsNegativeMarks: true,
    supportsRank: true,
    supportsScore: true,
    supportsPercentile: true,
    supportsStateRank: true,
    supportsCategoryRank: true,
    counsellingAuthorities: ['INSTITUTION_DIRECT', 'KEA'],
  },
};

export const SUPPORTED_PROGRAMMES_REGISTRY: Record<
  SupportedProgrammeCode,
  SupportedProgrammeSpec
> = {
  MBBS: {
    code: 'MBBS',
    name: 'Bachelor of Medicine and Bachelor of Surgery (MBBS)',
    shortName: 'MBBS',
    category: 'MEDICAL',
    educationLevel: 'UG',
    supportedExaminations: ['NEET_UG'],
    defaultExamination: 'NEET_UG',
    requiresClass12: true,
    requiresGraduation: false,
    requiresMathEligibility: false,
    supportsSpecialization: false,
    supportsWorkExperience: false,
    supportsGatePaper: false,
    supportsClass12Stream: false,
    supportsSubjectMarks: false,
    supportsHomeStateEligibility: true,
  },
  MD_MEDICAL: {
    code: 'MD_MEDICAL',
    name: 'Doctor of Medicine (MD Medical)',
    shortName: 'MD (Medical)',
    category: 'MEDICAL',
    educationLevel: 'PG',
    supportedExaminations: ['NEET_PG', 'INI_CET'],
    defaultExamination: 'NEET_PG',
    requiresClass12: false,
    requiresGraduation: true,
    requiresMathEligibility: false,
    supportsSpecialization: true,
    supportsWorkExperience: false,
    supportsGatePaper: false,
    supportsClass12Stream: false,
    supportsSubjectMarks: false,
    supportsHomeStateEligibility: true,
  },
  BDS: {
    code: 'BDS',
    name: 'Bachelor of Dental Surgery (BDS)',
    shortName: 'BDS',
    category: 'DENTAL',
    educationLevel: 'UG',
    supportedExaminations: ['NEET_UG'],
    defaultExamination: 'NEET_UG',
    requiresClass12: true,
    requiresGraduation: false,
    requiresMathEligibility: false,
    supportsSpecialization: false,
    supportsWorkExperience: false,
    supportsGatePaper: false,
    supportsClass12Stream: false,
    supportsSubjectMarks: false,
    supportsHomeStateEligibility: true,
  },
  MDS: {
    code: 'MDS',
    name: 'Master of Dental Surgery (MDS)',
    shortName: 'MDS',
    category: 'DENTAL',
    educationLevel: 'PG',
    supportedExaminations: ['NEET_MDS', 'INI_CET'],
    defaultExamination: 'NEET_MDS',
    requiresClass12: false,
    requiresGraduation: true,
    requiresMathEligibility: false,
    supportsSpecialization: true,
    supportsWorkExperience: false,
    supportsGatePaper: false,
    supportsClass12Stream: false,
    supportsSubjectMarks: false,
    supportsHomeStateEligibility: true,
  },
  BHMS: {
    code: 'BHMS',
    name: 'Bachelor of Homoeopathic Medicine and Surgery (BHMS)',
    shortName: 'BHMS',
    category: 'HOMOEOPATHY',
    educationLevel: 'UG',
    supportedExaminations: ['NEET_UG'],
    defaultExamination: 'NEET_UG',
    requiresClass12: true,
    requiresGraduation: false,
    requiresMathEligibility: false,
    supportsSpecialization: false,
    supportsWorkExperience: false,
    supportsGatePaper: false,
    supportsClass12Stream: false,
    supportsSubjectMarks: false,
    supportsHomeStateEligibility: true,
  },
  MD_HOMOEOPATHY: {
    code: 'MD_HOMOEOPATHY',
    name: 'Doctor of Medicine in Homoeopathy (MD Homoeopathy)',
    shortName: 'MD Homoeopathy',
    category: 'HOMOEOPATHY',
    educationLevel: 'PG',
    supportedExaminations: ['AIAPGET'],
    defaultExamination: 'AIAPGET',
    requiresClass12: false,
    requiresGraduation: true,
    requiresMathEligibility: false,
    supportsSpecialization: true,
    supportsWorkExperience: false,
    supportsGatePaper: false,
    supportsClass12Stream: false,
    supportsSubjectMarks: false,
    supportsHomeStateEligibility: true,
  },
  BAMS: {
    code: 'BAMS',
    name: 'Bachelor of Ayurvedic Medicine and Surgery (BAMS)',
    shortName: 'BAMS',
    category: 'AYURVEDA',
    educationLevel: 'UG',
    supportedExaminations: ['NEET_UG'],
    defaultExamination: 'NEET_UG',
    requiresClass12: true,
    requiresGraduation: false,
    requiresMathEligibility: false,
    supportsSpecialization: false,
    supportsWorkExperience: false,
    supportsGatePaper: false,
    supportsClass12Stream: false,
    supportsSubjectMarks: false,
    supportsHomeStateEligibility: true,
  },
  MD_AYURVEDA: {
    code: 'MD_AYURVEDA',
    name: 'Doctor of Medicine in Ayurveda (MD Ayurveda)',
    shortName: 'MD Ayurveda',
    category: 'AYURVEDA',
    educationLevel: 'PG',
    supportedExaminations: ['AIAPGET'],
    defaultExamination: 'AIAPGET',
    requiresClass12: false,
    requiresGraduation: true,
    requiresMathEligibility: false,
    supportsSpecialization: true,
    supportsWorkExperience: false,
    supportsGatePaper: false,
    supportsClass12Stream: false,
    supportsSubjectMarks: false,
    supportsHomeStateEligibility: true,
  },
  MS_AYURVEDA: {
    code: 'MS_AYURVEDA',
    name: 'Master of Surgery in Ayurveda (MS Ayurveda)',
    shortName: 'MS Ayurveda',
    category: 'AYURVEDA',
    educationLevel: 'PG',
    supportedExaminations: ['AIAPGET'],
    defaultExamination: 'AIAPGET',
    requiresClass12: false,
    requiresGraduation: true,
    requiresMathEligibility: false,
    supportsSpecialization: true,
    supportsWorkExperience: false,
    supportsGatePaper: false,
    supportsClass12Stream: false,
    supportsSubjectMarks: false,
    supportsHomeStateEligibility: true,
  },
  BBA: {
    code: 'BBA',
    name: 'Bachelor of Business Administration (BBA)',
    shortName: 'BBA',
    category: 'MANAGEMENT',
    educationLevel: 'UG',
    supportedExaminations: ['CUET_UG', 'UNIVERSITY_ENTRANCE', 'CLASS_12_MERIT'],
    defaultExamination: 'CUET_UG',
    requiresClass12: true,
    requiresGraduation: false,
    requiresMathEligibility: false,
    supportsSpecialization: true,
    supportsWorkExperience: false,
    supportsGatePaper: false,
    supportsClass12Stream: true,
    supportsSubjectMarks: true,
    supportsHomeStateEligibility: false,
  },
  BBM: {
    code: 'BBM',
    name: 'Bachelor of Business Management (BBM)',
    shortName: 'BBM',
    category: 'MANAGEMENT',
    educationLevel: 'UG',
    supportedExaminations: ['CUET_UG', 'UNIVERSITY_ENTRANCE', 'CLASS_12_MERIT'],
    defaultExamination: 'CLASS_12_MERIT',
    requiresClass12: true,
    requiresGraduation: false,
    requiresMathEligibility: false,
    supportsSpecialization: true,
    supportsWorkExperience: false,
    supportsGatePaper: false,
    supportsClass12Stream: true,
    supportsSubjectMarks: true,
    supportsHomeStateEligibility: false,
  },
  MBA: {
    code: 'MBA',
    name: 'Master of Business Administration (MBA)',
    shortName: 'MBA',
    category: 'MANAGEMENT',
    educationLevel: 'PG',
    supportedExaminations: [
      'CAT',
      'XAT',
      'MAT',
      'CMAT',
      'ATMA',
      'SNAP',
      'NMAT',
      'KMAT',
      'KARNATAKA_PGCET',
      'UNIVERSITY_ENTRANCE',
    ],
    defaultExamination: 'CAT',
    requiresClass12: false,
    requiresGraduation: true,
    requiresMathEligibility: false,
    supportsSpecialization: true,
    supportsWorkExperience: true,
    supportsGatePaper: false,
    supportsClass12Stream: false,
    supportsSubjectMarks: false,
    supportsHomeStateEligibility: false,
  },
  BE_BTECH: {
    code: 'BE_BTECH',
    name: 'Bachelor of Engineering / Technology (BE / B.Tech)',
    shortName: 'BE / B.Tech',
    category: 'ENGINEERING',
    educationLevel: 'UG',
    supportedExaminations: [
      'JEE_MAIN',
      'JEE_ADVANCED',
      'KCET',
      'COMEDK',
      'MHT_CET',
      'WBJEE',
      'UNIVERSITY_ENTRANCE',
    ],
    defaultExamination: 'JEE_MAIN',
    requiresClass12: true,
    requiresGraduation: false,
    requiresMathEligibility: true,
    supportsSpecialization: true,
    supportsWorkExperience: false,
    supportsGatePaper: false,
    supportsClass12Stream: true,
    supportsSubjectMarks: true,
    supportsHomeStateEligibility: true,
  },
  MTECH: {
    code: 'MTECH',
    name: 'Master of Technology (M.Tech)',
    shortName: 'M.Tech',
    category: 'ENGINEERING',
    educationLevel: 'PG',
    supportedExaminations: [
      'GATE',
      'KARNATAKA_PGCET',
      'CUET_PG',
      'UNIVERSITY_ENTRANCE',
    ],
    defaultExamination: 'GATE',
    requiresClass12: false,
    requiresGraduation: true,
    requiresMathEligibility: false,
    supportsSpecialization: true,
    supportsWorkExperience: false,
    supportsGatePaper: true,
    supportsClass12Stream: false,
    supportsSubjectMarks: false,
    supportsHomeStateEligibility: true,
  },
  BCA: {
    code: 'BCA',
    name: 'Bachelor of Computer Applications (BCA)',
    shortName: 'BCA',
    category: 'COMPUTER_APPLICATIONS',
    educationLevel: 'UG',
    supportedExaminations: ['CUET_UG', 'UNIVERSITY_ENTRANCE', 'CLASS_12_MERIT'],
    defaultExamination: 'CUET_UG',
    requiresClass12: true,
    requiresGraduation: false,
    requiresMathEligibility: false,
    supportsSpecialization: true,
    supportsWorkExperience: false,
    supportsGatePaper: false,
    supportsClass12Stream: true,
    supportsSubjectMarks: true,
    supportsHomeStateEligibility: false,
  },
  MCA: {
    code: 'MCA',
    name: 'Master of Computer Applications (MCA)',
    shortName: 'MCA',
    category: 'COMPUTER_APPLICATIONS',
    educationLevel: 'PG',
    supportedExaminations: [
      'NIMCET',
      'KARNATAKA_PGCET',
      'CUET_PG',
      'UNIVERSITY_ENTRANCE',
    ],
    defaultExamination: 'NIMCET',
    requiresClass12: false,
    requiresGraduation: true,
    requiresMathEligibility: true,
    supportsSpecialization: true,
    supportsWorkExperience: false,
    supportsGatePaper: false,
    supportsClass12Stream: false,
    supportsSubjectMarks: false,
    supportsHomeStateEligibility: true,
  },
};

export const OFFICIAL_AUTHORITATIVE_DOMAINS: string[] = [
  'mcc.nic.in',
  'nmc.org.in',
  'nta.ac.in',
  'exams.nta.ac.in',
  'natboard.edu.in',
  'nbe.edu.in',
  'aiimsexams.ac.in',
  'dciindia.gov.in',
  'aaccc.gov.in',
  'ncismindia.org',
  'nch.org.in',
  'ayush.gov.in',
  'josaa.nic.in',
  'csab.nic.in',
  'cetonline.karnataka.gov.in',
  'kea.kar.nic.in',
  'comedk.org',
  'cetcell.mahacet.org',
  'wbjeeb.nic.in',
  'ccmt.admissions.nic.in',
  'coap.iitd.ac.in',
  'gate2025.iitr.ac.in',
  'gate2026.iitg.ac.in',
  'nimcet.admissions.nic.in',
  'cuet.samarth.ac.in',
  'iimcat.ac.in',
  'xatonline.in',
  'cmat.nta.nic.in',
  'ugc.gov.in',
  'aicte-india.org',
  'nirfindia.org',
];

export const UNTRUSTED_OR_COMMUNITY_DOMAINS = new Set([
  'youtube.com',
  'facebook.com',
  'instagram.com',
  'quora.com',
  'reddit.com',
  'twitter.com',
  'x.com',
  'linkedin.com',
]);

export const OFFICIAL_PORTALS_BY_CATEGORY: Record<
  ProgrammeDomainCategory,
  Array<{ title: string; url: string }>
> = {
  MEDICAL: [
    { title: 'Medical Counselling Committee (MCC)', url: 'https://mcc.nic.in' },
    {
      title: 'National Medical Commission (NMC)',
      url: 'https://www.nmc.org.in',
    },
    { title: 'AIIMS Examinations', url: 'https://www.aiimsexams.ac.in' },
  ],
  DENTAL: [
    { title: 'Medical Counselling Committee (MCC)', url: 'https://mcc.nic.in' },
    { title: 'Dental Council of India (DCI)', url: 'https://dciindia.gov.in' },
  ],
  HOMOEOPATHY: [
    { title: 'AACCC AYUSH Counselling', url: 'https://aaccc.gov.in' },
    { title: 'National Commission for Homoeopathy', url: 'https://nch.org.in' },
  ],
  AYURVEDA: [
    { title: 'AACCC AYUSH Counselling', url: 'https://aaccc.gov.in' },
    { title: 'NCISM Ayurveda Portal', url: 'https://ncismindia.org' },
  ],
  MANAGEMENT: [
    { title: 'IIM CAT Official Portal', url: 'https://iimcat.ac.in' },
    { title: 'NTA CMAT Portal', url: 'https://cmat.nta.nic.in' },
    { title: 'CUET UG Samarth Portal', url: 'https://cuet.samarth.ac.in' },
  ],
  ENGINEERING: [
    { title: 'JoSAA Official Counselling', url: 'https://josaa.nic.in' },
    { title: 'CSAB Official Counselling', url: 'https://csab.nic.in' },
    { title: 'CCMT M.Tech Counselling', url: 'https://ccmt.admissions.nic.in' },
  ],
  COMPUTER_APPLICATIONS: [
    {
      title: 'NIMCET Official Counselling',
      url: 'https://nimcet.admissions.nic.in',
    },
    { title: 'CUET Samarth Portal', url: 'https://cuet.samarth.ac.in' },
  ],
};

export function isOfficialDomain(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^www\./, '');
  if (
    lower.endsWith('.gov.in') ||
    lower.endsWith('.nic.in') ||
    lower.endsWith('.ac.in') ||
    lower.endsWith('.edu.in')
  ) {
    return true;
  }
  return OFFICIAL_AUTHORITATIVE_DOMAINS.some(
    (d) => lower === d || lower.endsWith(`.${d}`),
  );
}

export function getCounsellingAuthoritiesForProgrammeAndExam(
  programmeCode: SupportedProgrammeCode,
  examinationCode: string,
): CounsellingAuthoritySpec[] {
  const exam = EXAMINATIONS_REGISTRY[examinationCode];
  if (!exam) return [];
  const authCodes = exam.counsellingAuthorities.filter((code) => {
    if (
      (programmeCode === 'MBBS' ||
        programmeCode === 'BDS' ||
        programmeCode === 'MD_MEDICAL' ||
        programmeCode === 'MDS') &&
      (code === 'AACCC' || code === 'STATE_AYUSH')
    ) {
      return false;
    }
    if (
      (programmeCode === 'BAMS' ||
        programmeCode === 'BHMS' ||
        programmeCode === 'MD_AYURVEDA' ||
        programmeCode === 'MS_AYURVEDA' ||
        programmeCode === 'MD_HOMOEOPATHY') &&
      (code === 'MCC' || code === 'STATE_MEDICAL')
    ) {
      return false;
    }
    return true;
  });

  return authCodes
    .map((c) => COUNSELLING_AUTHORITIES[c])
    .filter((a): a is CounsellingAuthoritySpec => Boolean(a));
}
