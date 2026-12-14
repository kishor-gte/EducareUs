import type { Metadata } from 'next';
import { PublicDirectoryTemplate } from '@/components/public/directory-template';

export const metadata: Metadata = {
  title: 'Entrance & Competitive Examinations',
};

export default function ExamsPage() {
  return (
    <PublicDirectoryTemplate
      title="Entrance & Competitive Examinations"
      description="Discover board, national entrance, state entrance, university, professional, and government recruitment examinations across India."
      breadcrumb="Exams"
      filters={[
        'Examination Category',
        'Conducting Authority',
        'Target Education Level',
        'Application Status',
      ]}
    />
  );
}
