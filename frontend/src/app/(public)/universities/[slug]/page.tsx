'use client';

import { use } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Landmark,
  MapPin,
} from 'lucide-react';
import { CompareToggleButton } from '@/components/compare/compare-toggle-button';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';

export default function UniversityDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);

  const detailQuery = useQuery({
    queryKey: ['public-university-detail', slug],
    queryFn: () => discoveryService.getUniversityBySlug(slug),
  });

  if (detailQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <Link
          href="/universities"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Universities
        </Link>
        <ErrorState
          title="University not found or unavailable"
          message="This university may not be published yet or could not be loaded."
          onRetry={() => void detailQuery.refetch()}
        />
      </div>
    );
  }

  const uni = detailQuery.data;
  const locationStr = [uni.district?.name, uni.state?.name]
    .filter(Boolean)
    .join(', ');
  const owned = uni.ownedInstitutions ?? [];
  const affiliated = (uni.affiliations ?? []).map((a) => ({
    ...a.institution,
    affiliationType: a.affiliationType,
  }));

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
            <Link href="/universities" className="hover:text-indigo-600">
              Universities
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-slate-800">
              {uni.shortName || uni.name}
            </span>
          </nav>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Verified &amp; Published
                </Badge>
                {uni.universityCategory && (
                  <Badge variant="info">
                    {uni.universityCategory
                      .replace(/_/g, ' ')
                      .toLowerCase()
                      .replace(/\b\w/g, (ch) => ch.toUpperCase())}
                  </Badge>
                )}
                {uni.establishedYear && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    Est. {uni.establishedYear}
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {uni.name}
                {uni.shortName && uni.shortName !== uni.name && (
                  <span className="ml-2 text-lg font-medium text-slate-500">
                    ({uni.shortName})
                  </span>
                )}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {locationStr || 'India'}
                </span>
                {uni.aisheCode && (
                  <span className="text-xs font-medium text-slate-500">
                    AISHE: {uni.aisheCode}
                  </span>
                )}
                {uni.ugcId && (
                  <span className="text-xs font-medium text-slate-500">
                    UGC: {uni.ugcId}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SaveBookmarkButton
                entityType="UNIVERSITY"
                entityId={uni.id}
                label={uni.shortName || uni.name}
                variant="button"
                stopPropagation={false}
              />
              <CompareToggleButton
                mode="UNIVERSITY"
                item={{
                  id: uni.id,
                  label: uni.shortName || uni.name,
                  sublabel: null,
                }}
                variant="button"
                stopPropagation={false}
              />
              {uni.websiteUrl && (
                <a
                  href={uni.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button size="sm" className="gap-1.5">
                    Official Website
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </a>
              )}
              <Link href="/universities">
                <Button variant="outline" size="sm" className="gap-1.5">
                  <ArrowLeft className="h-4 w-4" />
                  All Universities
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-6 max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        <Card className="p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Landmark className="h-5 w-5 text-indigo-600" />
            Constituent &amp; Parent-Owned Institutions ({owned.length})
          </h2>
          {owned.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">
              No published constituent institutions linked yet.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {owned.map((inst) => (
                <Link
                  key={inst.id}
                  href={`/colleges/${inst.slug}`}
                  className="rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-indigo-200 hover:bg-indigo-50/30"
                >
                  <p className="text-sm font-semibold text-slate-900">
                    {inst.canonicalName}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {[
                      inst.institutionType?.name,
                      inst.district?.name,
                      inst.state?.name,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'India'}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Building2 className="h-5 w-5 text-indigo-600" />
            Affiliated Institutions ({affiliated.length})
          </h2>
          {affiliated.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">
              No published affiliated institutions recorded yet.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {affiliated.map((inst) => (
                <Link
                  key={inst.id}
                  href={`/colleges/${inst.slug}`}
                  className="rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-indigo-200 hover:bg-indigo-50/30"
                >
                  <p className="text-sm font-semibold text-slate-900">
                    {inst.canonicalName}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {[
                      inst.affiliationType,
                      inst.institutionType?.name,
                      inst.state?.name,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
