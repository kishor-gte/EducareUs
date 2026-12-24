import type { Metadata } from 'next';
import {
  homeBodyFont,
  homeHeadingFont,
} from '@/components/home/redesign/home-fonts';
import { HomeHero } from '@/components/home/redesign/home-hero';
import { HomeQuickTools } from '@/components/home/redesign/home-quick-tools';
import { HomeStudyStreams } from '@/components/home/redesign/home-study-streams';
import { HomeFeaturedInstitutions } from '@/components/home/redesign/home-featured-institutions';
import { HomePopularCourses } from '@/components/home/redesign/home-popular-courses';
import { HomeUpcomingExams } from '@/components/home/redesign/home-upcoming-exams';
import { HomePredictorCompare } from '@/components/home/redesign/home-predictor-compare';
import { HomeCounselling } from '@/components/home/redesign/home-counselling';
import { HomeHowItWorks } from '@/components/home/redesign/home-how-it-works';
import { HomeUpdatesAndFaq } from '@/components/home/redesign/home-updates-faq';

export const metadata: Metadata = {
  title: 'EducareUs — Discover the Right Education. Build the Right Future.',
  description:
    'Explore colleges, universities, courses, entrance exams and personalized admission guidance across India.',
};

export default function HomePage() {
  return (
    <div
      className={`${homeHeadingFont.variable} ${homeBodyFont.variable} font-[family-name:var(--font-home-body)] bg-[#F3F4F6] text-[#102438]`}
    >
      <HomeHero />
      <HomeQuickTools />
      <HomeStudyStreams />
      <HomeFeaturedInstitutions />
      <HomePopularCourses />
      <HomeUpcomingExams />
      <HomePredictorCompare />
      <HomeCounselling />
      <HomeHowItWorks />
      <HomeUpdatesAndFaq />
    </div>
  );
}
