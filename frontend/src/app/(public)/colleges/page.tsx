import type { Metadata } from 'next';
import { StudentExploreColleges } from '@/components/student/student-explore-colleges';

export const metadata: Metadata = {
  title: 'Colleges & Institutions',
  description:
    'Discover verified colleges, PUCs, ITIs, polytechnics, and professional institutes across India.',
};

export default function CollegesPage() {
  return (
    <div className="edu-enhanced edu-page-enter min-h-screen bg-[#F7F8FC]">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <StudentExploreColleges detailBasePath="/colleges" />
      </div>
    </div>
  );
}
