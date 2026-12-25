import type { Metadata } from 'next';
import { PublicCmsPageView } from '@/components/cms/public-cms-page-view';

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy',
  description:
    'Review EducarrUs refund eligibility, cancellation rules, and processing timelines.',
  alternates: { canonical: '/refund-cancellation-policy' },
};

export default function RefundCancellationPolicyPage() {
  return (
    <PublicCmsPageView
      slug="refund-cancellation-policy"
      fallbackTitle="Refund & Cancellation Policy"
    />
  );
}
