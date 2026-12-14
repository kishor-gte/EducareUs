import type { Metadata } from 'next';
import { PublicDirectoryTemplate } from '@/components/public/directory-template';

export const metadata: Metadata = {
  title: 'Courses & Programmes',
};

export default function CoursesPage() {
  return (
    <PublicDirectoryTemplate
      title="Courses & Programmes"
      description="Browse programmes across Class 11–12, PUC, ITI trades, Polytechnic diplomas, Undergraduate, Postgraduate, Professional, and Doctoral levels."
      breadcrumb="Courses"
      filters={[
        'Education Level',
        'Stream & Discipline',
        'Qualification & Branch',
        'Duration & Study Mode',
        'Entry Qualification',
      ]}
    />
  );
}
