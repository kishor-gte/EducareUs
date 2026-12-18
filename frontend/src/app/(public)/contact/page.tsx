import Link from 'next/link';
import {
  ArrowRight,
  GraduationCap,
  HelpCircle,
  MailCheck,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  PageTransitionShell,
  PremiumHeroBanner,
} from '@/components/ui/motion-primitives';

export default function ContactPage() {
  return (
    <PageTransitionShell className="min-h-screen bg-slate-50/60 pb-14 space-y-8">
      <PremiumHeroBanner
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Contact' },
        ]}
        eyebrow="Support & Verification Channels"
        eyebrowIcon={MailCheck}
        title="Contact"
        highlight="EducareUs"
        description="Support, institutional dataset verification updates, and student workspace assistance."
      />

      <div className="mx-auto max-w-[1000px] px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="edu-stagger grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card interactive className="p-6 space-y-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <h2 className="text-base font-bold text-slate-900">
              Institutional &amp; Verification Channels
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Official support and institutional verification contact channels
              will be published prior to public production launch.
            </p>
          </Card>

          <Card interactive className="p-6 space-y-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 border border-teal-100">
              <GraduationCap className="h-5 w-5" />
            </span>
            <h2 className="text-base font-bold text-slate-900">
              Registered Student Support
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Registered students can manage account preferences, consent, and
              sessions directly from their Student Workspace.
            </p>
            <div className="pt-1">
              <Link href="/student/dashboard">
                <Button variant="outline" size="sm">
                  Open Student Workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </Card>
        </div>

        <Card className="p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-slate-600">
            <HelpCircle className="h-4 w-4 text-indigo-600 shrink-0" />
            <span>
              Looking for answers on registration, verified datasets, or privacy?
            </span>
          </div>
          <Link href="/faq">
            <Button variant="secondary" size="sm">
              Read FAQs
            </Button>
          </Link>
        </Card>
      </div>
    </PageTransitionShell>
  );
}
