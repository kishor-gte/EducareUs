'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  BookOpen,
  Layers,
  GraduationCap,
  FileCheck2,
  Building2,
  GitBranch,
  Link2,
  History,
  Loader2,
} from 'lucide-react';
import { adminService } from '@/services/admin.service';
import { Button } from '@/components/ui/button';

type TabKey =
  | 'overview'
  | 'structure'
  | 'specializations'
  | 'eligibility'
  | 'examinations'
  | 'institutions'
  | 'pathways'
  | 'related'
  | 'sources'
  | 'history';

const TABS: Array<{ key: TabKey; label: string; icon: typeof BookOpen }> = [
  { key: 'overview', label: 'Overview', icon: BookOpen },
  { key: 'structure', label: 'Academic Structure', icon: Layers },
  { key: 'specializations', label: 'Specializations', icon: Sparkles },
  { key: 'eligibility', label: 'Eligibility', icon: FileCheck2 },
  { key: 'examinations', label: 'Entrance Examinations', icon: GraduationCap },
  { key: 'institutions', label: 'Institutions Offering', icon: Building2 },
  { key: 'pathways', label: 'Academic Pathways', icon: GitBranch },
  { key: 'related', label: 'Related Programmes', icon: Link2 },
  { key: 'sources', label: 'Official Sources', icon: ShieldCheck },
  { key: 'history', label: 'Verification History', icon: History },
];

