import type { Metadata } from 'next';
import { CollegesDirectory } from '@/components/public/colleges-directory';

export const metadata: Metadata = {
  title: 'Colleges & Institutions',
  description:
    'Discover verified colleges, PUCs, ITIs, polytechnics, and professional institutes across India.',
};

export default function CollegesPage() {
  return <CollegesDirectory />;
}
