import { Card } from '@/components/ui/card';

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-[1000px] px-4 lg:px-8 py-10 space-y-5">
      <h1 className="text-2xl sm:text-[28px] font-bold text-[var(--color-text)]">
        Contact EducareUs
      </h1>
      <Card className="p-6 space-y-2 text-sm text-[var(--color-text-secondary)]">
        <p>
          Official support and institutional verification contact channels will
          be published prior to public production launch.
        </p>
        <p>
          Registered students can manage account preferences, consent, and
          sessions directly from their Student Workspace.
        </p>
      </Card>
    </div>
  );
}
