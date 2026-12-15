import type { Metadata } from 'next';
import { ExamCalendarClient } from '@/components/public/exam-calendar-client';

export const metadata: Metadata = {
  title: 'Examination Calendar',
  description:
    'Verified Indian entrance examination schedules, registration deadlines, admit card releases, and result dates.',
};

export default function ExamCalendarPage() {
  return <ExamCalendarClient />;
}
