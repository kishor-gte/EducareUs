'use client';

import { use } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  ChevronRight,
  GraduationCap,
  Info,
  Layers,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';
import { CompareToggleButton } from '@/components/compare/compare-toggle-button';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';

interface NamedEntity {
  id?: string;
  code?: string;
  name?: string;
  slug?: string;
  displayLabel?: string;
}

interface CourseOfferingItem {
  id: string;
  totalIntake?: number | null;
  institution?: {
    id: string;
    canonicalName: string;
    shortName?: string | null;
    slug: string;
    state?: NamedEntity | null;
    district?: NamedEntity | null;
    ownership?: NamedEntity | null;
    institutionType?: NamedEntity | null;
  } | null;
  studyMode?: NamedEntity | null;
}

export default function CourseDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);

  const detailQuery = useQuery({
    queryKey: ['public-programme-detail', slug],
    queryFn: () => discoveryService.getProgrammeBySlug(slug),
  });

  if (detailQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <Link
          href="/courses"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Courses &amp; Programmes
        </Link>
        <ErrorState
          title="Programme not found or unavailable"
          message="This programme may not be active or could not be loaded."
          onRetry={() => void detailQuery.refetch()}
        />
      </div>
    );
  }

  const prog = detailQuery.data as Record<string, unknown>;
  const name = String(prog.name ?? 'Programme');
  const shortName = prog.shortName ? String(prog.shortName) : null;
  const description = prog.description ? String(prog.description) : null;
  const educationLevel = prog.educationLevel as NamedEntity | null;
  const qualification = prog.qualification as NamedEntity | null;
  const stream = prog.stream as NamedEntity | null;
  const discipline = prog.discipline as NamedEntity | null;
  const branch = prog.branch as NamedEntity | null;
  const specialisation = prog.specialisation as NamedEntity | null;
  const defaultDuration = prog.defaultDuration as NamedEntity | null;
  const defaultStudyMode = prog.defaultStudyMode as NamedEntity | null;
  const defaultLearningMode = prog.defaultLearningMode as NamedEntity | null;
  const creditSystem = prog.creditSystem as NamedEntity | null;
  const eligibilities =
    (prog.eligibilities as Array<{
      id: string;
      pathwayType?: string | null;
      minPercentage?: number | string | null;
      minimumMarksPercentage?: number | null;
      minAge?: number | null;
      maxAge?: number | null;
      notes?: string | null;
      description?: string | null;
      entryQualificationLevel?: NamedEntity | null;
      requiredStream?: NamedEntity | null;
    }>) ?? [];
  const offerings = (prog.offerings as CourseOfferingItem[]) ?? [];

  const sectionTabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'eligibility', label: 'Eligibility' },
    { id: 'specialisations', label: 'Specialisations' },
    { id: 'institutions', label: `Offering Institutions (${offerings.length})` },
  ];

  return (
    <div className="edu-enhanced edu-page-enter min-h-screen bg-slate-50/60 pb-16">
      <div className="edu-hero-band">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-slate-500"
          >
            <Link href="/" className="hover:text-indigo-600">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/courses" className="hover:text-indigo-600">
              Courses &amp; Programmes
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-slate-800">{name}</span>
          </nav>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {educationLevel?.name && (
                  <Badge variant="info">{educationLevel.name}</Badge>
                )}
                {qualification?.name && (
                  <Badge variant="success">{qualification.name}</Badge>
                )}
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {name}
                {shortName && shortName !== name && (
                  <span className="ml-2 text-lg font-medium text-slate-500">
                    ({shortName})
                  </span>
                )}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                {stream?.name && (
                  <span className="inline-flex items-center gap-1">
                    <Layers className="h-4 w-4 text-slate-400" />
                    {stream.name}
                  </span>
                )}
                {discipline?.name && (
                  <span className="inline-flex items-center gap-1">
                    <GraduationCap className="h-4 w-4 text-slate-400" />
                    {discipline.name}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SaveBookmarkButton
                entityType="PROGRAMME"
                entityId={String(prog.id)}
                label={shortName || name}
                variant="button"
                stopPropagation={false}
              />
              <CompareToggleButton
                mode="PROGRAMME"
                item={{
                  id: String(prog.id),
                  label: shortName || name,
                  sublabel:
                    [educationLevel?.name, stream?.name]
                      .filter(Boolean)
                      .join(' • ') || null,
                }}
                variant="button"
                stopPropagation={false}
              />
              <Link href="/courses">
                <Button variant="outline" size="sm" className="gap-1.5">
                  <ArrowLeft className="h-4 w-4" />
                  Back to Courses
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Section Anchor Tabs */}
      <div className="sticky top-[57px] z-20 border-b border-slate-200/90 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
          {sectionTabs.map((tab) => (
            <a
              key={tab.id}
              href={`#${tab.id}`}
              className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 transition-all hover:bg-indigo-50 hover:text-indigo-700"
            >
              {tab.label}
            </a>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-6 grid max-w-7xl grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="space-y-6 lg:col-span-2">
          <section id="overview" className="scroll-mt-28">
            <Card className="p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <Info className="h-5 w-5 text-indigo-600" />
                Overview
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                {description ??
                  `${name} is an active academic programme under ${stream?.name ?? 'the EducareUs academic taxonomy'}.`}
              </p>
            </Card>
          </section>

          <section id="eligibility" className="scroll-mt-28">
            <Card className="p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <ShieldCheck className="h-5 w-5 text-indigo-600" />
                Eligibility
              </h2>
              {eligibilities.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  General eligibility rules have not been published yet.
                  Eligibility may vary by institution and academic year.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {eligibilities.map((e) => {
                    const minPct = e.minPercentage ?? e.minimumMarksPercentage;
                    const label =
                      e.notes ??
                      e.description ??
                      ([
                        e.entryQualificationLevel?.name
                          ? `Entry: ${e.entryQualificationLevel.name}`
                          : null,
                        e.requiredStream?.name
                          ? `Stream: ${e.requiredStream.name}`
                          : null,
                        e.pathwayType ? `Pathway: ${e.pathwayType}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') ||
                        'Eligibility criteria recorded.');
                    return (
                      <div
                        key={e.id}
                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-sm text-slate-700"
                      >
                        {label}
                        {minPct !== null && minPct !== undefined && (
                          <span className="ml-2 font-medium text-indigo-700">
                            (Min. {String(minPct)}%)
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          </section>

          <section id="specialisations" className="scroll-mt-28">
            <Card className="p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <BookOpen className="h-5 w-5 text-indigo-600" />
                Branch &amp; Specialisation
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {branch?.name && <Badge variant="info">{branch.name}</Badge>}
                {specialisation?.name && (
                  <Badge variant="success">{specialisation.name}</Badge>
                )}
                {!branch?.name && !specialisation?.name && (
                  <p className="text-sm text-slate-500">
                    No separate branch or specialisation recorded for this
                    programme.
                  </p>
                )}
              </div>
            </Card>
          </section>

          <section id="institutions" className="scroll-mt-28">
            <Card className="p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <Building2 className="h-5 w-5 text-indigo-600" />
                Colleges Offering This Programme ({offerings.length})
              </h2>
              {offerings.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  No published institution offerings are currently linked to
                  this programme.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {offerings.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        {o.institution?.slug ? (
                          <Link
                            href={`/colleges/${o.institution.slug}`}
                            className="text-sm font-semibold text-slate-900 hover:text-indigo-700"
                          >
                            {o.institution.canonicalName}
                          </Link>
                        ) : (
                          <p className="text-sm font-semibold text-slate-900">
                            {o.institution?.canonicalName ?? 'Institution'}
                          </p>
                        )}
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          {(o.institution?.district?.name ||
                            o.institution?.state?.name) && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {[
                                o.institution.district?.name,
                                o.institution.state?.name,
                              ]
                                .filter(Boolean)
                                .join(', ')}
                            </span>
                          )}
                          {o.studyMode?.name && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5">
                              {o.studyMode.name}
                            </span>
                          )}
                          {o.totalIntake !== null &&
                            o.totalIntake !== undefined && (
                              <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-medium text-indigo-700">
                                {o.totalIntake} seats
                              </span>
                            )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <CompareToggleButton
                          mode="PROGRAMME_OFFERING"
                          item={{
                            id: o.id,
                            label: `${shortName || name} — ${o.institution?.shortName || o.institution?.canonicalName || 'College'}`,
                            sublabel: o.studyMode?.name ?? null,
                          }}
                          variant="pill"
                        />
                        <SaveBookmarkButton
                          entityType="PROGRAMME_OFFERING"
                          entityId={o.id}
                          label={`${shortName || name} at ${o.institution?.shortName || o.institution?.canonicalName || 'College'}`}
                          variant="pill"
                        />
                        {o.institution?.slug && (
                          <Link href={`/colleges/${o.institution.slug}`}>
                            <Button variant="outline" size="sm">
                              View Institution
                            </Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </section>
        </div>

        <aside className="space-y-4">
          <Card className="sticky top-28 space-y-3 p-5">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              At a Glance
            </h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Level</dt>
                <dd className="font-medium text-slate-900">
                  {educationLevel?.name ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Qualification</dt>
                <dd className="font-medium text-slate-900">
                  {qualification?.name ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Stream</dt>
                <dd className="font-medium text-slate-900">
                  {stream?.name ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Duration</dt>
                <dd className="font-medium text-slate-900">
                  {defaultDuration?.displayLabel ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Study Mode</dt>
                <dd className="font-medium text-slate-900">
                  {defaultStudyMode?.name ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Learning Mode</dt>
                <dd className="font-medium text-slate-900">
                  {defaultLearningMode?.name ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Credit System</dt>
                <dd className="font-medium text-slate-900">
                  {creditSystem?.name ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Institutions</dt>
                <dd className="font-medium text-slate-900">
                  {offerings.length}
                </dd>
              </div>
            </dl>
          </Card>
        </aside>
      </div>
    </div>
  );
}
