import type { Metadata } from 'next';
import { PublicCmsPageView } from '@/components/cms/public-cms-page-view';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description:
    'Read EducarrUs Terms & Conditions governing platform usage, services, payments, and responsibilities.',
  alternates: { canonical: '/terms-and-conditions' },
};

export default function TermsAndConditionsPage() {
  return (
    <PublicCmsPageView
      slug="terms-and-conditions"
      fallbackTitle="Terms & Conditions"
    />
  );
}
