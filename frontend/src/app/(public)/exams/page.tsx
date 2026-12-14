import type { Metadata } from 'next';
import { ExamsDirectory } from '@/components/public/exams-directory';

export const metadata: Metadata = {
  title: 'Entrance Examinations',
};

export default function ExamsPage() {
  return <ExamsDirectory />;
}
