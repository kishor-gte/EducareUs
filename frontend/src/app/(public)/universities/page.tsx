import type { Metadata } from 'next';
import { PublicDirectoryTemplate } from '@/components/public/directory-template';

export const metadata: Metadata = {
  title: 'Universities in India',
};

export default function UniversitiesPage() {
  return (
    <PublicDirectoryTemplate
      title="Universities Across India"
      description="Explore Central, State, Private, Deemed Universities, Open Universities, and Institutions of National Importance."
      breadcrumb="Universities"
      filters={[
        'University Status',
        'State',
        'UGC / Statutory Recognition',
        'NAAC Accreditation',
      ]}
    />
  );
}
