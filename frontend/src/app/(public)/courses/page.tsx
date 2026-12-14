import type { Metadata } from 'next';
import { CoursesDirectory } from '@/components/public/courses-directory';

export const metadata: Metadata = {
  title: 'Courses & Programmes',
};

export default function CoursesPage() {
  return <CoursesDirectory />;
}
