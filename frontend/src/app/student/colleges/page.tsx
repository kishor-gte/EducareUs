import type { Metadata } from 'next';
import { StudentExploreColleges } from '@/components/student/student-explore-colleges';

export const metadata: Metadata = {
  title: 'Explore Colleges | Student Portal',
  description:
    'Discover verified colleges, PUCs, ITIs, polytechnics, and professional institutes across India.',
};

export default function StudentCollegesPage() {
  return <StudentExploreColleges detailBasePath="/student/colleges" />;
}
