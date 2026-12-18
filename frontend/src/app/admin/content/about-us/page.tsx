import { CmsPageEditor } from '@/components/cms/cms-page-editor';

export default function AdminAboutUsPage() {
  return (
    <CmsPageEditor
      category="ABOUT_US"
      pageLabel="About Us"
      subtitle="Manage company introduction, vision, mission, journey, core values, services, and team information."
      showEffectiveDate={false}
      sectionPrompts={[
        'About EducareUs',
        'Company Introduction',
        'Vision',
        'Mission',
        'Our Journey',
        'Core Values',
        'Services Offered',
        'Team Information',
        'Why Choose EducareUs',
      ]}
    />
  );
}
