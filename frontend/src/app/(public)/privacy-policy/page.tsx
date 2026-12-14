import { Card } from '@/components/ui/card';

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-[1000px] px-4 lg:px-8 py-10 space-y-5">
      <h1 className="text-2xl sm:text-[28px] font-bold text-[var(--color-text)]">
        Privacy Policy
      </h1>
      <Card className="p-6 space-y-3 text-sm text-[var(--color-text-secondary)] leading-relaxed">
        <p>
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
  );
}
