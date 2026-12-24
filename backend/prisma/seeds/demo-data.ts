import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../../src/generated/prisma/client';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const NOW = new Date();

async function run(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL must be defined before running demo seed.');
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  try {
    const india = await prisma.country.findUniqueOrThrow({
      where: { iso2: 'IN' },
    });

    const states = await prisma.stateUnionTerritory.findMany({
      where: { countryId: india.id },
    });
    const stateMap = new Map(states.map((s) => [s.code, s.id]));
    const st = (code: string) => stateMap.get(code) ?? states[0]?.id ?? null;

    const session = await prisma.academicSession.findUniqueOrThrow({
      where: { code: '2026-27' },
    });

    const instTypes = await prisma.institutionType.findMany();
    const instTypeMap = new Map(instTypes.map((t) => [t.code, t.id]));

    const ownerships = await prisma.institutionOwnership.findMany();
    const ownershipMap = new Map(ownerships.map((o) => [o.code, o.id]));

    const levels = await prisma.educationLevel.findMany();
    const levelMap = new Map(levels.map((l) => [l.code, l.id]));

    const streams = await prisma.stream.findMany();
    const streamMap = new Map(streams.map((s) => [s.code, s.id]));

    const qualCats = await prisma.qualificationCategory.findMany();
    const qualCatMap = new Map(qualCats.map((q) => [q.code, q.id]));

    const studyModes = await prisma.studyMode.findMany();
    const fullTimeModeId =
      studyModes.find((m) => m.code === 'FULL_TIME')?.id ?? studyModes[0].id;

    const learningModes = await prisma.learningMode.findMany();
    const onCampusModeId =
      learningModes.find((m) => m.code === 'ON_CAMPUS')?.id ??
      learningModes[0].id;

    const durations = await prisma.programmeDuration.findMany();
    const durMap = new Map(durations.map((d) => [d.code, d.id]));

    const admMethods = await prisma.admissionMethod.findMany();
    const entranceMethodId =
      admMethods.find((m) => m.code === 'ENTRANCE_EXAM_RANK')?.id ??
      admMethods[0].id;

    const examCats = await prisma.examinationCategory.findMany();
    const examCatMap = new Map(examCats.map((c) => [c.code, c.id]));

    const scoreTypes = await prisma.examinationScoreType.findMany();
    const scoreTypeMap = new Map(scoreTypes.map((s) => [s.code, s.id]));

    const rankTypes = await prisma.examinationRankType.findMany();
    const rankTypeMap = new Map(rankTypes.map((r) => [r.code, r.id]));

    const feeCats = await prisma.feeCategory.findMany();
    const feeCatMap = new Map(feeCats.map((f) => [f.code, f.id]));

    const quotas = await prisma.admissionQuota.findMany();
    const quotaMap = new Map(quotas.map((q) => [q.code, q.id]));

    const resCats = await prisma.reservationCategory.findMany();
    const resCatMap = new Map(resCats.map((r) => [r.code, r.id]));

    // =========================================================================
    // 1. UNIVERSITIES (22 records across Central, State, Deemed, Private, INI)
    // =========================================================================
    const universityDefs = [
      {
        name: 'University of Delhi',
        shortName: 'DU',
        cat: 'CENTRAL_UNIVERSITY',
        state: 'DL',
        year: 1922,
        url: 'https://www.du.ac.in',
        aishe: 'U-0120',
      },
      {
        name: 'Jawaharlal Nehru University',
        shortName: 'JNU',
        cat: 'CENTRAL_UNIVERSITY',
        state: 'DL',
        year: 1969,
        url: 'https://www.jnu.ac.in',
        aishe: 'U-0109',
      },
      {
        name: 'Banaras Hindu University',
        shortName: 'BHU',
        cat: 'CENTRAL_UNIVERSITY',
        state: 'UP',
        year: 1916,
        url: 'https://www.bhu.ac.in',
        aishe: 'U-0500',
      },
      {
        name: 'University of Hyderabad',
        shortName: 'UoH',
        cat: 'CENTRAL_UNIVERSITY',
        state: 'TS',
        year: 1974,
        url: 'https://uohyd.ac.in',
        aishe: 'U-0042',
      },
      {
        name: 'Aligarh Muslim University',
        shortName: 'AMU',
        cat: 'CENTRAL_UNIVERSITY',
        state: 'UP',
        year: 1920,
        url: 'https://www.amu.ac.in',
        aishe: 'U-0496',
      },
      {
        name: 'Jamia Millia Islamia',
        shortName: 'JMI',
        cat: 'CENTRAL_UNIVERSITY',
        state: 'DL',
        year: 1920,
        url: 'https://www.jmi.ac.in',
        aishe: 'U-0108',
      },
      {
        name: 'Visvesvaraya Technological University',
        shortName: 'VTU',
        cat: 'STATE_UNIVERSITY',
        state: 'KA',
        year: 1998,
        url: 'https://vtu.ac.in',
        aishe: 'U-0249',
      },
      {
        name: 'Savitribai Phule Pune University',
        shortName: 'SPPU',
        cat: 'STATE_UNIVERSITY',
        state: 'MH',
        year: 1949,
        url: 'https://www.unipune.ac.in',
        aishe: 'U-0323',
      },
      {
        name: 'Anna University',
        shortName: 'AU',
        cat: 'STATE_UNIVERSITY',
        state: 'TN',
        year: 1978,
        url: 'https://www.annauniv.edu',
        aishe: 'U-0439',
      },
      {
        name: 'University of Mumbai',
        shortName: 'MU',
        cat: 'STATE_UNIVERSITY',
        state: 'MH',
        year: 1857,
        url: 'https://mu.ac.in',
        aishe: 'U-0318',
      },
      {
        name: 'University of Calcutta',
        shortName: 'CU',
        cat: 'STATE_UNIVERSITY',
        state: 'WB',
        year: 1857,
        url: 'https://www.caluniv.ac.in',
        aishe: 'U-0570',
      },
      {
        name: 'Osmania University',
        shortName: 'OU',
        cat: 'STATE_UNIVERSITY',
        state: 'TS',
        year: 1918,
        url: 'https://www.osmania.ac.in',
        aishe: 'U-0027',
      },
      {
        name: 'Manipal Academy of Higher Education',
        shortName: 'MAHE',
        cat: 'DEEMED_UNIVERSITY',
        state: 'KA',
        year: 1953,
        url: 'https://manipal.edu',
        aishe: 'U-0234',
      },
      {
        name: 'Vellore Institute of Technology',
        shortName: 'VIT',
        cat: 'DEEMED_UNIVERSITY',
        state: 'TN',
        year: 1984,
        url: 'https://vit.ac.in',
        aishe: 'U-0490',
      },
      {
        name: 'BITS Pilani',
        shortName: 'BITS',
        cat: 'DEEMED_UNIVERSITY',
        state: 'RJ',
        year: 1964,
        url: 'https://www.bits-pilani.ac.in',
        aishe: 'U-0391',
      },
      {
        name: 'SRM Institute of Science and Technology',
        shortName: 'SRMIST',
        cat: 'DEEMED_UNIVERSITY',
        state: 'TN',
        year: 1985,
        url: 'https://www.srmist.edu.in',
        aishe: 'U-0473',
      },
      {
        name: 'Amrita Vishwa Vidyapeetham',
        shortName: 'AVV',
        cat: 'DEEMED_UNIVERSITY',
        state: 'TN',
        year: 2003,
        url: 'https://www.amrita.edu',
        aishe: 'U-0436',
      },
      {
        name: 'Symbiosis International University',
        shortName: 'SIU',
        cat: 'DEEMED_UNIVERSITY',
        state: 'MH',
        year: 2002,
        url: 'https://www.siu.edu.in',
        aishe: 'U-0329',
      },
      {
        name: 'Ashoka University',
        shortName: 'Ashoka',
        cat: 'PRIVATE_UNIVERSITY',
        state: 'HR',
        year: 2014,
        url: 'https://www.ashoka.edu.in',
        aishe: 'U-0741',
      },
      {
        name: 'PES University',
        shortName: 'PESU',
        cat: 'PRIVATE_UNIVERSITY',
        state: 'KA',
        year: 2013,
        url: 'https://pes.edu',
        aishe: 'U-0723',
      },
      {
        name: 'Shiv Nadar University',
        shortName: 'SNU',
        cat: 'PRIVATE_UNIVERSITY',
        state: 'UP',
        year: 2011,
        url: 'https://snu.edu.in',
        aishe: 'U-0642',
      },
      {
        name: 'Indian Institute of Science',
        shortName: 'IISc',
        cat: 'INSTITUTE_OF_NATIONAL_IMPORTANCE',
        state: 'KA',
        year: 1909,
        url: 'https://iisc.ac.in',
        aishe: 'U-0220',
      },
    ];

    const universityIds: string[] = [];
    for (const u of universityDefs) {
      const slug = slugify(u.name);
      const record = await prisma.university.upsert({
        where: { slug },
        update: {
          name: u.name,
          shortName: u.shortName,
          universityCategory: u.cat,
          aisheCode: u.aishe,
          stateId: st(u.state),
          establishedYear: u.year,
          websiteUrl: u.url,
          verificationStatus: 'VERIFIED',
          publicationStatus: 'PUBLISHED',
          lastVerifiedAt: NOW,
          isActive: true,
        },
        create: {
          name: u.name,
          shortName: u.shortName,
          slug,
          universityCategory: u.cat,
          aisheCode: u.aishe,
          countryId: india.id,
          stateId: st(u.state),
          establishedYear: u.year,
          websiteUrl: u.url,
          verificationStatus: 'VERIFIED',
          publicationStatus: 'PUBLISHED',
          lastVerifiedAt: NOW,
          isActive: true,
        },
      });
      universityIds.push(record.id);
    }

    // =========================================================================
    // 2. COLLEGES / EDUCATIONAL INSTITUTIONS (22 records)
    // =========================================================================
    const collegeDefs = [
      {
        name: 'IIT Bombay Engineering Institute',
        shortName: 'IITB',
        type: 'ENGINEERING_COLLEGE',
        own: 'CENTRAL_GOVERNMENT',
        state: 'MH',
        city: 'Mumbai',
        year: 1958,
        ini: true,
        desc: 'Premier engineering and technology institute in Mumbai offering UG, PG, and doctoral programmes.',
      },
      {
        name: 'IIT Delhi Engineering Institute',
        shortName: 'IITD',
        type: 'ENGINEERING_COLLEGE',
        own: 'CENTRAL_GOVERNMENT',
        state: 'DL',
        city: 'New Delhi',
        year: 1961,
        ini: true,
        desc: 'Leading Indian Institute of Technology specialising in engineering, sciences, and design.',
      },
      {
        name: 'IIT Madras Engineering Institute',
        shortName: 'IITM',
        type: 'ENGINEERING_COLLEGE',
        own: 'CENTRAL_GOVERNMENT',
        state: 'TN',
        city: 'Chennai',
        year: 1959,
        ini: true,
        desc: 'Top-ranked engineering institute known for research, innovation, and industry collaboration.',
      },
      {
        name: 'NIT Karnataka Surathkal Engineering College',
        shortName: 'NITK',
        type: 'ENGINEERING_COLLEGE',
        own: 'CENTRAL_GOVERNMENT',
        state: 'KA',
        city: 'Mangaluru',
        year: 1960,
        ini: true,
        desc: 'National Institute of Technology on the coastal belt offering core engineering branches.',
      },
      {
        name: 'NIT Trichy Engineering College',
        shortName: 'NITT',
        type: 'ENGINEERING_COLLEGE',
        own: 'CENTRAL_GOVERNMENT',
        state: 'TN',
        city: 'Tiruchirappalli',
        year: 1964,
        ini: true,
        desc: 'Premier public engineering college offering B.Tech, M.Tech, MCA, and MBA programmes.',
      },
      {
        name: 'RV College of Engineering',
        shortName: 'RVCE',
        type: 'ENGINEERING_COLLEGE',
        own: 'PRIVATE_UNAIDED',
        state: 'KA',
        city: 'Bengaluru',
        year: 1963,
        ini: false,
        desc: 'Autonomous private engineering college affiliated to VTU in Bengaluru.',
      },
      {
        name: 'BMS College of Engineering',
        shortName: 'BMSCE',
        type: 'ENGINEERING_COLLEGE',
        own: 'GOVERNMENT_AIDED',
        state: 'KA',
        city: 'Bengaluru',
        year: 1946,
        ini: false,
        desc: 'One of the oldest private-aided engineering colleges in India located in Bengaluru.',
      },
      {
        name: 'College of Engineering Pune',
        shortName: 'COEP',
        type: 'ENGINEERING_COLLEGE',
        own: 'STATE_GOVERNMENT',
        state: 'MH',
        city: 'Pune',
        year: 1854,
        ini: false,
        desc: 'Historic state engineering college known for strong alumni and placement outcomes.',
      },
      {
        name: 'All India Institute of Medical Sciences Delhi',
        shortName: 'AIIMS Delhi',
        type: 'MEDICAL_COLLEGE',
        own: 'CENTRAL_GOVERNMENT',
        state: 'DL',
        city: 'New Delhi',
        year: 1956,
        ini: true,
        desc: 'India’s flagship medical college and hospital offering MBBS, MD, MS, and superspecialty courses.',
      },
      {
        name: 'Christian Medical College Vellore',
        shortName: 'CMC Vellore',
        type: 'MEDICAL_COLLEGE',
        own: 'TRUST_SOCIETY_SECTION8',
        state: 'TN',
        city: 'Vellore',
        year: 1900,
        ini: false,
        desc: 'Renowned medical college and teaching hospital offering MBBS, Nursing, and Allied Health.',
      },
      {
        name: 'Armed Forces Medical College Pune',
        shortName: 'AFMC',
        type: 'MEDICAL_COLLEGE',
        own: 'CENTRAL_GOVERNMENT',
        state: 'MH',
        city: 'Pune',
        year: 1948,
        ini: false,
        desc: 'Premier medical college training doctors for the Indian Armed Forces.',
      },
      {
        name: 'Kasturba Medical College Manipal',
        shortName: 'KMC Manipal',
        type: 'MEDICAL_COLLEGE',
        own: 'PRIVATE_UNAIDED',
        state: 'KA',
        city: 'Manipal',
        year: 1953,
        ini: false,
        desc: 'Leading private medical college under Manipal Academy of Higher Education.',
      },
      {
        name: 'Bangalore Medical College and Research Institute',
        shortName: 'BMCRI',
        type: 'MEDICAL_COLLEGE',
        own: 'STATE_GOVERNMENT',
        state: 'KA',
        city: 'Bengaluru',
        year: 1955,
        ini: false,
        desc: 'Top government medical college in Karnataka with multi-specialty attached hospitals.',
      },
      {
        name: 'IIM Ahmedabad Management Institute',
        shortName: 'IIMA',
        type: 'MANAGEMENT_INSTITUTE',
        own: 'AUTONOMOUS_STATUTORY_BODY',
        state: 'GJ',
        city: 'Ahmedabad',
        year: 1961,
        ini: true,
        desc: 'Flagship management institute offering PGP/MBA, PGPX, and PhD in Management.',
      },
      {
        name: 'IIM Bangalore Management Institute',
        shortName: 'IIMB',
        type: 'MANAGEMENT_INSTITUTE',
        own: 'AUTONOMOUS_STATUTORY_BODY',
        state: 'KA',
        city: 'Bengaluru',
        year: 1973,
        ini: true,
        desc: 'Premier business school focused on analytics, strategy, and entrepreneurship.',
      },
      {
        name: 'IIM Calcutta Management Institute',
        shortName: 'IIMC',
        type: 'MANAGEMENT_INSTITUTE',
        own: 'AUTONOMOUS_STATUTORY_BODY',
        state: 'WB',
        city: 'Kolkata',
        year: 1961,
        ini: true,
        desc: 'Leading management institute known for finance, economics, and quantitative leadership.',
      },
      {
        name: 'XLRI Xavier School of Management',
        shortName: 'XLRI',
        type: 'MANAGEMENT_INSTITUTE',
        own: 'PRIVATE_UNAIDED',
        state: 'JH',
        city: 'Jamshedpur',
        year: 1949,
        ini: false,
        desc: 'Premier private management institute offering HRM and Business Management programmes.',
      },
      {
        name: 'SP Jain Institute of Management and Research',
        shortName: 'SPJIMR',
        type: 'MANAGEMENT_INSTITUTE',
        own: 'PRIVATE_UNAIDED',
        state: 'MH',
        city: 'Mumbai',
        year: 1981,
        ini: false,
        desc: 'Top Mumbai management institute known for value-based leadership and strong placements.',
      },
      {
        name: 'National Law School of India University',
        shortName: 'NLSIU',
        type: 'LAW_COLLEGE',
        own: 'STATE_GOVERNMENT',
        state: 'KA',
        city: 'Bengaluru',
        year: 1987,
        ini: false,
        desc: 'Premier national law university offering BA LLB (Hons), LLM, and doctoral programmes.',
      },
      {
        name: 'St Stephens Degree College Delhi',
        shortName: 'SSC Delhi',
        type: 'DEGREE_COLLEGE',
        own: 'GOVERNMENT_AIDED',
        state: 'DL',
        city: 'New Delhi',
        year: 1881,
        ini: false,
        desc: 'Historic constituent college of University of Delhi offering Science and Humanities degrees.',
      },
      {
        name: 'Shri Ram College of Commerce',
        shortName: 'SRCC',
        type: 'DEGREE_COLLEGE',
        own: 'GOVERNMENT_AIDED',
        state: 'DL',
        city: 'New Delhi',
        year: 1926,
        ini: false,
        desc: 'Top undergraduate college for Commerce and Economics in India.',
      },
      {
        name: 'Government Polytechnic Bengaluru',
        shortName: 'GPT Bengaluru',
        type: 'POLYTECHNIC_COLLEGE',
        own: 'STATE_GOVERNMENT',
        state: 'KA',
        city: 'Bengaluru',
        year: 1923,
        ini: false,
        desc: 'Leading state polytechnic offering diploma programmes in civil, mechanical, and CS engineering.',
      },
    ];

    const colleges: Array<{
      id: string;
      campusId: string;
      name: string;
      streamHint: string;
    }> = [];
    for (let i = 0; i < collegeDefs.length; i++) {
      const c = collegeDefs[i];
      const slug = slugify(c.name);
      const inst = await prisma.educationalInstitution.upsert({
        where: { slug },
        update: {
          canonicalName: c.name,
          shortName: c.shortName,
          institutionTypeId: instTypeMap.get(c.type) ?? instTypes[0].id,
          ownershipId: ownershipMap.get(c.own) ?? ownerships[0].id,
          parentUniversityId: universityIds[i % universityIds.length],
          stateId: st(c.state),
          establishedYear: c.year,
          isInstituteOfNationalImportance: c.ini,
          description: c.desc,
          verificationStatus: 'VERIFIED',
          completenessStatus: 'COMPLETE',
          publicationStatus: 'PUBLISHED',
          lastVerifiedAt: NOW,
          isActive: true,
        },
        create: {
          canonicalName: c.name,
          shortName: c.shortName,
          slug,
          institutionTypeId: instTypeMap.get(c.type) ?? instTypes[0].id,
          ownershipId: ownershipMap.get(c.own) ?? ownerships[0].id,
          parentUniversityId: universityIds[i % universityIds.length],
          countryId: india.id,
          stateId: st(c.state),
          establishedYear: c.year,
          isInstituteOfNationalImportance: c.ini,
          description: c.desc,
          verificationStatus: 'VERIFIED',
          completenessStatus: 'COMPLETE',
          publicationStatus: 'PUBLISHED',
          lastVerifiedAt: NOW,
          isActive: true,
        },
      });

      let campus = await prisma.institutionCampus.findFirst({
        where: { institutionId: inst.id, isMainCampus: true },
      });
      if (!campus) {
        campus = await prisma.institutionCampus.create({
          data: {
            institutionId: inst.id,
            campusName: `${c.shortName} Main Campus`,
            campusCode: `${slugify(c.shortName).toUpperCase()}-MAIN`,
            isMainCampus: true,
            countryId: india.id,
            stateId: st(c.state),
            isActive: true,
          },
        });
      }

      const addrExists = await prisma.institutionAddress.findFirst({
        where: { institutionId: inst.id, isPrimary: true },
      });
      if (!addrExists) {
        await prisma.institutionAddress.create({
          data: {
            institutionId: inst.id,
            campusId: campus.id,
            addressType: 'CAMPUS',
            addressLine1: `${c.name} Campus Road, ${c.city}`,
            countryId: india.id,
            stateId: st(c.state),
            isPrimary: true,
          },
        });
      }

      colleges.push({
        id: inst.id,
        campusId: campus.id,
        name: c.name,
        streamHint: c.type,
      });
    }

    // =========================================================================
    // 3. QUALIFICATIONS & COURSES / PROGRAMMES (22 records)
    // =========================================================================
    const qualDefs = [
      {
        code: 'DEMO_BTECH',
        name: 'Bachelor of Technology',
        shortName: 'B.Tech',
        cat: 'BACHELOR_DEGREE',
        level: 'UNDERGRADUATE',
      },
      {
        code: 'DEMO_BE',
        name: 'Bachelor of Engineering',
        shortName: 'B.E.',
        cat: 'BACHELOR_DEGREE',
        level: 'UNDERGRADUATE',
      },
      {
        code: 'DEMO_MBBS',
        name: 'Bachelor of Medicine and Bachelor of Surgery',
        shortName: 'MBBS',
        cat: 'BACHELOR_DEGREE',
        level: 'UNDERGRADUATE',
      },
      {
        code: 'DEMO_BDS',
        name: 'Bachelor of Dental Surgery',
        shortName: 'BDS',
        cat: 'BACHELOR_DEGREE',
        level: 'UNDERGRADUATE',
      },
      {
        code: 'DEMO_BPHARM',
        name: 'Bachelor of Pharmacy',
        shortName: 'B.Pharm',
        cat: 'BACHELOR_DEGREE',
        level: 'UNDERGRADUATE',
      },
      {
        code: 'DEMO_BSC',
        name: 'Bachelor of Science',
        shortName: 'B.Sc',
        cat: 'BACHELOR_DEGREE',
        level: 'UNDERGRADUATE',
      },
      {
        code: 'DEMO_BCOM',
        name: 'Bachelor of Commerce',
        shortName: 'B.Com',
        cat: 'BACHELOR_DEGREE',
        level: 'UNDERGRADUATE',
      },
      {
        code: 'DEMO_BBA',
        name: 'Bachelor of Business Administration',
        shortName: 'BBA',
        cat: 'BACHELOR_DEGREE',
        level: 'UNDERGRADUATE',
      },
      {
        code: 'DEMO_BCA',
        name: 'Bachelor of Computer Applications',
        shortName: 'BCA',
        cat: 'BACHELOR_DEGREE',
        level: 'UNDERGRADUATE',
      },
      {
        code: 'DEMO_BALLB',
        name: 'Bachelor of Arts and Bachelor of Laws',
        shortName: 'BA LL.B',
        cat: 'INTEGRATED_DEGREE',
        level: 'INTEGRATED_DEGREE',
      },
      {
        code: 'DEMO_BARCH',
        name: 'Bachelor of Architecture',
        shortName: 'B.Arch',
        cat: 'BACHELOR_DEGREE',
        level: 'UNDERGRADUATE',
      },
      {
        code: 'DEMO_MTECH',
        name: 'Master of Technology',
        shortName: 'M.Tech',
        cat: 'MASTER_DEGREE',
        level: 'POSTGRADUATE',
      },
      {
        code: 'DEMO_MBA',
        name: 'Master of Business Administration',
        shortName: 'MBA',
        cat: 'MASTER_DEGREE',
        level: 'POSTGRADUATE',
      },
      {
        code: 'DEMO_MCA',
        name: 'Master of Computer Applications',
        shortName: 'MCA',
        cat: 'MASTER_DEGREE',
        level: 'POSTGRADUATE',
      },
      {
        code: 'DEMO_MD',
        name: 'Doctor of Medicine',
        shortName: 'MD',
        cat: 'MASTER_DEGREE',
        level: 'POSTGRADUATE',
      },
      {
        code: 'DEMO_MSC',
        name: 'Master of Science',
        shortName: 'M.Sc',
        cat: 'MASTER_DEGREE',
        level: 'POSTGRADUATE',
      },
      {
        code: 'DEMO_LLM',
        name: 'Master of Laws',
        shortName: 'LL.M',
        cat: 'MASTER_DEGREE',
        level: 'POSTGRADUATE',
      },
      {
        code: 'DEMO_DIPLOMA',
        name: 'Diploma in Engineering',
        shortName: 'Diploma',
        cat: 'DIPLOMA',
        level: 'POLYTECHNIC_DIPLOMA',
      },
      {
        code: 'DEMO_PHD',
        name: 'Doctor of Philosophy',
        shortName: 'Ph.D',
        cat: 'DOCTORAL_DEGREE',
        level: 'DOCTORAL',
      },
    ];

    const qualMap = new Map<string, string>();
    for (const q of qualDefs) {
      const rec = await prisma.qualification.upsert({
        where: { code: q.code },
        update: { name: q.name, shortName: q.shortName, isActive: true },
        create: {
          code: q.code,
          name: q.name,
          shortName: q.shortName,
          qualificationCategoryId: qualCatMap.get(q.cat) ?? qualCats[0].id,
          educationLevelId: levelMap.get(q.level) ?? levels[0].id,
          isRecognised: true,
          isActive: true,
        },
      });
      qualMap.set(q.code, rec.id);
    }

    const programmeDefs = [
      {
        code: 'PROG_BTECH_CSE',
        name: 'B.Tech Computer Science and Engineering',
        shortName: 'B.Tech CSE',
        level: 'UNDERGRADUATE',
        qual: 'DEMO_BTECH',
        stream: 'ENGINEERING_TECHNOLOGY',
        dur: '4Y',
        desc: 'Four-year undergraduate engineering degree covering algorithms, AI, systems, and software engineering.',
      },
      {
        code: 'PROG_BTECH_ECE',
        name: 'B.Tech Electronics and Communication Engineering',
        shortName: 'B.Tech ECE',
        level: 'UNDERGRADUATE',
        qual: 'DEMO_BTECH',
        stream: 'ENGINEERING_TECHNOLOGY',
        dur: '4Y',
        desc: 'Focuses on embedded systems, VLSI, signal processing, and telecommunication networks.',
      },
      {
        code: 'PROG_BTECH_MECH',
        name: 'B.Tech Mechanical Engineering',
        shortName: 'B.Tech Mech',
        level: 'UNDERGRADUATE',
        qual: 'DEMO_BTECH',
        stream: 'ENGINEERING_TECHNOLOGY',
        dur: '4Y',
        desc: 'Covers thermodynamics, robotics, manufacturing, and automotive engineering.',
      },
      {
        code: 'PROG_BTECH_CIVIL',
        name: 'B.Tech Civil Engineering',
        shortName: 'B.Tech Civil',
        level: 'UNDERGRADUATE',
        qual: 'DEMO_BTECH',
        stream: 'ENGINEERING_TECHNOLOGY',
        dur: '4Y',
        desc: 'Prepares engineers for structural design, urban infrastructure, and sustainable construction.',
      },
      {
        code: 'PROG_BTECH_AI',
        name: 'B.Tech Artificial Intelligence and Data Science',
        shortName: 'B.Tech AI & DS',
        level: 'UNDERGRADUATE',
        qual: 'DEMO_BTECH',
        stream: 'ENGINEERING_TECHNOLOGY',
        dur: '4Y',
        desc: 'Specialised programme in machine learning, deep learning, statistics, and big data engineering.',
      },
      {
        code: 'PROG_BE_ISE',
        name: 'B.E. Information Science and Engineering',
        shortName: 'B.E. ISE',
        level: 'UNDERGRADUATE',
        qual: 'DEMO_BE',
        stream: 'ENGINEERING_TECHNOLOGY',
        dur: '4Y',
        desc: 'Information systems, cloud computing, cybersecurity, and enterprise software engineering.',
      },
      {
        code: 'PROG_MBBS',
        name: 'MBBS (Bachelor of Medicine & Surgery)',
        shortName: 'MBBS',
        level: 'UNDERGRADUATE',
        qual: 'DEMO_MBBS',
        stream: 'MEDICAL_HEALTHCARE',
        dur: '5_5Y',
        desc: 'Five-and-a-half-year medical degree including one year of compulsory rotating internship.',
      },
      {
        code: 'PROG_BDS',
        name: 'BDS (Bachelor of Dental Surgery)',
        shortName: 'BDS',
        level: 'UNDERGRADUATE',
        qual: 'DEMO_BDS',
        stream: 'DENTAL',
        dur: '5Y',
        desc: 'Undergraduate dental education covering oral surgery, orthodontics, and clinical practice.',
      },
      {
        code: 'PROG_BPHARM',
        name: 'B.Pharm (Bachelor of Pharmacy)',
        shortName: 'B.Pharm',
        level: 'UNDERGRADUATE',
        qual: 'DEMO_BPHARM',
        stream: 'PHARMACY',
        dur: '4Y',
        desc: 'Pharmaceutical sciences, pharmacology, drug formulation, and regulatory compliance.',
      },
      {
        code: 'PROG_BSC_NURSING',
        name: 'B.Sc Nursing',
        shortName: 'B.Sc Nursing',
        level: 'UNDERGRADUATE',
        qual: 'DEMO_BSC',
        stream: 'NURSING',
        dur: '4Y',
        desc: 'Clinical nursing practice, community health, and hospital patient care training.',
      },
      {
        code: 'PROG_BSC_CS',
        name: 'B.Sc Computer Science (Hons)',
        shortName: 'B.Sc CS',
        level: 'UNDERGRADUATE',
        qual: 'DEMO_BSC',
        stream: 'COMPUTER_APPLICATIONS_IT',
        dur: '3Y',
        desc: 'Foundational computing, discrete mathematics, databases, and software development.',
      },
      {
        code: 'PROG_BCOM_HONS',
        name: 'B.Com (Honours)',
        shortName: 'B.Com Hons',
        level: 'UNDERGRADUATE',
        qual: 'DEMO_BCOM',
        stream: 'COMMERCE',
        dur: '3Y',
        desc: 'Accounting, taxation, corporate finance, auditing, and business economics.',
      },
      {
        code: 'PROG_BBA',
        name: 'BBA (General & Analytics)',
        shortName: 'BBA',
        level: 'UNDERGRADUATE',
        qual: 'DEMO_BBA',
        stream: 'MANAGEMENT_BUSINESS',
        dur: '3Y',
        desc: 'Undergraduate business management covering marketing, HR, finance, and operations.',
      },
      {
        code: 'PROG_BCA',
        name: 'BCA (Bachelor of Computer Applications)',
        shortName: 'BCA',
        level: 'UNDERGRADUATE',
        qual: 'DEMO_BCA',
        stream: 'COMPUTER_APPLICATIONS_IT',
        dur: '3Y',
        desc: 'Application development, web technologies, cloud fundamentals, and database management.',
      },
      {
        code: 'PROG_BALLB',
        name: 'BA LL.B (Hons) Integrated Law',
        shortName: 'BA LL.B',
        level: 'INTEGRATED_DEGREE',
        qual: 'DEMO_BALLB',
        stream: 'LAW',
        dur: '5Y',
        desc: 'Five-year integrated law degree combining humanities with constitutional and corporate law.',
      },
      {
        code: 'PROG_BARCH',
        name: 'B.Arch (Bachelor of Architecture)',
        shortName: 'B.Arch',
        level: 'UNDERGRADUATE',
        qual: 'DEMO_BARCH',
        stream: 'ARCHITECTURE_PLANNING',
        dur: '5Y',
        desc: 'Architectural design, urban planning, structural aesthetics, and environmental design.',
      },
      {
        code: 'PROG_MTECH_AI',
        name: 'M.Tech Artificial Intelligence',
        shortName: 'M.Tech AI',
        level: 'POSTGRADUATE',
        qual: 'DEMO_MTECH',
        stream: 'ENGINEERING_TECHNOLOGY',
        dur: '2Y',
        desc: 'Postgraduate research and applied coursework in AI, NLP, and computer vision.',
      },
      {
        code: 'PROG_MBA',
        name: 'MBA (Master of Business Administration)',
        shortName: 'MBA',
        level: 'POSTGRADUATE',
        qual: 'DEMO_MBA',
        stream: 'MANAGEMENT_BUSINESS',
        dur: '2Y',
        desc: 'Flagship postgraduate management programme in strategy, finance, marketing, and operations.',
      },
      {
        code: 'PROG_MCA',
        name: 'MCA (Master of Computer Applications)',
        shortName: 'MCA',
        level: 'POSTGRADUATE',
        qual: 'DEMO_MCA',
        stream: 'COMPUTER_APPLICATIONS_IT',
        dur: '2Y',
        desc: 'Advanced software engineering, distributed systems, and enterprise IT architecture.',
      },
      {
        code: 'PROG_MD_MED',
        name: 'MD General Medicine',
        shortName: 'MD Medicine',
        level: 'POSTGRADUATE',
        qual: 'DEMO_MD',
        stream: 'MEDICAL_HEALTHCARE',
        dur: '3Y',
        desc: 'Postgraduate medical specialisation in internal medicine and diagnostics.',
      },
      {
        code: 'PROG_MSC_DS',
        name: 'M.Sc Data Science and Statistics',
        shortName: 'M.Sc DS',
        level: 'POSTGRADUATE',
        qual: 'DEMO_MSC',
        stream: 'SCIENCE',
        dur: '2Y',
        desc: 'Applied statistics, stochastic modelling, and machine learning for research and industry.',
      },
      {
        code: 'PROG_DIP_CS',
        name: 'Diploma in Computer Science Engineering',
        shortName: 'Diploma CSE',
        level: 'POLYTECHNIC_DIPLOMA',
        qual: 'DEMO_DIPLOMA',
        stream: 'VOCATIONAL_SKILL',
        dur: '3Y',
        desc: 'Post-Class 10 polytechnic diploma focused on practical programming and networking.',
      },
    ];

    const programmeIds: string[] = [];
    for (const p of programmeDefs) {
      const slug = slugify(p.name);
      const rec = await prisma.programme.upsert({
        where: { code: p.code },
        update: {
          name: p.name,
          shortName: p.shortName,
          educationLevelId: levelMap.get(p.level) ?? levels[0].id,
          qualificationId:
            qualMap.get(p.qual) ?? Array.from(qualMap.values())[0],
          streamId: streamMap.get(p.stream) ?? null,
          defaultDurationId: durMap.get(p.dur) ?? null,
          defaultStudyModeId: fullTimeModeId,
          defaultLearningModeId: onCampusModeId,
          description: p.desc,
          verificationStatus: 'VERIFIED',
          completenessStatus: 'COMPLETE',
          publicationStatus: 'PUBLISHED',
          lastVerifiedAt: NOW,
          isActive: true,
        },
        create: {
          code: p.code,
          name: p.name,
          shortName: p.shortName,
          slug,
          educationLevelId: levelMap.get(p.level) ?? levels[0].id,
          qualificationId:
            qualMap.get(p.qual) ?? Array.from(qualMap.values())[0],
          streamId: streamMap.get(p.stream) ?? null,
          defaultDurationId: durMap.get(p.dur) ?? null,
          defaultStudyModeId: fullTimeModeId,
          defaultLearningModeId: onCampusModeId,
          description: p.desc,
          verificationStatus: 'VERIFIED',
          completenessStatus: 'COMPLETE',
          publicationStatus: 'PUBLISHED',
          lastVerifiedAt: NOW,
          isActive: true,
        },
      });
      programmeIds.push(rec.id);
    }

    // =========================================================================
    // 4. PROGRAMME OFFERINGS (22) & FEE STRUCTURES (22) + FEE COMPONENTS
    // =========================================================================
    const tuitionCatId = feeCatMap.get('TUITION') ?? feeCats[0].id;
    const examFeeCatId = feeCatMap.get('EXAMINATION') ?? feeCats[0].id;
    const devFeeCatId = feeCatMap.get('DEVELOPMENT') ?? feeCats[0].id;
    const aiqQuotaId = quotaMap.get('AIQ') ?? quotas[0].id;
    const genResCatId = resCatMap.get('GEN') ?? resCats[0].id;

    for (let i = 0; i < 22; i++) {
      const college = colleges[i % colleges.length];
      const programmeId = programmeIds[i % programmeIds.length];
      const durYears =
        programmeDefs[i % programmeDefs.length].dur === '2Y'
          ? 2
          : programmeDefs[i % programmeDefs.length].dur === '3Y'
            ? 3
            : programmeDefs[i % programmeDefs.length].dur === '5Y'
              ? 5
              : programmeDefs[i % programmeDefs.length].dur === '5_5Y'
                ? 5.5
                : 4;

      const offering = await prisma.programmeOffering.upsert({
        where: {
          institutionId_campusId_programmeId_academicSessionId_studyModeId_learningModeId:
            {
              institutionId: college.id,
              campusId: college.campusId,
              programmeId,
              academicSessionId: session.id,
              studyModeId: fullTimeModeId,
              learningModeId: onCampusModeId,
            },
        },
        update: {
          totalIntake: 60 + (i % 6) * 30,
          verificationStatus: 'VERIFIED',
          completenessStatus: 'COMPLETE',
          publicationStatus: 'PUBLISHED',
          lastVerifiedAt: NOW,
          isActive: true,
        },
        create: {
          institutionId: college.id,
          campusId: college.campusId,
          programmeId,
          academicSessionId: session.id,
          studyModeId: fullTimeModeId,
          learningModeId: onCampusModeId,
          admissionMethodId: entranceMethodId,
          offeringCode: `OFF-2026-${String(i + 1).padStart(3, '0')}`,
          totalIntake: 60 + (i % 6) * 30,
          verificationStatus: 'VERIFIED',
          completenessStatus: 'COMPLETE',
          publicationStatus: 'PUBLISHED',
          lastVerifiedAt: NOW,
          isActive: true,
        },
      });

      const baseTuition = 45000 + (i % 8) * 35000;
      const devFee = 12000 + (i % 4) * 5000;
      const examFee = 4500 + (i % 3) * 1500;
      const totalAnnual = baseTuition + devFee + examFee;
      const totalProgramme = Math.round(totalAnnual * durYears);

      const feeStructure = await prisma.feeStructure.upsert({
        where: {
          offeringId_academicSessionId_quotaId_reservationCategoryId: {
            offeringId: offering.id,
            academicSessionId: session.id,
            quotaId: aiqQuotaId,
            reservationCategoryId: genResCatId,
          },
        },
        update: {
          totalAnnualAmount: totalAnnual,
          totalProgrammeAmount: totalProgramme,
          currencyCode: 'INR',
          notes: `Standard annual fee breakdown for ${college.name} (2026-27 academic session).`,
        },
        create: {
          offeringId: offering.id,
          academicSessionId: session.id,
          quotaId: aiqQuotaId,
          reservationCategoryId: genResCatId,
          totalAnnualAmount: totalAnnual,
          totalProgrammeAmount: totalProgramme,
          currencyCode: 'INR',
          effectiveFrom: new Date('2026-07-01'),
          notes: `Standard annual fee breakdown for ${college.name} (2026-27 academic session).`,
        },
      });

      const existingComponents = await prisma.feeComponent.count({
        where: { feeStructureId: feeStructure.id },
      });
      if (existingComponents === 0) {
        await prisma.feeComponent.createMany({
          data: [
            {
              feeStructureId: feeStructure.id,
              feeCategoryId: tuitionCatId,
              frequency: 'ANNUAL',
              amount: baseTuition,
              currencyCode: 'INR',
              isRefundable: false,
              isMandatory: true,
            },
            {
              feeStructureId: feeStructure.id,
              feeCategoryId: devFeeCatId,
              frequency: 'ANNUAL',
              amount: devFee,
              currencyCode: 'INR',
              isRefundable: false,
              isMandatory: true,
            },
            {
              feeStructureId: feeStructure.id,
              feeCategoryId: examFeeCatId,
              frequency: 'ANNUAL',
              amount: examFee,
              currencyCode: 'INR',
              isRefundable: false,
              isMandatory: true,
            },
          ],
        });
      }
    }

    // =========================================================================
    // 5. EXAMINATION AUTHORITIES & EXAMINATIONS (22 records) + SESSIONS
    // =========================================================================
    const examAuthDefs = [
      {
        code: 'DEMO_NTA',
        name: 'National Testing Agency',
        shortName: 'NTA',
        scope: 'NATIONAL',
        url: 'https://nta.ac.in',
      },
      {
        code: 'DEMO_IIT_JAB',
        name: 'IIT Joint Admission Board',
        shortName: 'JAB',
        scope: 'NATIONAL',
        url: 'https://jeeadv.ac.in',
      },
      {
        code: 'DEMO_IIM',
        name: 'Indian Institutes of Management',
        shortName: 'IIM',
        scope: 'NATIONAL',
        url: 'https://iimcat.ac.in',
      },
      {
        code: 'DEMO_CONSORTIUM_NLUS',
        name: 'Consortium of National Law Universities',
        shortName: 'CNLU',
        scope: 'NATIONAL',
        url: 'https://consortiumofnlus.ac.in',
      },
      {
        code: 'DEMO_NBEMS',
        name: 'National Board of Examinations in Medical Sciences',
        shortName: 'NBEMS',
        scope: 'NATIONAL',
        url: 'https://natboard.edu.in',
      },
      {
        code: 'DEMO_KEA',
        name: 'Karnataka Examinations Authority',
        shortName: 'KEA',
        scope: 'STATE',
        state: 'KA',
        url: 'https://cetonline.karnataka.gov.in',
      },
      {
        code: 'DEMO_MHT_CET_CELL',
        name: 'State Common Entrance Test Cell Maharashtra',
        shortName: 'CET Cell',
        scope: 'STATE',
        state: 'MH',
        url: 'https://cetcell.mahacet.org',
      },
      {
        code: 'DEMO_UPSC',
        name: 'Union Public Service Commission',
        shortName: 'UPSC',
        scope: 'NATIONAL',
        url: 'https://upsc.gov.in',
      },
      {
        code: 'DEMO_SSC',
        name: 'Staff Selection Commission',
        shortName: 'SSC',
        scope: 'NATIONAL',
        url: 'https://ssc.nic.in',
      },
      {
        code: 'DEMO_BITS',
        name: 'Birla Institute of Technology and Science',
        shortName: 'BITS',
        scope: 'UNIVERSITY',
        url: 'https://www.bitsadmission.com',
      },
      {
        code: 'DEMO_VIT',
        name: 'Vellore Institute of Technology',
        shortName: 'VIT',
        scope: 'UNIVERSITY',
        url: 'https://viteee.vit.ac.in',
      },
      {
        code: 'DEMO_COMEDK',
        name: 'Consortium of Medical, Engineering and Dental Colleges of Karnataka',
        shortName: 'COMEDK',
        scope: 'STATE',
        state: 'KA',
        url: 'https://www.comedk.org',
      },
    ];

    const examAuthMap = new Map<string, string>();
    for (const a of examAuthDefs) {
      const rec = await prisma.examinationAuthority.upsert({
        where: { code: a.code },
        update: {
          name: a.name,
          shortName: a.shortName,
          websiteUrl: a.url,
          isActive: true,
        },
        create: {
          code: a.code,
          name: a.name,
          shortName: a.shortName,
          scope: a.scope,
          countryId: india.id,
          stateId: a.state ? st(a.state) : null,
          websiteUrl: a.url,
          isActive: true,
        },
      });
      examAuthMap.set(a.code, rec.id);
    }

    const examDefs = [
      {
        code: 'EXAM_JEE_MAIN',
        name: 'Joint Entrance Examination (Main)',
        shortName: 'JEE Main',
        cat: 'NATIONAL_ENTRANCE',
        auth: 'DEMO_NTA',
        scope: 'NATIONAL',
        purpose: 'ADMISSION',
        score: 'PERCENTILE',
        rank: 'ALL_INDIA_RANK',
        url: 'https://jeemain.nta.nic.in',
      },
      {
        code: 'EXAM_JEE_ADV',
        name: 'Joint Entrance Examination (Advanced)',
        shortName: 'JEE Advanced',
        cat: 'NATIONAL_ENTRANCE',
        auth: 'DEMO_IIT_JAB',
        scope: 'NATIONAL',
        purpose: 'ADMISSION',
        score: 'MARKS',
        rank: 'ALL_INDIA_RANK',
        url: 'https://jeeadv.ac.in',
      },
      {
        code: 'EXAM_NEET_UG',
        name: 'National Eligibility cum Entrance Test (UG)',
        shortName: 'NEET UG',
        cat: 'NATIONAL_ENTRANCE',
        auth: 'DEMO_NTA',
        scope: 'NATIONAL',
        purpose: 'ADMISSION',
        score: 'MARKS',
        rank: 'ALL_INDIA_RANK',
        url: 'https://neet.nta.nic.in',
      },
      {
        code: 'EXAM_NEET_PG',
        name: 'National Eligibility cum Entrance Test (PG)',
        shortName: 'NEET PG',
        cat: 'NATIONAL_ENTRANCE',
        auth: 'DEMO_NBEMS',
        scope: 'NATIONAL',
        purpose: 'ADMISSION',
        score: 'MARKS',
        rank: 'ALL_INDIA_RANK',
        url: 'https://natboard.edu.in',
      },
      {
        code: 'EXAM_CAT',
        name: 'Common Admission Test',
        shortName: 'CAT',
        cat: 'NATIONAL_ENTRANCE',
        auth: 'DEMO_IIM',
        scope: 'NATIONAL',
        purpose: 'ADMISSION',
        score: 'PERCENTILE',
        rank: 'CATEGORY_RANK',
        url: 'https://iimcat.ac.in',
      },
      {
        code: 'EXAM_CUET_UG',
        name: 'Common University Entrance Test (UG)',
        shortName: 'CUET UG',
        cat: 'NATIONAL_ENTRANCE',
        auth: 'DEMO_NTA',
        scope: 'NATIONAL',
        purpose: 'ADMISSION',
        score: 'PERCENTILE',
        rank: 'ALL_INDIA_RANK',
        url: 'https://cuet.nta.nic.in',
      },
      {
        code: 'EXAM_CUET_PG',
        name: 'Common University Entrance Test (PG)',
        shortName: 'CUET PG',
        cat: 'NATIONAL_ENTRANCE',
        auth: 'DEMO_NTA',
        scope: 'NATIONAL',
        purpose: 'ADMISSION',
        score: 'MARKS',
        rank: 'ALL_INDIA_RANK',
        url: 'https://pgcuet.samarth.ac.in',
      },
      {
        code: 'EXAM_GATE',
        name: 'Graduate Aptitude Test in Engineering',
        shortName: 'GATE',
        cat: 'NATIONAL_ENTRANCE',
        auth: 'DEMO_IIT_JAB',
        scope: 'NATIONAL',
        purpose: 'ADMISSION',
        score: 'MARKS',
        rank: 'ALL_INDIA_RANK',
        url: 'https://gate2026.iitg.ac.in',
      },
      {
        code: 'EXAM_CLAT',
        name: 'Common Law Admission Test',
        shortName: 'CLAT',
        cat: 'NATIONAL_ENTRANCE',
        auth: 'DEMO_CONSORTIUM_NLUS',
        scope: 'NATIONAL',
        purpose: 'ADMISSION',
        score: 'MARKS',
        rank: 'ALL_INDIA_RANK',
        url: 'https://consortiumofnlus.ac.in',
      },
      {
        code: 'EXAM_CMAT',
        name: 'Common Management Admission Test',
        shortName: 'CMAT',
        cat: 'NATIONAL_ENTRANCE',
        auth: 'DEMO_NTA',
        scope: 'NATIONAL',
        purpose: 'ADMISSION',
        score: 'PERCENTILE',
        rank: 'ALL_INDIA_RANK',
        url: 'https://exams.nta.ac.in/CMAT',
      },
      {
        code: 'EXAM_GPAT',
        name: 'Graduate Pharmacy Aptitude Test',
        shortName: 'GPAT',
        cat: 'NATIONAL_ENTRANCE',
        auth: 'DEMO_NBEMS',
        scope: 'NATIONAL',
        purpose: 'ADMISSION',
        score: 'MARKS',
        rank: 'ALL_INDIA_RANK',
        url: 'https://natboard.edu.in',
      },
      {
        code: 'EXAM_KCET',
        name: 'Karnataka Common Entrance Test',
        shortName: 'KCET',
        cat: 'STATE_ENTRANCE',
        auth: 'DEMO_KEA',
        scope: 'STATE',
        state: 'KA',
        purpose: 'ADMISSION',
        score: 'MARKS',
        rank: 'STATE_MERIT_RANK',
        url: 'https://cetonline.karnataka.gov.in',
      },
      {
        code: 'EXAM_COMEDK_UGET',
        name: 'COMEDK Undergraduate Entrance Test',
        shortName: 'COMEDK UGET',
        cat: 'STATE_ENTRANCE',
        auth: 'DEMO_COMEDK',
        scope: 'STATE',
        state: 'KA',
        purpose: 'ADMISSION',
        score: 'MARKS',
        rank: 'STATE_MERIT_RANK',
        url: 'https://www.comedk.org',
      },
      {
        code: 'EXAM_MHT_CET',
        name: 'Maharashtra Health and Technical Common Entrance Test',
        shortName: 'MHT CET',
        cat: 'STATE_ENTRANCE',
        auth: 'DEMO_MHT_CET_CELL',
        scope: 'STATE',
        state: 'MH',
        purpose: 'ADMISSION',
        score: 'PERCENTILE',
        rank: 'STATE_MERIT_RANK',
        url: 'https://cetcell.mahacet.org',
      },
      {
        code: 'EXAM_BITSAT',
        name: 'BITS Admission Test',
        shortName: 'BITSAT',
        cat: 'UNIVERSITY_ENTRANCE',
        auth: 'DEMO_BITS',
        scope: 'UNIVERSITY',
        purpose: 'ADMISSION',
        score: 'MARKS',
        rank: 'INSTITUTE_MERIT_RANK',
        url: 'https://www.bitsadmission.com',
      },
      {
        code: 'EXAM_VITEEE',
        name: 'VIT Engineering Entrance Examination',
        shortName: 'VITEEE',
        cat: 'UNIVERSITY_ENTRANCE',
        auth: 'DEMO_VIT',
        scope: 'UNIVERSITY',
        purpose: 'ADMISSION',
        score: 'MARKS',
        rank: 'INSTITUTE_MERIT_RANK',
        url: 'https://viteee.vit.ac.in',
      },
      {
        code: 'EXAM_NATA',
        name: 'National Aptitude Test in Architecture',
        shortName: 'NATA',
        cat: 'NATIONAL_ENTRANCE',
        auth: 'DEMO_NTA',
        scope: 'NATIONAL',
        purpose: 'ADMISSION',
        score: 'MARKS',
        rank: 'ALL_INDIA_RANK',
        url: 'https://www.nata.in',
      },
      {
        code: 'EXAM_UGC_NET',
        name: 'UGC National Eligibility Test',
        shortName: 'UGC NET',
        cat: 'RESEARCH_ELIGIBILITY_EXAM',
        auth: 'DEMO_NTA',
        scope: 'NATIONAL',
        purpose: 'ELIGIBILITY',
        score: 'PERCENTILE',
        rank: 'CATEGORY_RANK',
        url: 'https://ugcnet.nta.ac.in',
      },
      {
        code: 'EXAM_CSIR_NET',
        name: 'CSIR UGC National Eligibility Test',
        shortName: 'CSIR NET',
        cat: 'RESEARCH_ELIGIBILITY_EXAM',
        auth: 'DEMO_NTA',
        scope: 'NATIONAL',
        purpose: 'ELIGIBILITY',
        score: 'PERCENTILE',
        rank: 'ALL_INDIA_RANK',
        url: 'https://csirnet.nta.ac.in',
      },
      {
        code: 'EXAM_UPSC_CSE',
        name: 'UPSC Civil Services Examination',
        shortName: 'UPSC CSE',
        cat: 'CIVIL_SERVICES_EXAM',
        auth: 'DEMO_UPSC',
        scope: 'NATIONAL',
        purpose: 'RECRUITMENT',
        score: 'MARKS',
        rank: 'ALL_INDIA_RANK',
        url: 'https://upsc.gov.in',
      },
      {
        code: 'EXAM_NDA',
        name: 'National Defence Academy Examination',
        shortName: 'NDA',
        cat: 'DEFENCE_EXAM',
        auth: 'DEMO_UPSC',
        scope: 'NATIONAL',
        purpose: 'RECRUITMENT',
        score: 'MARKS',
        rank: 'ALL_INDIA_RANK',
        url: 'https://upsc.gov.in',
      },
      {
        code: 'EXAM_SSC_CGL',
        name: 'SSC Combined Graduate Level Examination',
        shortName: 'SSC CGL',
        cat: 'GOVERNMENT_COMPETITIVE',
        auth: 'DEMO_SSC',
        scope: 'NATIONAL',
        purpose: 'RECRUITMENT',
        score: 'MARKS',
        rank: 'ALL_INDIA_RANK',
        url: 'https://ssc.nic.in',
      },
    ];

    for (const e of examDefs) {
      const slug = slugify(e.name);
      const exam = await prisma.examination.upsert({
        where: { code: e.code },
        update: {
          name: e.name,
          shortName: e.shortName,
          categoryId: examCatMap.get(e.cat) ?? examCats[0].id,
          authorityId:
            examAuthMap.get(e.auth) ?? Array.from(examAuthMap.values())[0],
          scoreTypeId: scoreTypeMap.get(e.score) ?? null,
          rankTypeId: rankTypeMap.get(e.rank) ?? null,
          examPurpose: e.purpose,
          scopeLevel: e.scope,
          stateId: e.state ? st(e.state) : null,
          officialUrl: e.url,
          description: `${e.name} (${e.shortName}) conducted for the 2026-27 academic session.`,
          verificationStatus: 'VERIFIED',
          completenessStatus: 'COMPLETE',
          publicationStatus: 'PUBLISHED',
          lastVerifiedAt: NOW,
          isActive: true,
        },
        create: {
          code: e.code,
          name: e.name,
          shortName: e.shortName,
          slug,
          categoryId: examCatMap.get(e.cat) ?? examCats[0].id,
          authorityId:
            examAuthMap.get(e.auth) ?? Array.from(examAuthMap.values())[0],
          scoreTypeId: scoreTypeMap.get(e.score) ?? null,
          rankTypeId: rankTypeMap.get(e.rank) ?? null,
          examPurpose: e.purpose,
          scopeLevel: e.scope,
          countryId: india.id,
          stateId: e.state ? st(e.state) : null,
          officialUrl: e.url,
          description: `${e.name} (${e.shortName}) conducted for the 2026-27 academic session.`,
          verificationStatus: 'VERIFIED',
          completenessStatus: 'COMPLETE',
          publicationStatus: 'PUBLISHED',
          lastVerifiedAt: NOW,
          isActive: true,
        },
      });

      const examSession = await prisma.examinationSession.upsert({
        where: {
          examinationId_academicSessionId_sessionCode: {
            examinationId: exam.id,
            academicSessionId: session.id,
            sessionCode: '2026-S1',
          },
        },
        update: {
          sessionLabel: `${e.shortName} 2026 Session 1`,
          isActive: true,
        },
        create: {
          examinationId: exam.id,
          academicSessionId: session.id,
          sessionCode: '2026-S1',
          sessionLabel: `${e.shortName} 2026 Session 1`,
          attemptNumber: 1,
          isActive: true,
        },
      });

      const existingSchedule = await prisma.examinationSchedule.findFirst({
        where: { examSessionId: examSession.id },
      });
      if (!existingSchedule) {
        await prisma.examinationSchedule.create({
          data: {
            examSessionId: examSession.id,
            eventType: 'EXAM_DATE',
            eventName: `${e.shortName} 2026 Examination`,
            startDate: new Date('2026-05-15T09:00:00Z'),
            endDate: new Date('2026-05-15T12:00:00Z'),
            isTentative: true,
          },
        });
      }
    }

    // =========================================================================
    // 6. ADMISSION AUTHORITIES, ADMISSION CYCLES (22) & COUNSELLING SCHEMES
    // =========================================================================
    const admAuthDefs = [
      {
        code: 'DEMO_JOSAA',
        name: 'Joint Seat Allocation Authority',
        shortName: 'JoSAA',
        scope: 'NATIONAL',
        url: 'https://josaa.nic.in',
      },
      {
        code: 'DEMO_MCC',
        name: 'Medical Counselling Committee',
        shortName: 'MCC',
        scope: 'NATIONAL',
        url: 'https://mcc.nic.in',
      },
      {
        code: 'DEMO_CSAB',
        name: 'Central Seat Allocation Board',
        shortName: 'CSAB',
        scope: 'NATIONAL',
        url: 'https://csab.nic.in',
      },
      {
        code: 'DEMO_AACCC',
        name: 'AYUSH Admissions Central Counseling Committee',
        shortName: 'AACCC',
        scope: 'NATIONAL',
        url: 'https://aaccc.gov.in',
      },
      {
        code: 'DEMO_KEA_ADM',
        name: 'Karnataka Examinations Authority Counselling',
        shortName: 'KEA',
        scope: 'STATE',
        state: 'KA',
        url: 'https://cetonline.karnataka.gov.in',
      },
      {
        code: 'DEMO_MH_CET_ADM',
        name: 'Maharashtra CET Cell CAP Admissions',
        shortName: 'MAH CAP',
        scope: 'STATE',
        state: 'MH',
        url: 'https://cetcell.mahacet.org',
      },
      {
        code: 'DEMO_TNEA',
        name: 'Tamil Nadu Engineering Admissions',
        shortName: 'TNEA',
        scope: 'STATE',
        state: 'TN',
        url: 'https://www.tneaonline.org',
      },
      {
        code: 'DEMO_DU_CSAS',
        name: 'University of Delhi CSAS Portal',
        shortName: 'DU CSAS',
        scope: 'UNIVERSITY',
        state: 'DL',
        url: 'https://admission.uod.ac.in',
      },
    ];

    const admAuthMap = new Map<string, string>();
    for (const a of admAuthDefs) {
      const rec = await prisma.admissionAuthority.upsert({
        where: { code: a.code },
        update: {
          name: a.name,
          shortName: a.shortName,
          websiteUrl: a.url,
          isActive: true,
        },
        create: {
          code: a.code,
          name: a.name,
          shortName: a.shortName,
          authorityScope: a.scope,
          countryId: india.id,
          stateId: a.state ? st(a.state) : null,
          websiteUrl: a.url,
          isActive: true,
        },
      });
      admAuthMap.set(a.code, rec.id);
    }

    const cycleDefs = [
      {
        code: 'JOSAA_2026_BTECH',
        name: 'JoSAA 2026 IIT/NIT/IIIT B.Tech Admissions',
        auth: 'DEMO_JOSAA',
        scheme: 'JOSAA_2026',
        schemeName: 'JoSAA Centralised Engineering Counselling',
        url: 'https://josaa.nic.in',
      },
      {
        code: 'CSAB_2026_SPECIAL',
        name: 'CSAB 2026 Special Round Engineering Admissions',
        auth: 'DEMO_CSAB',
        scheme: 'CSAB_2026',
        schemeName: 'CSAB Special & NEUT Counselling',
        url: 'https://csab.nic.in',
      },
      {
        code: 'MCC_2026_MBBS_AIQ',
        name: 'MCC 2026 MBBS/BDS All India Quota Admissions',
        auth: 'DEMO_MCC',
        scheme: 'MCC_UG_2026',
        schemeName: 'MCC UG Medical Counselling',
        url: 'https://mcc.nic.in',
      },
      {
        code: 'MCC_2026_DEEMED',
        name: 'MCC 2026 Deemed University Medical Admissions',
        auth: 'DEMO_MCC',
        scheme: 'MCC_DEEMED_2026',
        schemeName: 'MCC Deemed Medical Counselling',
        url: 'https://mcc.nic.in',
      },
      {
        code: 'MCC_2026_PG_MD',
        name: 'MCC 2026 NEET PG MD/MS Admissions',
        auth: 'DEMO_MCC',
        scheme: 'MCC_PG_2026',
        schemeName: 'MCC PG Medical Counselling',
        url: 'https://mcc.nic.in',
      },
      {
        code: 'AACCC_2026_UG',
        name: 'AACCC 2026 AYUSH UG Admissions (BAMS/BHMS)',
        auth: 'DEMO_AACCC',
        scheme: 'AACCC_UG_2026',
        schemeName: 'AACCC UG Counselling',
        url: 'https://aaccc.gov.in',
      },
      {
        code: 'KEA_2026_ENGG',
        name: 'KEA KCET 2026 Engineering Admissions',
        auth: 'DEMO_KEA_ADM',
        state: 'KA',
        scheme: 'KEA_ENGG_2026',
        schemeName: 'KCET Engineering Option Entry',
        url: 'https://cetonline.karnataka.gov.in',
      },
      {
        code: 'KEA_2026_MED',
        name: 'KEA NEET 2026 Karnataka Medical Admissions',
        auth: 'DEMO_KEA_ADM',
        state: 'KA',
        scheme: 'KEA_MED_2026',
        schemeName: 'Karnataka Medical State Quota Counselling',
        url: 'https://cetonline.karnataka.gov.in',
      },
      {
        code: 'KEA_2026_PHARM',
        name: 'KEA KCET 2026 Pharmacy Admissions',
        auth: 'DEMO_KEA_ADM',
        state: 'KA',
        scheme: 'KEA_PHARM_2026',
        schemeName: 'KCET B.Pharm Counselling',
        url: 'https://cetonline.karnataka.gov.in',
      },
      {
        code: 'KEA_2026_AGRI',
        name: 'KEA KCET 2026 Agriculture Admissions',
        auth: 'DEMO_KEA_ADM',
        state: 'KA',
        scheme: 'KEA_AGRI_2026',
        schemeName: 'KCET Agriculture Counselling',
        url: 'https://cetonline.karnataka.gov.in',
      },
      {
        code: 'KEA_2026_ARCH',
        name: 'KEA NATA 2026 Architecture Admissions',
        auth: 'DEMO_KEA_ADM',
        state: 'KA',
        scheme: 'KEA_ARCH_2026',
        schemeName: 'Karnataka B.Arch Counselling',
        url: 'https://cetonline.karnataka.gov.in',
      },
      {
        code: 'MH_CAP_2026_BE',
        name: 'Maharashtra CAP 2026 Engineering Admissions',
        auth: 'DEMO_MH_CET_ADM',
        state: 'MH',
        scheme: 'MH_ENGG_2026',
        schemeName: 'MHT-CET CAP Engineering',
        url: 'https://cetcell.mahacet.org',
      },
      {
        code: 'MH_CAP_2026_MBA',
        name: 'Maharashtra CAP 2026 MBA/MMS Admissions',
        auth: 'DEMO_MH_CET_ADM',
        state: 'MH',
        scheme: 'MH_MBA_2026',
        schemeName: 'MAH MBA CET CAP Counselling',
        url: 'https://cetcell.mahacet.org',
      },
      {
        code: 'MH_CAP_2026_LAW',
        name: 'Maharashtra CAP 2026 5-Year LL.B Admissions',
        auth: 'DEMO_MH_CET_ADM',
        state: 'MH',
        scheme: 'MH_LAW_2026',
        schemeName: 'MAH LL.B CAP Counselling',
        url: 'https://cetcell.mahacet.org',
      },
      {
        code: 'MH_CAP_2026_MCA',
        name: 'Maharashtra CAP 2026 MCA Admissions',
        auth: 'DEMO_MH_CET_ADM',
        state: 'MH',
        scheme: 'MH_MCA_2026',
        schemeName: 'MAH MCA CET CAP Counselling',
        url: 'https://cetcell.mahacet.org',
      },
      {
        code: 'TNEA_2026_BE',
        name: 'TNEA 2026 Tamil Nadu Engineering Admissions',
        auth: 'DEMO_TNEA',
        state: 'TN',
        scheme: 'TNEA_2026',
        schemeName: 'TNEA General Counselling',
        url: 'https://www.tneaonline.org',
      },
      {
        code: 'TNEA_2026_VOC',
        name: 'TNEA 2026 Vocational Engineering Admissions',
        auth: 'DEMO_TNEA',
        state: 'TN',
        scheme: 'TNEA_VOC_2026',
        schemeName: 'TNEA Vocational Counselling',
        url: 'https://www.tneaonline.org',
      },
      {
        code: 'DU_CSAS_2026_UG',
        name: 'DU CSAS 2026 Undergraduate Admissions',
        auth: 'DEMO_DU_CSAS',
        state: 'DL',
        scheme: 'DU_UG_2026',
        schemeName: 'DU CSAS UG Seat Allocation',
        url: 'https://admission.uod.ac.in',
      },
      {
        code: 'DU_CSAS_2026_PG',
        name: 'DU CSAS 2026 Postgraduate Admissions',
        auth: 'DEMO_DU_CSAS',
        state: 'DL',
        scheme: 'DU_PG_2026',
        schemeName: 'DU CSAS PG Seat Allocation',
        url: 'https://admission.uod.ac.in',
      },
      {
        code: 'DU_CSAS_2026_LLB',
        name: 'DU 2026 Law Faculty LL.B Admissions',
        auth: 'DEMO_DU_CSAS',
        state: 'DL',
        scheme: 'DU_LAW_2026',
        schemeName: 'DU LL.B Counselling',
        url: 'https://admission.uod.ac.in',
      },
      {
        code: 'JOSAA_2026_BARCH',
        name: 'JoSAA 2026 B.Arch & B.Plan Admissions',
        auth: 'DEMO_JOSAA',
        scheme: 'JOSAA_ARCH_2026',
        schemeName: 'JoSAA Architecture Allocation',
        url: 'https://josaa.nic.in',
      },
      {
        code: 'MCC_2026_BSC_NURS',
        name: 'MCC 2026 Central Institute B.Sc Nursing Admissions',
        auth: 'DEMO_MCC',
        scheme: 'MCC_NURS_2026',
        schemeName: 'MCC Nursing Counselling',
        url: 'https://mcc.nic.in',
      },
    ];

    for (const c of cycleDefs) {
      const authId =
        admAuthMap.get(c.auth) ?? Array.from(admAuthMap.values())[0];
      const cycle = await prisma.admissionCycle.upsert({
        where: {
          academicSessionId_authorityId_cycleCode: {
            academicSessionId: session.id,
            authorityId: authId,
            cycleCode: c.code,
          },
        },
        update: {
          cycleName: c.name,
          stateId: c.state ? st(c.state) : null,
          isActive: true,
        },
        create: {
          academicSessionId: session.id,
          authorityId: authId,
          stateId: c.state ? st(c.state) : null,
          cycleCode: c.code,
          cycleName: c.name,
          isActive: true,
        },
      });

      const scheme = await prisma.counsellingScheme.upsert({
        where: {
          admissionCycleId_schemeCode: {
            admissionCycleId: cycle.id,
            schemeCode: c.scheme,
          },
        },
        update: { schemeName: c.schemeName, officialUrl: c.url },
        create: {
          admissionCycleId: cycle.id,
          schemeCode: c.scheme,
          schemeName: c.schemeName,
          officialUrl: c.url,
          notes: `Official counselling rounds for ${c.name}.`,
        },
      });

      const existingRounds = await prisma.counsellingRound.count({
        where: { counsellingSchemeId: scheme.id },
      });
      if (existingRounds === 0) {
        await prisma.counsellingRound.createMany({
          data: [
            {
              counsellingSchemeId: scheme.id,
              roundNumber: 1,
              roundName: 'Round 1 Seat Allotment',
              roundType: 'REGULAR',
              startDate: new Date('2026-06-20T00:00:00Z'),
              endDate: new Date('2026-07-05T23:59:59Z'),
            },
            {
              counsellingSchemeId: scheme.id,
              roundNumber: 2,
              roundName: 'Round 2 Seat Allotment',
              roundType: 'REGULAR',
              startDate: new Date('2026-07-10T00:00:00Z'),
              endDate: new Date('2026-07-25T23:59:59Z'),
            },
          ],
        });
      }
    }

    const finalCounts = {
      universities: await prisma.university.count(),
      colleges: await prisma.educationalInstitution.count(),
      programmes: await prisma.programme.count(),
      offerings: await prisma.programmeOffering.count(),
      examinations: await prisma.examination.count(),
      admissionCycles: await prisma.admissionCycle.count(),
      counsellingSchemes: await prisma.counsellingScheme.count(),
      feeStructures: await prisma.feeStructure.count(),
      feeComponents: await prisma.feeComponent.count(),
    };
    console.log(
      'Demo data seed completed successfully:',
      JSON.stringify(finalCounts, null, 2),
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

run().catch((err) => {
  console.error('Demo data seed failed:', err);
  process.exit(1);
});
