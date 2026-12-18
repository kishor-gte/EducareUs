import Link from 'next/link';
import { ArrowRight, BookOpen, Compass, GraduationCap, Route } from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import {
  PageTransitionShell,
  PremiumHeroBanner,
} from '@/components/ui/motion-primitives';

export default function PathwaysPage() {
  const pathways = [
    {
      stage: 'Stage 01',
      icon: BookOpen,
      badge: 'Foundation & Vocational',
      title: 'After Class 10',
      href: '/pathways/after-10th',
      desc: 'PUC, Class 11–12 (Science, Commerce, Arts), ITI trades, Polytechnic diplomas, and vocational skill programmes.',
    },
    {
      stage: 'Stage 02',
      icon: GraduationCap,
      badge: 'Undergraduate & Professional',
      title: 'After Class 12',
      href: '/pathways/after-12th',
      desc: 'Engineering, Medical, Dental, AYUSH, Nursing, Pharmacy, Law, Management, Design, Agriculture, and Undergraduate degrees.',
    },
    {
      stage: 'Stage 03',
      icon: Route,
      badge: 'Specialisation & Research',
      title: 'After Graduation',
      href: '/pathways/after-graduation',
      desc: 'Postgraduate degrees, PG Diplomas, Doctoral research, Professional certifications, and Competitive examinations.',
    },
  ];

  return (
    <PageTransitionShell className="min-h-screen bg-slate-50/60 pb-14 space-y-8">
      <PremiumHeroBanner
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Education Pathways' },
        ]}
        eyebrow="Class 10 to Doctoral Progression"
        eyebrowIcon={Compass}
        title="Indian Education"
        highlight="Pathways"
        description="Explore recognised educational routes from Class 10 onwards across India."
      />

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="edu-stagger grid grid-cols-1 md:grid-cols-3 gap-5">
          {pathways.map((p) => {
            const Icon = p.icon;
            return (
              <Link key={p.href} href={p.href} className="group block h-full">
                <Card
                  interactive
                  className="p-6 h-full flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                        <Icon className="h-5 w-5" />
                      </span>
                      <Badge variant="primary">{p.stage}</Badge>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {p.badge}
                      </p>
                      <h2 className="mt-1 text-lg font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                        {p.title}
                      </h2>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {p.desc}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-indigo-600">
                    <span>Explore Pathway</span>
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </PageTransitionShell>
  );
}
