import { CmsPageEditor } from '@/components/cms/cms-page-editor';

export default function AdminRefundPolicyPage() {
  return (
    <CmsPageEditor
      category="REFUND_CANCELLATION_POLICY"
      pageLabel="Refund & Cancellation Policy"
      subtitle="Manage refund eligibility, cancellation rules, processing timelines, and counselling package terms."
      sectionPrompts={[
        'Refund Eligibility',
        'Cancellation Conditions',
        'Refund Processing Timeline',
        'Non-Refundable Services',
        'Payment-Related Conditions',
        'Subscription Cancellation',
        'Counselling Package Cancellation',
        'Refund Request Process',
        'Contact Details',
      ]}
    />
  );
}
