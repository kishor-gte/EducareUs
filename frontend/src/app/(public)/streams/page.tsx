import type { Metadata } from 'next';
import { PublicDirectoryTemplate } from '@/components/public/directory-template';

export const metadata: Metadata = {
  title: 'Educational Streams',
};

export default function StreamsPage() {
  return (
    <PublicDirectoryTemplate
      title="Educational Streams"
      description="Explore Engineering, Medical, Commerce, Arts, Science, Management, Law, Agriculture, Architecture, Pharmacy, Nursing, Aviation, Design, Hospitality, ITI, and Vocational streams."
      breadcrumb="Streams"
    />
  );
}
