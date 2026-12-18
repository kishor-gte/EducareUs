import { FileText } from 'lucide-react';
import { Card } from '@/components/ui/card';
import {
  PageTransitionShell,
  PremiumHeroBanner,
} from '@/components/ui/motion-primitives';

export default function TermsPage() {
  return (
    <PageTransitionShell className="min-h-screen bg-slate-50/60 pb-14 space-y-8">
      <PremiumHeroBanner
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Terms and Conditions' },
        ]}
        eyebrow="Platform Governance"
        eyebrowIcon={FileText}
        title="Terms and"
        highlight="Conditions"
        description="Terms governing lawful educational discovery and student account stewardship on EducareUs."
      />

      <div className="mx-auto max-w-[1000px] px-4 sm:px-6 lg:px-8">
        <Card className="p-6 sm:p-8 space-y-3 text-sm text-[var(--color-text-secondary)] leading-relaxed">
          <p className="text-slate-700">
            By creating an EducareUs student account, you agree to provide
            accurate academic and contact details and use the platform solely
            for lawful educational discovery and planning.
          </p>
        </Card>
      </div>
    </PageTransitionShell>
  );
}
