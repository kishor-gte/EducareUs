import type { Metadata } from 'next';
import { PublicDirectoryTemplate } from '@/components/public/directory-template';

export const metadata: Metadata = {
  title: 'Colleges & Institutions',
  description:
    'Discover verified colleges, PUCs, ITIs, polytechnics, and professional institutes across India.',
};

export default function CollegesPage() {
  return (
    <PublicDirectoryTemplate
      title="Colleges & Institutions"
      description="Search and filter higher secondary schools, PUC colleges, ITIs, polytechnics, engineering, medical, degree, law, and management institutions across all 28 states and 8 union territories."
      breadcrumb="Colleges"
      filters={[
        'State & District',
        'Institution Type',
        'Ownership (Govt / Aided / Private)',
        'Stream & Programme',
        'Accreditation & Approvals',
        'Study Mode & Fees',
      ]}
    />
  );
}
