'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  Calendar,
  BookOpen,
  FileCheck2,
  GraduationCap,
} from 'lucide-react';
import { adminService } from '@/services/admin.service';
import { Button } from '@/components/ui/button';

type TabKey =
  | 'overview'
  | 'sessions'
  | 'eligibility'
  | 'pattern'
  | 'syllabus'
  | 'programmes'
  | 'institutions';

const TABS: Array<{ key: TabKey; label: string; icon: typeof BookOpen }> = [
  { key: 'overview', label: 'Overview', icon: BookOpen },
  { key: 'sessions', label: 'Sessions & Dates', icon: Calendar },
  { key: 'eligibility', label: 'Eligibility', icon: FileCheck2 },
  { key: 'pattern', label: 'Exam Pattern', icon: Sparkles },
  { key: 'syllabus', label: 'Syllabus', icon: GraduationCap },
  { key: 'programmes', label: 'Accepted Programmes', icon: CheckCircle2 },
  { key: 'institutions', label: 'Participating Institutions', icon: ShieldCheck },
];

export default function AdminExaminationDetailPage() {
  const params = useParams<{ examinationId: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const examinationId = params.examinationId;
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [aiResult, setAiResult] = useState<Record<string, unknown> | null>(null);

  const detailQuery = useQuery({
    queryKey: ['admin-examination-detail', examinationId],
    queryFn: () => adminService.getExaminationDetail(examinationId),
    enabled: Boolean(examinationId),
  });

  const aiActionMutation = useMutation({
    mutationFn: (actionType: 'ENRICH' | 'VERIFY' | 'FETCH_UPDATES' | 'SYLLABUS') =>
      adminService.runExaminationAiAction(examinationId, actionType),
    onSuccess: (data) => setAiResult(data),
  });

  const publishMutation = useMutation({
    mutationFn: (publish: boolean) =>
      publish
        ? adminService.publishExamination(examinationId)
        : adminService.unpublishExamination(examinationId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-examination-detail', examinationId] });
    },
  });

  const exam = detailQuery.data as Record<string, unknown> | undefined;

  if (detailQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-[var(--color-text-secondary)]">
        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
        Loading examination workspace...
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={() => router.push('/admin/examinations')}>
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Back to Examinations
        </Button>
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-sm">
          Examination not found.
        </div>
      </div>
    );
  }

  const isPublished = exam.publicationStatus === 'PUBLISHED';

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <button
            onClick={() => router.push('/admin/examinations')}
            className="inline-flex items-center text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            Back to Examinations
          </button>
          <h1 className="text-2xl font-bold text-[var(--color-text)]">
            {String(exam.name ?? 'Examination')}
          </h1>
          <div className="flex flex-wrap gap-2 mt-1 text-xs">
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
              {String(exam.code ?? '')}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full font-medium ${
                isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
              }`}
            >
              {String(exam.publicationStatus ?? 'DRAFT')}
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
            Fetch Details with AI
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={aiActionMutation.isPending}
            onClick={() => aiActionMutation.mutate('FETCH_UPDATES')}
          >
            Fetch Latest Updates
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
              AI Action ({String(aiResult.actionType ?? '')}) — {String(aiResult.providerStatus ?? 'OK')}
            </span>
            <button onClick={() => setAiResult(null)} className="text-indigo-700 hover:underline">
              Dismiss
            </button>
          </div>
          {aiResult.providerMessage ? (
            <p className="text-amber-700">{String(aiResult.providerMessage)}</p>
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
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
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
              <p className="font-medium">{String(exam.shortName ?? '—')}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-secondary)]">Official Website</p>
              <p className="font-medium">{String(exam.officialUrl ?? '—')}</p>
            </div>
            <div className="md:col-span-2">
              <p className="text-xs text-[var(--color-text-secondary)]">Description</p>
              <p className="mt-1">{String(exam.description ?? 'No description provided.')}</p>
            </div>
          </div>
        )}
        {activeTab !== 'overview' && (
          <p className="text-xs text-[var(--color-text-secondary)]">
            Viewing <strong>{TABS.find((t) => t.key === activeTab)?.label}</strong> for{' '}
            <strong>{String(exam.name ?? '')}</strong>.
          </p>
        )}
      </div>
    </div>
  );
}
