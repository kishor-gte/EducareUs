import type { Metadata } from 'next';
import { UniversitiesDirectory } from '@/components/public/universities-directory';

export const metadata: Metadata = {
  title: 'Universities in India',
};

export default function UniversitiesPage() {
  return <UniversitiesDirectory />;
}
