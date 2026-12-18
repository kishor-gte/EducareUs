import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from '../src/app.setup';
import { AppModule } from '../src/app.module';
import { GeminiProvider } from '../src/modules/ai/providers/gemini.provider';

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

describe('Predictors API (E2E)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(GeminiProvider)
      .useValue({
        isConfigured: () => true,
        discoverSourcesWithGrounding: () =>
          Promise.resolve({
            text: 'All India Institute of Medical Sciences Delhi MBBS 2026 NEET UG closing rank 47 (GEN, AIQ) per https://mcc.nic.in/cutoffs-2026. Maulana Azad Medical College MBBS 2026 closing rank 145 (GEN, AIQ) per https://mcc.nic.in/cutoffs-2026.',
            groundingChunks: [
              {
                title: 'MCC NEET UG Counselling Official Cutoffs',
                uri: 'https://mcc.nic.in/cutoffs-2026',
              },
            ],
            webSearchQueries: ['NEET UG MBBS MCC official cutoff 2026'],
            model: 'gemini-3.5-flash-lite',
            usage: {
              inputTokens: 100,
              outputTokens: 80,
              totalTokens: 180,
              latencyMs: 120,
            },
          }),
        extractStructured: () =>
          Promise.resolve({
            data: {
              records: [
                {
                  institutionName: 'AIIMS New Delhi',
                  city: 'New Delhi',
                  state: 'Delhi',
                  institutionType: 'Institute of National Importance',
                  ownershipType: 'Government',
                  counsellingAuthority: 'MCC',
                  counsellingRound: 'Round 1',
                  quota: 'AIQ',
                  category: 'GEN',
                  rankType: 'ALL_INDIA_RANK',
                  admissionYear: 2026,
                  openingRank: 1,
                  closingRank: 47,
                  annualTuitionFee: 1628,
                  sourceUrl: 'https://mcc.nic.in/cutoffs-2026',
                  sourceTitle: 'MCC Official Cutoff 2026',
                },
                {
                  institutionName: 'Maulana Azad Medical College',
                  city: 'New Delhi',
                  state: 'Delhi',
                  institutionType: 'Medical College',
                  ownershipType: 'Government',
                  counsellingAuthority: 'MCC',
                  counsellingRound: 'Round 1',
                  quota: 'AIQ',
                  category: 'GEN',
                  rankType: 'ALL_INDIA_RANK',
                  admissionYear: 2026,
                  openingRank: 48,
                  closingRank: 145,
                  annualTuitionFee: 2445,
                  sourceUrl: 'https://mcc.nic.in/cutoffs-2026',
                  sourceTitle: 'MCC Official Cutoff 2026',
                },
              ],
              explanations: [
                {
                  institutionName: 'AIIMS New Delhi',
                  explanation:
                    'Your NEET UG rank is within the 2026 MCC Round 1 closing rank of 47 for GEN AIQ.',
                },
              ],
            },
            model: 'gemini-3.5-flash-lite',
            usage: {
              inputTokens: 120,
              outputTokens: 100,
              totalTokens: 220,
              latencyMs: 110,
            },
          }),
      })
      .compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('GET /api/v1/predictors/programmes returns strictly the 16 supported programmes', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/predictors/programmes')
      .expect(200);

    const body = res.body as ApiEnvelope<{
      total: number;
      programmes: Array<{ code: string }>;
    }>;
    expect(body.data.total).toBe(16);
    const codes = body.data.programmes.map((p) => p.code);
    expect(codes).toContain('MBBS');
    expect(codes).toContain('BE_BTECH');
    expect(codes).toContain('MCA');
    expect(codes).not.toContain('LLB');
  });

  it('GET /api/v1/predictors/filters returns dynamic filters for MBBS and BE_BTECH', async () => {
    const mbbs = await request(app.getHttpServer())
      .get('/api/v1/predictors/filters?programmeCode=MBBS')
      .expect(200);

    const mbbsBody = mbbs.body as ApiEnvelope<{
      examinations: Array<{ code: string }>;
    }>;
    expect(mbbsBody.data.examinations.map((e) => e.code)).toEqual(['NEET_UG']);

    const btech = await request(app.getHttpServer())
      .get(
        '/api/v1/predictors/filters?programmeCode=BE_BTECH&examinationCode=KCET&counsellingAuthority=KEA',
      )
      .expect(200);

    const btechBody = btech.body as ApiEnvelope<{
      categories: Array<{ code: string }>;
    }>;
    expect(btechBody.data.categories.some((c) => c.code === '2AG')).toBe(true);
  });

  it('POST /api/v1/predictors/predict rejects unsupported programmes and invalid exam combinations', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/predictors/predict')
      .send({
        programmeCode: 'LLB',
        admissionYear: 2027,
        examinationCode: 'CLAT',
        examinationYear: 2026,
        allIndiaRank: 200,
        category: 'GEN',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/predictors/predict')
      .send({
        programmeCode: 'MBBS',
        admissionYear: 2027,
        examinationCode: 'JEE_MAIN',
        examinationYear: 2026,
        allIndiaRank: 200,
        category: 'GEN',
      })
      .expect(400);
  });

  it('runs a full prediction job and returns verified results & sources', async () => {
    const startRes = await request(app.getHttpServer())
      .post('/api/v1/predictors/predict')
      .send({
        programmeCode: 'MBBS',
        admissionYear: 2027,
        examinationCode: 'NEET_UG',
        examinationYear: 2026,
        allIndiaRank: 40,
        score: 710,
        category: 'GEN',
        counsellingAuthority: 'MCC',
        quota: 'AIQ',
      });
    expect(startRes.status).toBe(202);

    const startBody = startRes.body as ApiEnvelope<{
      requestId: string;
      jobStatus: string;
    }>;
    const requestId = startBody.data.requestId;
    expect(requestId).toBeTruthy();

    let status = startBody.data.jobStatus;
    for (
      let i = 0;
      i < 20 && status !== 'COMPLETED' && status !== 'FAILED';
      i++
    ) {
      await new Promise((r) => setTimeout(r, 250));
      const jobRes = await request(app.getHttpServer())
        .get(`/api/v1/predictors/jobs/${requestId}`)
        .expect(200);
      const jobBody = jobRes.body as ApiEnvelope<{ jobStatus: string }>;
      status = jobBody.data.jobStatus;
    }

    expect(status).toBe('COMPLETED');

    const resultRes = await request(app.getHttpServer())
      .get(`/api/v1/predictors/results/${requestId}`)
      .expect(200);

    const resultBody = resultRes.body as ApiEnvelope<{
      results: Array<{ admissionChance: string }>;
      sources: Array<{ isOfficial: boolean }>;
    }>;
    expect(resultBody.data.results.length).toBeGreaterThanOrEqual(2);
    expect(resultBody.data.results[0].admissionChance).toBe('HIGH');
    expect(resultBody.data.sources.length).toBeGreaterThanOrEqual(1);
    expect(resultBody.data.sources[0].isOfficial).toBe(true);
  });

  it('protects student-only predictor endpoints when unauthenticated', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/predictors/history')
      .expect(401);

    await request(app.getHttpServer())
      .get('/api/v1/predictors/profile-prefill')
      .expect(401);
  });
});
