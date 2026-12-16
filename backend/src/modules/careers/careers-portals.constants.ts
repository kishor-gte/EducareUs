export interface OfficialPortalReference {
  id: string;
  name: string;
  shortName: string;
  category:
    | 'CAREER_PORTAL'
    | 'SKILLS_QUALIFICATIONS'
    | 'APPRENTICESHIPS'
    | 'REGULATOR'
    | 'GOVERNMENT_EXAMS';
  url: string;
  description: string;
}

export const VERIFIED_INDIAN_PORTALS: OfficialPortalReference[] = [
  {
    id: 'ncs',
    name: 'National Career Service (Ministry of Labour & Employment)',
    shortName: 'NCS India',
    category: 'CAREER_PORTAL',
    url: 'https://www.ncs.gov.in/',
    description:
      'Official Government of India portal for career profiles, skill providers, and employment exchange services.',
  },
  {
    id: 'nqr',
    name: 'National Qualifications Register (NCVET)',
    shortName: 'NQR',
    category: 'SKILLS_QUALIFICATIONS',
    url: 'https://nqr.gov.in/',
    description:
      'National repository of NSQF-aligned qualifications, skill standards, and awarding bodies.',
  },
  {
    id: 'skill-india',
    name: 'Skill India Digital Hub',
    shortName: 'SIDH',
    category: 'SKILLS_QUALIFICATIONS',
    url: 'https://www.skillindiadigital.gov.in/',
    description:
      'Official digital platform for skill courses, training centres, and certifications across India.',
  },
  {
    id: 'swayam',
    name: 'SWAYAM (Ministry of Education)',
    shortName: 'SWAYAM',
    category: 'SKILLS_QUALIFICATIONS',
    url: 'https://swayam.gov.in/',
    description:
      'National MOOC platform offering free credit-eligible courses from IITs, IIMs, and central universities.',
  },
  {
    id: 'apprenticeship-india',
    name: 'Apprenticeship India (NAPS)',
    shortName: 'Apprenticeship India',
    category: 'APPRENTICESHIPS',
    url: 'https://www.apprenticeshipindia.gov.in/',
    description:
      'Official National Apprenticeship Promotion Scheme portal for ITI, diploma, and graduate apprenticeships.',
  },
  {
    id: 'ugc',
    name: 'University Grants Commission',
    shortName: 'UGC',
    category: 'REGULATOR',
    url: 'https://www.ugc.gov.in/',
    description:
      'Statutory regulator for universities, higher education degree standards, and scholarships/fellowships.',
  },
  {
    id: 'aicte',
    name: 'All India Council for Technical Education',
    shortName: 'AICTE',
    category: 'REGULATOR',
    url: 'https://www.aicte-india.org/',
    description:
      'Statutory body for engineering, management, pharmacy, architecture, and polytechnic education.',
  },
  {
    id: 'nmc',
    name: 'National Medical Commission',
    shortName: 'NMC',
    category: 'REGULATOR',
    url: 'https://www.nmc.org.in/',
    description:
      'Regulatory authority for medical education, MBBS/PG recognition, and medical practitioner registration.',
  },
  {
    id: 'icai',
    name: 'Institute of Chartered Accountants of India',
    shortName: 'ICAI',
    category: 'REGULATOR',
    url: 'https://www.icai.org/',
    description:
      'Statutory body regulating the Chartered Accountancy (CA) qualification and examinations in India.',
  },
  {
    id: 'upsc',
    name: 'Union Public Service Commission',
    shortName: 'UPSC',
    category: 'GOVERNMENT_EXAMS',
    url: 'https://upsc.gov.in/',
    description:
      'Central recruiting agency for Civil Services, Engineering Services, CDS, NDA, and allied examinations.',
  },
];
