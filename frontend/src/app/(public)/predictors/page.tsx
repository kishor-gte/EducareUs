import { PublicDirectoryTemplate } from '@/components/public/directory-template';

export default function PredictorsPage() {
  return (
    <PublicDirectoryTemplate
      title="Admission & Rank Predictors"
      description="College Predictor, Rank Predictor, and Eligibility Checker tools will activate once historical cutoff and seat-matrix APIs are enabled. No fabricated admission probabilities are generated."
      breadcrumb="Predictors"
      moduleLabel="Upcoming Intelligence Module"
    />
  );
}
