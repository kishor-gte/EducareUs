import Link from 'next/link';
import { HelpCircle, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  PageTransitionShell,
  PremiumHeroBanner,
} from '@/components/ui/motion-primitives';

const FAQS = [
  {
    q: 'Who can register on EducareUs?',
    a: 'Students across India from Class 10 onwards can register using a valid 10-digit Indian mobile number and OTP verification.',
  },
  {
    q: 'Are college listings and exam dates verified?',
    a: 'Yes. EducareUs only displays institutional, course, and examination records backed by verified official datasets once ingested.',
  },
  {
    q: 'How is my personal and academic data protected?',
    a: 'Passwords use Argon2id hashing, sessions use HttpOnly refresh cookies with reuse detection, and consent history is explicitly tracked.',
  },
];

export default function FaqPage() {
  return (
    <PageTransitionShell className="min-h-screen bg-slate-50/60 pb-14 space-y-8">
      <PremiumHeroBanner
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'FAQ' },
        ]}
        eyebrow="Platform Answers & Data Standards"
        eyebrowIcon={HelpCircle}
        title="Frequently Asked"
        highlight="Questions"
        description="Everything you need to know about registration, official statutory datasets, and student data privacy."
      />

      <div className="mx-auto max-w-[1000px] px-4 sm:px-6 lg:px-8 space-y-4">
        <div className="edu-stagger space-y-3">
          {FAQS.map((item, idx) => (
            <Card key={item.q} interactive className="p-5 sm:p-6 space-y-2">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-700 border border-indigo-100 edu-tabular">
                  0{idx + 1}
                </span>
                <div className="space-y-1.5">
                  <h2 className="text-base font-bold text-slate-900">
                    {item.q}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {item.a}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Card className="p-5 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-br from-white to-indigo-50/40">
          <span className="flex items-center gap-2 text-sm text-slate-600">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
            Need policy details or account privacy controls?
          </span>
          <div className="flex gap-2">
            <Link href="/privacy-policy">
              <Button variant="outline" size="sm">
                Privacy Policy
              </Button>
            </Link>
            <Link href="/contact">
              <Button size="sm">Contact</Button>
            </Link>
          </div>
        </Card>
      </div>
    </PageTransitionShell>
  );
}
