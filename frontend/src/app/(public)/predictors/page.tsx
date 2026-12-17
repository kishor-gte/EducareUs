import type { Metadata } from 'next';
import { CollegePredictorClient } from '@/components/predictors/college-predictor-client';

export const metadata: Metadata = {
  title: 'AI College Predictor | EducareUs',
  description:
    'Discover colleges that match your scores, eligibility and admission preferences using the latest available admission data.',
};

export default function PredictorsPage() {
  return <CollegePredictorClient />;
}
