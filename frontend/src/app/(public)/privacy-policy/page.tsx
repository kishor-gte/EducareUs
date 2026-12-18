import { Lock } from 'lucide-react';
import { Card } from '@/components/ui/card';
import {
  PageTransitionShell,
  PremiumHeroBanner,
} from '@/components/ui/motion-primitives';

export default function PrivacyPolicyPage() {
  return (
    <PageTransitionShell className="min-h-screen bg-slate-50/60 pb-14 space-y-8">
      <PremiumHeroBanner
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Privacy Policy' },
        ]}
        eyebrow="Student Data Protection & Consent"
        eyebrowIcon={Lock}
        title="Privacy"
        highlight="Policy"
        description="How EducareUs collects, safeguards, and empowers students to manage personal and academic records."
      />

      <div className="mx-auto max-w-[1000px] px-4 sm:px-6 lg:px-8">
        <Card className="p-6 sm:p-8 space-y-4 text-sm text-[var(--color-text-secondary)] leading-relaxed">
          <p className="text-slate-700 font-medium">
            EducareUs collects only the personal, academic, and preference data
            necessary to provide educational discovery and profile management.
          </p>
          <p>
            Optional marketing communications are never preselected and may be
            withdrawn at any time from your Security &amp; Privacy settings. You
            may also submit a verified account deletion request for PII
            anonymisation.
          </p>
        </Card>
      </div>
    </PageTransitionShell>
  );
}
