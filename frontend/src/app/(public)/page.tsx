import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Calculator,
  Compass,
  Cpu,
  FileCheck2,
  FlaskConical,
  GitCompare,
  GraduationCap,
  HeartPulse,
  Landmark,
  MapPin,
  Newspaper,
  Palette,
  Plane,
  Scale,
  Sprout,
  Stethoscope,
  TrendingUp,
  Utensils,
  Wrench,
} from 'lucide-react';
import { HeroSearchBar } from '@/components/public/hero-search-bar';
import { Badge, Card } from '@/components/ui/card';
import { UnavailableFeatureBanner } from '@/components/ui/states';

const PATHWAYS = [
  {
    title: 'After Class 10',
    description:
      'PUC, Class 11–12, ITI trades, Polytechnic diplomas, and skill certifications.',
    href: '/pathways/after-10th',
    tag: 'Secondary & Vocational',
  },
  {
    title: 'After Class 12',
    description:
      'Undergraduate degrees, Engineering, Medical, Law, Management, Design & more.',
    href: '/pathways/after-12th',
    tag: 'UG & Entrance',
  },
  {
    title: 'After Graduation',
    description:
      'Postgraduate programmes, Doctoral research, Professional & Competitive exams.',
    href: '/pathways/after-graduation',
    tag: 'PG, Research & Career',
  },
];

const STREAMS = [
  { label: 'Engineering', slug: 'engineering', icon: Cpu },
  { label: 'Medical', slug: 'medical', icon: Stethoscope },
  { label: 'Commerce', slug: 'commerce', icon: TrendingUp },
  { label: 'Arts', slug: 'arts', icon: BookOpen },
  { label: 'Science', slug: 'science', icon: FlaskConical },
  { label: 'Management', slug: 'management', icon: Briefcase },
  { label: 'Law', slug: 'law', icon: Scale },
  { label: 'Agriculture', slug: 'agriculture', icon: Sprout },
  { label: 'Architecture', slug: 'architecture', icon: Landmark },
  { label: 'Pharmacy', slug: 'pharmacy', icon: HeartPulse },
  { label: 'Nursing', slug: 'nursing', icon: HeartPulse },
  { label: 'Computer Apps', slug: 'computer-applications', icon: Cpu },
  { label: 'Design', slug: 'design', icon: Palette },
  { label: 'Aviation', slug: 'aviation', icon: Plane },
  { label: 'Hospitality', slug: 'hospitality', icon: Utensils },
  { label: 'ITI & Diploma', slug: 'iti-diploma', icon: Wrench },
  { label: 'Vocational', slug: 'vocational', icon: Award },
  { label: 'All Streams', slug: 'all', icon: Compass },
];

const TOOLS = [
  { title: 'College Predictor', href: '/predictors', icon: Calculator },
  { title: 'Rank Predictor', href: '/predictors', icon: TrendingUp },
  { title: 'College Comparison', href: '/compare', icon: GitCompare },
  { title: 'Eligibility Checker', href: '/predictors', icon: FileCheck2 },
  { title: 'Career Recommendations', href: '/careers', icon: Compass },
  { title: 'Scholarship Finder', href: '/scholarships', icon: Award },
];

