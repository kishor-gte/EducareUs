import type { Metadata } from 'next';
import { ExamsDirectory } from '@/components/public/exams-directory';

export const metadata: Metadata = {
  title: 'Competitive & Government Examinations',
  description:
    'Explore civil services, banking, railway, defence, teaching eligibility, and state recruitment examinations.',
};

export default function CompetitiveExamsPage() {
  return <ExamsDirectory competitiveOnly />;
}
