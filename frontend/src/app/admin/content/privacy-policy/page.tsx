import { CmsPageEditor } from '@/components/cms/cms-page-editor';

export default function AdminPrivacyPolicyPage() {
  return (
    <CmsPageEditor
      category="PRIVACY_POLICY"
      pageLabel="Privacy Policy"
      subtitle="Manage data collection, storage, cookies, third-party services, user privacy rights, and deletion policies."
      sectionPrompts={[
        'Information Collected',
        'Purpose of Data Collection',
        'Data Usage',
        'Data Storage',
        'Cookies',
        'Third-Party Services',
        'Information Sharing',
        'User Privacy Rights',
        'Data Retention',
        'Account and Data Deletion',
        'Contact Information',
      ]}
    />
  );
}