export default function HomePage() {
  return (
    <div className="space-y-12 pb-14">
      {/* Section A: Split Hero */}
      <section className="bg-white border-b border-[var(--color-border)]">
        <div className="mx-auto max-w-[1440px] px-4 lg:px-8 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <Badge variant="teal">All-India Education Discovery Platform</Badge>
            <h1 className="text-[28px] sm:text-[36px] lg:text-[44px] font-bold tracking-tight leading-[1.15] text-[var(--color-text)]">
              Find the right education path for your future.
            </h1>
            <p className="text-sm sm:text-base text-[var(--color-text-secondary)] max-w-xl leading-relaxed">
              Explore colleges, courses, entrance examinations, career
              opportunities and scholarships across India.
            </p>

            <HeroSearchBar />

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/pathways"
                className="inline-flex items-center gap-1.5 h-9 px-4 text-sm font-medium rounded-md bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] transition-colors"
              >
                Explore Education
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/careers"
                className="inline-flex items-center gap-1.5 h-9 px-4 text-sm font-medium rounded-md border border-[var(--color-border-strong)] bg-white text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)] transition-colors"
              >
                Find Your Career Path
              </Link>
            </div>
          </div>

          {/* Lightweight Visual Arrangement */}
          <div className="lg:col-span-5">
            <div className="bg-[var(--color-bg)] border border-[var(--color-border)] rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                    <GraduationCap className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-[var(--color-text)]">
                      Structured Academic Planning
                    </p>
                    <p className="text-[11px] text-[var(--color-text-secondary)]">
                      Class 10 to Doctoral &amp; Competitive Pathways
                    </p>
                  </div>
                </div>
                <Badge variant="primary">28 States · 8 UTs</Badge>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  {
                    title: 'Institutions',
                    sub: 'Schools, PUCs, ITIs & Colleges',
                    icon: Building2,
                  },
                  {
                    title: 'Courses',
                    sub: 'Diplomas, Degrees & Trades',
                    icon: BookOpen,
                  },
                  {
                    title: 'Examinations',
                    sub: 'Entrance & Competitive',
                    icon: FileCheck2,
                  },
                  {
                    title: 'Scholarships',
                    sub: 'Central & State Aid',
                    icon: Award,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="bg-white border border-[var(--color-border)] rounded-md p-3"
                    >
                      <Icon className="h-4 w-4 text-[var(--color-primary)] mb-1.5" />
                      <p className="text-xs font-semibold text-[var(--color-text)]">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
                        {item.sub}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 lg:px-8 space-y-12">
        {/* Section B: Education Pathways */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-[var(--color-text)]">
              Choose Your Education Pathway
            </h2>
            <Link
              href="/pathways"
              className="text-xs font-medium text-[var(--color-primary)] hover:underline"
            >
              View all pathways
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PATHWAYS.map((pathway) => (
              <Link key={pathway.href} href={pathway.href} className="group">
                <Card className="p-4 h-full hover:border-[var(--color-primary)] transition-colors">
                  <Badge variant="primary" className="mb-2">
                    {pathway.tag}
                  </Badge>
                  <h3 className="text-[16px] font-semibold text-[var(--color-text)] group-hover:text-[var(--color-primary)]">
                    {pathway.title}
                  </h3>
                  <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                    {pathway.description}
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        {/* Section C: Explore Educational Streams */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-[var(--color-text)]">
              Explore Educational Streams
            </h2>
            <Link
              href="/streams"
              className="text-xs font-medium text-[var(--color-primary)] hover:underline"
            >
              All streams
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
            {STREAMS.map((stream) => {
              const Icon = stream.icon;
              return (
                <Link
                  key={stream.slug}
                  href={
                    stream.slug === 'all'
                      ? '/streams'
                      : `/streams/${stream.slug}`
                  }
                  className="flex items-center gap-2.5 px-3 py-2.5 bg-white border border-[var(--color-border)] rounded-md hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]/40 transition-colors"
                >
                  <Icon className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
                  <span className="text-[13px] font-medium text-[var(--color-text)] truncate">
                    {stream.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Section D, E, F: Master Data Directory Status (Honest Unavailable States) */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <UnavailableFeatureBanner
            title="Discover Institutions"
            moduleLabel="Phase 5 API Pending"
            description="Verified colleges, universities, PUCs, polytechnics, and ITIs will appear here once official AISHE, UDISE+, AICTE, and NMC ingestion APIs are enabled."
          />
          <UnavailableFeatureBanner
            title="Popular Courses"
            moduleLabel="Phase 5 API Pending"
            description="Undergraduate, postgraduate, diploma, and vocational programme directories will populate dynamically from PostgreSQL master tables."
          />
          <UnavailableFeatureBanner
            title="Entrance & Competitive Exams"
            moduleLabel="Phase 5 API Pending"
            description="Verified national, state, university, and recruitment exam schedules will appear once the examination directory API is published."
          />
        </section>

        {/* Section G: Admission Intelligence Tools */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-[var(--color-text)]">
            Admission Intelligence &amp; Planning Tools
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.title}
                  href={tool.href}
                  className="bg-white border border-[var(--color-border)] rounded-md p-3.5 hover:border-[var(--color-primary)] transition-colors flex flex-col justify-between gap-2"
                >
                  <Icon className="h-4 w-4 text-[var(--color-secondary)]" />
                  <div>
                    <p className="text-xs font-semibold text-[var(--color-text)]">
                      {tool.title}
                    </p>
                    <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                      Upcoming module
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Section H & I: Location & Updates */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="p-5 space-y-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[var(--color-primary)]" />
              <h2 className="text-[16px] font-semibold text-[var(--color-text)]">
                Explore by Location Across India
              </h2>
            </div>
            <p className="text-sm text-[var(--color-text-secondary)]">
              All 28 Indian states and 8 union territories are configured in our
              relational geography schema. State, district, and city discovery
              pages activate once public location endpoints are exposed.
            </p>
            <Link
              href="/colleges"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:underline pt-1"
            >
              Browse institution directory
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Card>

          <Card className="p-5 space-y-2">
            <div className="flex items-center gap-2">
              <Newspaper className="h-4 w-4 text-[var(--color-secondary)]" />
              <h2 className="text-[16px] font-semibold text-[var(--color-text)]">
                Education &amp; Admission Updates
              </h2>
            </div>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Verified examination announcements, counselling schedules, and
              scholarship notices will be published here without fabricated
              deadlines.
            </p>
            <Link
              href="/updates"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:underline pt-1"
            >
              View updates directory
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Card>
        </section>

        {/* Section J: Student CTA */}
        <section className="bg-[var(--color-primary-soft)] border border-indigo-200 rounded-lg p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-text)]">
              Create your free EducareUs account and start planning your
              education.
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)] mt-1">
              Build your verified student profile, track academic history, and
              save your preferred streams and locations.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/register"
              className="inline-flex items-center h-9 px-4 text-sm font-medium rounded-md bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] transition-colors"
            >
              Create Account
            </Link>
            <Link
              href="/pathways"
              className="inline-flex items-center h-9 px-4 text-sm font-medium rounded-md bg-white border border-[var(--color-border-strong)] text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)] transition-colors"
            >
              Explore Education
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
