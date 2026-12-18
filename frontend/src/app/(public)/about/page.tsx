import Link from 'next/link';
import {
  ArrowRight,
  Compass,
  Database,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  PageTransitionShell,
  PremiumHeroBanner,
} from '@/components/ui/motion-primitives';

export default function AboutPage() {
  const pillars = [
    {
      icon: Layers,
      title: 'Comprehensive Indian Taxonomy',
      body: 'Accommodates every recognised Indian educational pathway—PUC, Class 11–12, ITI, Polytechnic, Diploma, Engineering, Medical, AYUSH, Commerce, Arts, Science, Law, Management, Agriculture, Architecture, Aviation, Pharmacy, Nursing, and Doctoral research.',
    },
    {
      icon: Database,
      title: 'Zero Fabricated Records',
      body: 'Strict data provenance ensures institutional directories, seat matrices, fee structures, and cutoffs appear strictly from verified statutory authorities and approved official sources.',
    },
    {
      icon: ShieldCheck,
      title: 'Privacy & Role Governance',
      body: 'Built with Argon2id security, verified counselling workflows, explicit student consent tracking, and deterministic eligibility intelligence.',
    },
  ];

  return (
    <PageTransitionShell className="min-h-screen bg-slate-50/60 pb-14 space-y-8">
      <PremiumHeroBanner
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'About EducareUs' },
        ]}
        eyebrow="Nationwide Indian Education Intelligence"
        eyebrowIcon={Sparkles}
        title="About"
        highlight="EducareUs"
        description="A nationwide Indian education discovery, entrance examination, career guidance, and admission intelligence platform supporting learners from Class 10 onwards."
        actions={
          <Link href="/colleges">
            <Button size="sm">
              Explore Colleges
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        }
      />

      <div className="mx-auto max-w-[1140px] px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="edu-stagger grid grid-cols-1 md:grid-cols-3 gap-4">
          {pillars.map((p) => {
            const Icon = p.icon;
            return (
              <Card key={p.title} interactive className="p-6 space-y-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  {p.title}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {p.body}
                </p>
              </Card>
            );
          })}
        </div>

        <Card className="p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-br from-white via-white to-indigo-50/40">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Compass className="h-4 w-4 text-indigo-600" />
              Ready to evaluate admissions or career pathways?
            </h2>
            <p className="text-sm text-slate-600">
              Try the AI College Predictor or browse verified statutory
              institutions across all states and union territories.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Link href="/predictors">
              <Button size="sm">AI College Predictor</Button>
            </Link>
            <Link href="/careers">
              <Button variant="outline" size="sm">
                Career Pathways
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </PageTransitionShell>
  );
}
