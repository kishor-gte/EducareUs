import { Card } from '@/components/ui/card';

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-[1000px] px-4 lg:px-8 py-10 space-y-5">
      <h1 className="text-2xl sm:text-[28px] font-bold text-[var(--color-text)]">
        Terms and Conditions
      </h1>
      <Card className="p-6 space-y-3 text-sm text-[var(--color-text-secondary)] leading-relaxed">
        <p>
          By creating an EducareUs student account, you agree to provide
          accurate academic and contact details and use the platform solely for
          lawful educational discovery and planning.
        </p>
      </Card>
    </div>
  );
}
