'use client';

import { use } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  MapPin,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';

export default function InstitutionDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);

  const detailQuery = useQuery({
    queryKey: ['public-institution-detail', slug],
    queryFn: () => discoveryService.getInstitutionBySlug(slug),
  });

  if (detailQuery.isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <ErrorState
          message="Unable to load institution details."
          onRetry={() => void detailQuery.refetch()}
        />
      </div>
    );
  }

  const inst = detailQuery.data as Record<string, unknown>;
  const state = inst.state as { name?: string } | null;
  const district = inst.district as { name?: string } | null;
  const instType = inst.institutionType as { name?: string } | null;
  const ownership = inst.ownership as { name?: string } | null;
  const websites = (inst.websites as Array<{ url: string }>) ?? [];
  const offerings =
    (inst.programmeOfferings as Array<{
      id: string;
      programme?: { name: string } | null;
      studyMode?: { name: string } | null;
    }>) ?? [];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        href="/colleges"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--color-primary)] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Colleges &amp; Institutions
      </Link>

      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-[var(--color-text)]">
                {String(inst.canonicalName ?? 'Institution')}
              </h1>
              <Badge variant="success">
                <CheckCircle2 className="h-3 w-3 mr-1 inline" />
                Verified &amp; Published
              </Badge>
            </div>
            <p className="mt-2 text-sm text-[var(--color-text-secondary)] flex items-center gap-1.5">
              <MapPin className="h-4 w-4" />
              {[district?.name, state?.name].filter(Boolean).join(', ') ||
                'Information not available'}
              {instType?.name ? ` • ${instType.name}` : ''}
              {ownership?.name ? ` • ${ownership.name}` : ''}
            </p>
          </div>
          {websites[0]?.url && (
            <a
              href={websites[0].url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 h-9 px-4 text-sm font-medium rounded-md bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] shrink-0"
            >
              Visit Official Admission Portal
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>

        {Boolean(inst.description) && (
          <p className="text-sm text-[var(--color-text)] leading-relaxed">
            {String(inst.description)}
          </p>
        )}
      </Card>

      <Card className="p-6 space-y-3">
        <h2 className="text-base font-semibold text-[var(--color-text)] flex items-center gap-2">
          <GraduationCap className="h-4 w-4 text-[var(--color-primary)]" />
          Courses &amp; Programmes Offered
        </h2>
        {offerings.length === 0 ? (
          <p className="text-sm text-[var(--color-text-secondary)]">
            Information not available.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {offerings.map((off) => (
              <div
                key={off.id}
                className="p-3 rounded-md border border-[var(--color-border)] text-sm"
              >
                <p className="font-medium text-[var(--color-text)]">
                  {off.programme?.name ?? 'Programme'}
                </p>
                {off.studyMode?.name && (
                  <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                    Study Mode: {off.studyMode.name}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
