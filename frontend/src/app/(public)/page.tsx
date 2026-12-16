import type { Metadata } from 'next';
import { LivingThreadOverlay } from '@/components/home/living-thread-overlay';
import { HeroBranchingSection } from '@/components/home/hero-branching-section';
import { LivingCompassSection } from '@/components/home/living-compass-section';
import {
  AcademicStagesSection,
  AmbitionToAdmissionSection,
  EcosystemTransitionStrip,
} from '@/components/home/ambition-to-admission-section';
import {
  ExploreIndiaSection,
  InstitutionDiscoverySection,
  PopularCoursesSection,
} from '@/components/home/discovery-showcase-sections';
import {
  AdmissionsIntelligenceSection,
  ClosingCtaSection,
  DarkComparisonShowcaseSection,
  ExaminationIntelligenceSection,
  HomeFaqSection,
  WorkspaceUpdatesGuidanceSection,
} from '@/components/home/intelligence-and-closing-sections';

export const metadata: Metadata = {
  title: 'EducareUs — All-India Education Discovery & Admission Intelligence',
  description:
    'Explore verified Indian colleges, universities, canonical courses, academic pathways, entrance examinations, cutoffs, and side-by-side comparisons across every state and union territory.',
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      <LivingThreadOverlay>
        <div data-pathway-anchor="hero">
          <HeroBranchingSection />
        </div>
        <div data-pathway-anchor="ecosystem">
          <EcosystemTransitionStrip />
        </div>
        <div data-pathway-anchor="compass">
          <LivingCompassSection />
        </div>
        <div data-pathway-anchor="stages">
          <AcademicStagesSection />
        </div>
        <div data-pathway-anchor="journey">
          <AmbitionToAdmissionSection />
        </div>
        <div data-pathway-anchor="courses">
          <PopularCoursesSection />
        </div>
        <div data-pathway-anchor="institutions">
          <InstitutionDiscoverySection />
        </div>
        <div data-pathway-anchor="india">
          <ExploreIndiaSection />
        </div>
        <div data-pathway-anchor="exams">
          <ExaminationIntelligenceSection />
        </div>
        <div data-pathway-anchor="admissions">
          <AdmissionsIntelligenceSection />
        </div>
        <div data-pathway-anchor="dark-compare">
          <DarkComparisonShowcaseSection />
        </div>
        <div data-pathway-anchor="workspace">
          <WorkspaceUpdatesGuidanceSection />
        </div>
        <div data-pathway-anchor="faq">
          <HomeFaqSection />
        </div>
        <div data-pathway-anchor="closing">
          <ClosingCtaSection />
        </div>
      </LivingThreadOverlay>
    </div>
  );
}