export default function AdminProgrammeDetailsPage() {
  const params = useParams<{ programmeId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const programmeId = params.programmeId;
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [aiResult, setAiResult] = useState<Record<string, unknown> | null>(null);

  const detailsQuery = useQuery({
    queryKey: ['admin-programme-details', programmeId],
    queryFn: () => adminService.getProgrammeAiDetails(programmeId),
    enabled: Boolean(programmeId),
  });

  const eligibilitiesQuery = useQuery({
    queryKey: ['admin-programme-eligibilities', programmeId],
    queryFn: () => adminService.listProgrammeEligibilities(programmeId),
    enabled: Boolean(programmeId) && activeTab === 'eligibility',
  });

  const examsQuery = useQuery({
    queryKey: ['admin-programme-exams', programmeId],
    queryFn: () => adminService.listProgrammeExams(programmeId),
    enabled: Boolean(programmeId) && activeTab === 'examinations',
  });

  const pathwaysQuery = useQuery({
    queryKey: ['admin-programme-pathways', programmeId],
    queryFn: () => adminService.listProgrammePathways(programmeId),
    enabled: Boolean(programmeId) && activeTab === 'pathways',
  });

  const aiActionMutation = useMutation({
    mutationFn: (
      actionType:
        | 'ENRICH'
        | 'VERIFY'
        | 'ELIGIBILITY'
        | 'SPECIALIZATIONS'
        | 'PATHWAYS'
        | 'EXAMINATIONS',
    ) => adminService.runProgrammeAiAction(programmeId, actionType),
    onSuccess: (data) => {
      setAiResult(data);
    },
  });

  const publishMutation = useMutation({
    mutationFn: (publish: boolean) =>
      publish
        ? adminService.publishProgramme(programmeId)
        : adminService.unpublishProgramme(programmeId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['admin-programme-details', programmeId],
      });
    },
  });

  const programme = detailsQuery.data as Record<string, unknown> | undefined;

  if (detailsQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-[var(--color-text-secondary)]">
        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
        Loading programme workspace...
      </div>
    );
  }

  if (!programme) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={() => router.push('/admin/academics')}>
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Back to Academics
        </Button>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-sm text-[var(--color-text-secondary)]">
          Programme not found.
        </div>
      </div>
    );
  }

  const isPublished = programme.publicationStatus === 'PUBLISHED';

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <button
            onClick={() => router.push('/admin/academics')}
            className="inline-flex items-center text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            Back to Academic Taxonomy
          </button>
          <h1 className="text-2xl font-bold text-[var(--color-text)]">
            {String(programme.name ?? 'Programme')}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-secondary)]">
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
              {String(programme.code ?? '')}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full font-medium ${
                isPublished
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {String(programme.publicationStatus ?? 'DRAFT')}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium">
              {String(programme.verificationStatus ?? 'UNVERIFIED')}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={aiActionMutation.isPending}
            onClick={() => aiActionMutation.mutate('ENRICH')}
          >
            <Sparkles className="w-3.5 h-3.5 mr-1.5" />
            Complete with AI
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={aiActionMutation.isPending}
            onClick={() => aiActionMutation.mutate('VERIFY')}
          >
            <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />
            Verify Official Info
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={aiActionMutation.isPending}
            onClick={() => aiActionMutation.mutate('ELIGIBILITY')}
          >
            Discover Eligibility
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={aiActionMutation.isPending}
            onClick={() => aiActionMutation.mutate('SPECIALIZATIONS')}
          >
            Discover Specializations
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={aiActionMutation.isPending}
            onClick={() => aiActionMutation.mutate('PATHWAYS')}
          >
            Discover Pathways
          </Button>
          <Button
            size="sm"
            variant={isPublished ? 'outline' : 'primary'}
            disabled={publishMutation.isPending}
            onClick={() => publishMutation.mutate(!isPublished)}
          >
            <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
            {isPublished ? 'Unpublish' : 'Publish'}
          </Button>
        </div>
      </div>

      {aiResult && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-indigo-900">
              AI Action Result ({String(aiResult.actionType ?? '')}) — {String(aiResult.providerStatus ?? 'OK')}
            </span>
            <button
              onClick={() => setAiResult(null)}
              className="text-indigo-700 hover:underline"
            >
              Dismiss
            </button>
          </div>
          {aiResult.providerMessage ? (
            <p className="text-amber-700">{String(aiResult.providerMessage)}</p>
          ) : null}
          {aiResult.result ? (
            <pre className="overflow-x-auto text-[11px] text-slate-700">
              {JSON.stringify(aiResult.result, null, 2)}
            </pre>
          ) : null}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 border-b border-[var(--color-border)] pb-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                active
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 text-sm">
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-[var(--color-text-secondary)]">Short Name</p>
              <p className="font-medium">{String(programme.shortName ?? '—')}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-secondary)]">Slug</p>
              <p className="font-medium">{String(programme.slug ?? '—')}</p>
            </div>
            <div className="md:col-span-2">
              <p className="text-xs text-[var(--color-text-secondary)]">Description</p>
              <p className="mt-1 text-[var(--color-text)]">
                {String(programme.description ?? 'No description provided yet.')}
              </p>
            </div>
          </div>
        )}

        {activeTab === 'eligibility' && (
          <div className="space-y-3">
            <h3 className="font-semibold">Structured Eligibility Criteria</h3>
            {eligibilitiesQuery.isLoading ? (
              <p className="text-xs text-[var(--color-text-secondary)]">Loading eligibility...</p>
            ) : (eligibilitiesQuery.data?.length ?? 0) === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                No structured eligibility rules recorded yet.
              </p>
            ) : (
              <div className="space-y-2">
                {eligibilitiesQuery.data?.map((e) => (
                  <div key={String(e.id)} className="p-3 rounded-lg border border-[var(--color-border)] text-xs">
                    <p className="font-medium">Pathway: {String(e.pathwayType ?? 'STANDARD')}</p>
                    {e.minPercentage ? <p>Min Percentage: {String(e.minPercentage)}%</p> : null}
                    {e.notes ? <p className="text-[var(--color-text-secondary)]">{String(e.notes)}</p> : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'examinations' && (
          <div className="space-y-3">
            <h3 className="font-semibold">Mapped Entrance Examinations</h3>
            {examsQuery.isLoading ? (
              <p className="text-xs text-[var(--color-text-secondary)]">Loading examinations...</p>
            ) : (examsQuery.data?.length ?? 0) === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                No entrance examinations mapped yet.
              </p>
            ) : (
              <div className="space-y-2">
                {examsQuery.data?.map((m) => (
                  <div key={String(m.id)} className="p-3 rounded-lg border border-[var(--color-border)] text-xs">
                    <p className="font-medium">
                      {String((m.examination as Record<string, unknown> | undefined)?.name ?? m.examinationId)}
                    </p>
                    <p className="text-[var(--color-text-secondary)]">
                      {m.isMandatory ? 'Mandatory' : 'Accepted / Alternative'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'pathways' && (
          <div className="space-y-3">
            <h3 className="font-semibold">Academic Progression Pathways</h3>
            {pathwaysQuery.isLoading ? (
              <p className="text-xs text-[var(--color-text-secondary)]">Loading pathways...</p>
            ) : (pathwaysQuery.data?.length ?? 0) === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                No academic progression pathways configured yet.
              </p>
            ) : (
              <div className="space-y-2">
                {pathwaysQuery.data?.map((p) => (
                  <div key={String(p.id)} className="p-3 rounded-lg border border-[var(--color-border)] text-xs">
                    <p className="font-medium">{String(p.pathwayName ?? '')}</p>
                    {p.description ? <p className="text-[var(--color-text-secondary)]">{String(p.description)}</p> : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {['structure', 'specializations', 'institutions', 'related', 'sources', 'history'].includes(activeTab) && (
          <div className="text-xs text-[var(--color-text-secondary)]">
            Viewing <strong>{TABS.find((t) => t.key === activeTab)?.label}</strong> for{' '}
            <strong>{String(programme.name ?? '')}</strong>. Record version: {String(programme.recordVersion ?? 1)}.
          </div>
        )}
      </div>
    </div>
  );
}
