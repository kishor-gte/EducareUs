import type { Metadata } from 'next';
import { PublicCmsPageView } from '@/components/cms/public-cms-page-view';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'Learn how EducarrUs collects, uses, stores, and protects your personal and academic information.',
  alternates: { canonical: '/privacy-policy' },
};

export default function PrivacyPolicyPage() {
  return (
    <PublicCmsPageView slug="privacy-policy" fallbackTitle="Privacy Policy" />
  );
}
