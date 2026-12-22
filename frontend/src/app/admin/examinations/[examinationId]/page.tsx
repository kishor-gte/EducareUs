'use client';

import { useState } from 'react';
import Link from 'next/link';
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
    mutationFn: (
      actionType: 'ENRICH' | 'VERIFY' | 'FETCH_UPDATES' | 'SYLLABUS',
    ) => adminService.runExaminationAiAction(examinationId, actionType),
    onSuccess: (data) => setAiResult(data),
  });

  const publishMutation = useMutation({
    mutationFn: (publish: boolean) =>
      publish
        ? adminService.publishExamination(examinationId)
        : adminService.unpublishExamination(examinationId),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: ['admin-examination-detail', examinationId],
      });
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
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push('/admin/examinations')}
        >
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
  const isVerified = exam.verificationStatus === 'VERIFIED';
  const isActive = Boolean(exam.isActive ?? true);

  const sessions = (exam.sessions as Array<Record<string, unknown>>) ?? [];
  const eligibilities =
    (exam.eligibilities as Array<Record<string, unknown>>) ?? [];
  const patterns = (exam.patterns as Array<Record<string, unknown>>) ?? [];
  const syllabi = (exam.syllabi as Array<Record<string, unknown>>) ?? [];
  const programmeMappings =
    (exam.programmeMappings as Array<Record<string, unknown>>) ?? [];
  const institutionMappings =
    (exam.institutionMappings as Array<Record<string, unknown>>) ?? [];

  const missingRequirements: string[] = [];
  if (!isActive) missingRequirements.push('Activate');
  if (!isVerified) missingRequirements.push('Verify');
  if (!isPublished) missingRequirements.push('Publish');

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
                isVerified
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {String(exam.verificationStatus ?? 'UNVERIFIED')}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full font-medium ${
                isPublished
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {String(exam.publicationStatus ?? 'DRAFT')}
            </span>
            <span className="text-[var(--color-text-secondary)] self-center">
              {missingRequirements.length === 0
                ? 'Visible publicly on Exams, Calendar & Updates'
                : `Hidden publicly — needs: ${missingRequirements.join(', ')}`}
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
              AI Action ({String(aiResult.actionType ?? '')}) —{' '}
              {String(aiResult.providerStatus ?? 'OK')}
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
              <p className="text-xs text-[var(--color-text-secondary)]">
                Short Name
              </p>
              <p className="font-medium">{String(exam.shortName ?? '—')}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Official Website
              </p>
              <p className="font-medium">{String(exam.officialUrl ?? '—')}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Purpose / Scope
              </p>
              <p className="font-medium">
                {String(exam.examPurpose ?? '—')} ·{' '}
                {String(exam.scopeLevel ?? '—')}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Category / Authority
              </p>
              <p className="font-medium">
                {String(
                  (exam.category as { name?: string } | null)?.name ?? '—',
                )}{' '}
                ·{' '}
                {String(
                  (exam.authority as { name?: string } | null)?.name ?? '—',
                )}
              </p>
            </div>
            <div className="md:col-span-2">
              <p className="text-xs text-[var(--color-text-secondary)]">
                Description
              </p>
              <p className="mt-1">
                {String(exam.description ?? 'No description provided.')}
              </p>
            </div>
          </div>
        )}

        {activeTab === 'sessions' && (
          <div className="space-y-3">
            <h3 className="font-semibold">
              Sessions &amp; Schedule Dates ({sessions.length})
            </h3>
            {sessions.length === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                No examination sessions or schedule dates recorded yet.
              </p>
            ) : (
              sessions.map((sess) => {
                const schedules = Array.isArray(sess.schedules)
                  ? (sess.schedules as Array<Record<string, unknown>>)
                  : [];
                return (
                  <div
                    key={String(sess.id)}
                    className="rounded-lg border border-[var(--color-border)] p-3 space-y-2"
                  >
                    <p className="text-xs font-semibold">
                      {String(sess.sessionLabel ?? 'Session')}
                    </p>
                    {schedules.length === 0 ? (
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        No dates recorded for this session.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {schedules.map((ev) => (
                          <div
                            key={String(ev.id)}
                            className="flex flex-wrap justify-between gap-2 text-xs pl-2 border-l-2 border-[var(--color-primary)]"
                          >
                            <div>
                              <span className="font-medium">
                                {String(ev.eventName ?? '')}
                              </span>{' '}
                              <span className="text-[var(--color-text-secondary)]">
                                ({String(ev.eventType ?? '')})
                              </span>
                              {ev.isTentative ? (
                                <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px]">
                                  Tentative
                                </span>
                              ) : null}
                              {ev.notes ? (
                                <p className="text-[var(--color-text-secondary)] mt-0.5">
                                  {String(ev.notes)}
                                </p>
                              ) : null}
                            </div>
                            <span className="text-[var(--color-text-secondary)]">
                              {ev.startDate
                                ? new Date(
                                    String(ev.startDate),
                                  ).toLocaleDateString()
                                : 'TBD'}
                              {ev.endDate
                                ? ` – ${new Date(String(ev.endDate)).toLocaleDateString()}`
                                : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'eligibility' && (
          <div className="space-y-3">
            <h3 className="font-semibold">
              Eligibility Criteria ({eligibilities.length})
            </h3>
            {eligibilities.length === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                No eligibility criteria recorded yet.
              </p>
            ) : (
              eligibilities.map((el) => (
                <div
                  key={String(el.id)}
                  className="rounded-lg border border-[var(--color-border)] p-3 text-xs space-y-1"
                >
                  {el.description ? <p>{String(el.description)}</p> : null}
                  {el.minPercentage ? (
                    <p>Min Percentage: {String(el.minPercentage)}%</p>
                  ) : null}
                  {el.notes ? (
                    <p className="text-[var(--color-text-secondary)]">
                      {String(el.notes)}
                    </p>
                  ) : null}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'pattern' && (
          <div className="space-y-3">
            <h3 className="font-semibold">Exam Pattern ({patterns.length})</h3>
            {patterns.length === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                No exam pattern recorded yet.
              </p>
            ) : (
              patterns.map((p) => (
                <div
                  key={String(p.id)}
                  className="rounded-lg border border-[var(--color-border)] p-3 text-xs space-y-1"
                >
                  <p className="font-medium">
                    {String(p.mode ?? p.examMode ?? 'Exam Pattern')}
                  </p>
                  {p.durationMinutes ? (
                    <p>Duration: {String(p.durationMinutes)} minutes</p>
                  ) : null}
                  {p.totalMarks ? <p>Total Marks: {String(p.totalMarks)}</p> : null}
                  {p.notes ? (
                    <p className="text-[var(--color-text-secondary)]">
                      {String(p.notes)}
                    </p>
                  ) : null}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'syllabus' && (
          <div className="space-y-3">
            <h3 className="font-semibold">Syllabus ({syllabi.length})</h3>
            {syllabi.length === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                No syllabus entries recorded yet.
              </p>
            ) : (
              syllabi.map((s) => (
                <div
                  key={String(s.id)}
                  className="rounded-lg border border-[var(--color-border)] p-3 text-xs space-y-1"
                >
                  <p className="font-medium">
                    {String(s.title ?? s.subjectName ?? 'Syllabus Section')}
                  </p>
                  {s.topics || s.description ? (
                    <p className="text-[var(--color-text-secondary)]">
                      {String(s.topics ?? s.description)}
                    </p>
                  ) : null}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'programmes' && (
          <div className="space-y-3">
            <h3 className="font-semibold">
              Accepted Programmes ({programmeMappings.length})
            </h3>
            {programmeMappings.length === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                No programmes mapped to this examination yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {programmeMappings.map((pm) => {
                  const prog = pm.programme as {
                    id?: string;
                    name?: string;
                    code?: string;
                  } | null;
                  return (
                    <Link
                      key={String(pm.id)}
                      href={
                        prog?.id
                          ? `/admin/academics/programmes/${prog.id}`
                          : '/admin/academics'
                      }
                      className="rounded-lg border border-[var(--color-border)] p-3 text-xs hover:border-[var(--color-primary)] block"
                    >
                      <p className="font-semibold text-[var(--color-primary)]">
                        {prog?.name ?? 'Programme'}
                      </p>
                      <p className="text-[var(--color-text-secondary)]">
                        {pm.isMandatory ? 'Mandatory' : 'Accepted / Alternative'}
                      </p>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'institutions' && (
          <div className="space-y-3">
            <h3 className="font-semibold">
              Participating Institutions ({institutionMappings.length})
            </h3>
            {institutionMappings.length === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                No institutions mapped to this examination yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {institutionMappings.map((im) => {
                  const inst = im.institution as {
                    id?: string;
                    canonicalName?: string;
                  } | null;
                  return (
                    <Link
                      key={String(im.id)}
                      href={
                        inst?.id
                          ? `/admin/institutions/${inst.id}`
                          : '/admin/institutions'
                      }
                      className="rounded-lg border border-[var(--color-border)] p-3 text-xs hover:border-[var(--color-primary)] block"
                    >
                      <p className="font-semibold text-[var(--color-primary)]">
                        {inst?.canonicalName ?? 'Institution'}
                      </p>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
