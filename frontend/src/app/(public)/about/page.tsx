import { Card } from '@/components/ui/card';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[1000px] px-4 lg:px-8 py-10 space-y-5">
      <h1 className="text-2xl sm:text-[28px] font-bold text-[var(--color-text)]">
        About EducareUs
      </h1>
      <Card className="p-6 space-y-3 text-sm text-[var(--color-text-secondary)] leading-relaxed">
        <p>
          EducareUs is a nationwide Indian education discovery, entrance
          examination, career guidance, and admission intelligence platform
          supporting learners from Class 10 onwards.
        </p>
        <p>
          Our architecture accommodates every recognised Indian educational
          pathway—PUC, Class 11–12, ITI, Polytechnic, Diploma, Engineering,
          Medical, Commerce, Arts, Science, Law, Management, Agriculture,
          Architecture, Aviation, Pharmacy, Nursing, and Doctoral research—with
          strict data provenance and zero fabricated records.
        </p>
      </Card>
    </div>
  );
}
