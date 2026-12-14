import Link from 'next/link';
import { Card } from '@/components/ui/card';

export default function PathwaysPage() {
  const pathways = [
    {
      title: 'After Class 10',
      href: '/pathways/after-10th',
      desc: 'PUC, Class 11–12 (Science, Commerce, Arts), ITI trades, Polytechnic diplomas, and vocational skill programmes.',
    },
    {
      title: 'After Class 12',
      href: '/pathways/after-12th',
      desc: 'Engineering, Medical, Dental, AYUSH, Nursing, Pharmacy, Law, Management, Design, Agriculture, and Undergraduate degrees.',
    },
    {
      title: 'After Graduation',
      href: '/pathways/after-graduation',
      desc: 'Postgraduate degrees, PG Diplomas, Doctoral research, Professional certifications, and Competitive examinations.',
    },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-4 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-[28px] font-bold text-[var(--color-text)]">
          Indian Education Pathways
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1">
          Explore recognised educational routes from Class 10 onwards across
          India.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {pathways.map((p) => (
          <Link key={p.href} href={p.href}>
            <Card className="p-5 h-full hover:border-[var(--color-primary)] transition-colors">
              <h2 className="text-base font-semibold text-[var(--color-text)]">
                {p.title}
              </h2>
              <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">
                {p.desc}
              </p>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
