import { CmsPageEditor } from '@/components/cms/cms-page-editor';

export default function AdminTermsPage() {
  return (
    <CmsPageEditor
      category="TERMS_AND_CONDITIONS"
      pageLabel="Terms & Conditions"
      subtitle="Manage legal terms, eligibility, acceptable use, payment terms, intellectual property, and liability."
      sectionPrompts={[
        'Introduction',
        'Eligibility',
        'User Responsibilities',
        'Account Usage',
        'Platform Services',
        'Acceptable Use',
        'Payment Terms',
        'Intellectual Property',
        'Account Termination',
        'Limitation of Liability',
      ]}
    />
  );
}
