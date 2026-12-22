'use client';

import { use } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ChevronRight,
  GraduationCap,
  Info,
  Layers,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';
import { CompareToggleButton } from '@/components/compare/compare-toggle-button';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';

interface NamedEntity {
  id?: string;
  name?: string;
  slug?: string;
}

function hasDuplicateAbbreviation(name: string, shortName: string): boolean {
  const normalizedName = name.toLowerCase();
  const normalizedShort = shortName.toLowerCase();
  return (
    normalizedName === normalizedShort ||
    normalizedName.includes(`(${normalizedShort})`) ||
    normalizedName.includes(normalizedShort)
  );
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
        <Skeleton className="h-64 w-full rounded-2xl" />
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
  const code = prog.code ? String(prog.code).trim() : null;
  const shortName = prog.shortName ? String(prog.shortName).trim() : null;
  const description = prog.description ? String(prog.description).trim() : null;
  const educationLevel = prog.educationLevel as NamedEntity | null;
  const qualification = prog.qualification as NamedEntity | null;
  const stream = prog.stream as NamedEntity | null;
  const discipline = prog.discipline as NamedEntity | null;

  const showShortName = Boolean(
    shortName && !hasDuplicateAbbreviation(name, shortName),
  );

  const programmeInfoItems = [
    code ? { label: 'Programme Code', value: code } : null,
    qualification?.name
      ? { label: 'Qualification', value: qualification.name }
      : null,
    educationLevel?.name
      ? { label: 'Education Level', value: educationLevel.name }
      : null,
    stream?.name ? { label: 'Stream', value: stream.name } : null,
    discipline?.name
      ? { label: 'Discipline / Specialisation Domain', value: discipline.name }
      : null,
  ].filter((item): item is { label: string; value: string } => item !== null);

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
              {(educationLevel?.name || qualification?.name) && (
                <div className="flex flex-wrap items-center gap-2">
                  {educationLevel?.name && (
                    <Badge variant="info">{educationLevel.name}</Badge>
                  )}
                  {qualification?.name && (
                    <Badge variant="success">{qualification.name}</Badge>
                  )}
                </div>
              )}

              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {name}
                {showShortName && (
                  <span className="ml-2 text-lg font-medium text-slate-500">
                    ({shortName})
                  </span>
                )}
              </h1>

              {(stream?.name || discipline?.name) && (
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
              )}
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

      <div className="mx-auto mt-6 grid max-w-7xl grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
        {description && (
          <div className="lg:col-span-2">
            <section id="overview">
              <Card className="p-6">
                <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                  <Info className="h-5 w-5 text-indigo-600" />
                  Overview
                </h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {description}
                </p>
              </Card>
            </section>
          </div>
        )}

        {programmeInfoItems.length > 0 && (
          <aside className={description ? 'space-y-4' : 'lg:col-span-3'}>
            <Card className="space-y-3 p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Programme Information
              </h2>
              <dl className="space-y-2.5 text-sm">
                {programmeInfoItems.map((item, idx) => (
                  <div
                    key={item.label}
                    className={`flex justify-between gap-4 ${
                      idx < programmeInfoItems.length - 1
                        ? 'border-b border-slate-100 pb-2.5'
                        : ''
                    }`}
                  >
                    <dt className="text-slate-500">{item.label}</dt>
                    <dd className="text-right font-medium text-slate-900">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>
          </aside>
        )}
      </div>
    </div>
  );
}
