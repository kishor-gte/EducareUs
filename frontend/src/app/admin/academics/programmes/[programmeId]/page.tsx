'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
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
  Plus,
  Save,
} from 'lucide-react';
import { toast } from 'sonner';
import { adminService } from '@/services/admin.service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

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

  // Overview edit state
  const [overviewForm, setOverviewForm] = useState({
    name: '',
    shortName: '',
    description: '',
    educationLevelId: '',
    qualificationId: '',
    streamId: '',
    disciplineId: '',
  });

  // Manual Eligibility form
  const [eligForm, setEligForm] = useState({
    entryQualificationLevelId: '',
    pathwayType: 'STANDARD',
    requiredStreamId: '',
    minPercentage: '',
    isLateralEntry: false,
    notes: '',
  });

  // Manual Exam mapping form
  const [examForm, setExamForm] = useState({
    examinationId: '',
    isMandatory: false,
  });

  // Manual Pathway form
  const [pathwayForm, setPathwayForm] = useState({
    pathwayName: '',
    targetProgrammeId: '',
    targetEducationLevelId: '',
    isLateralEntry: false,
    description: '',
  });

  const detailsQuery = useQuery({
    queryKey: ['admin-programme-details', programmeId],
    queryFn: () => adminService.getProgrammeAiDetails(programmeId),
    enabled: Boolean(programmeId),
  });

  const lookupsQuery = useQuery({
    queryKey: ['admin-academic-lookups'],
    queryFn: () => adminService.getAcademicLookups(),
  });

  const examsListQuery = useQuery({
    queryKey: ['admin-exams-lookup-for-programme'],
    queryFn: () => adminService.listExaminations({ page: 1, limit: 100 }),
    enabled: activeTab === 'examinations',
  });

  const programmesLookupQuery = useQuery({
    queryKey: ['admin-programmes-lookup-for-pathway'],
    queryFn: () =>
      adminService.listAcademicItems('programmes', { page: 1, limit: 100 }),
    enabled: activeTab === 'pathways',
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

  const rawDetails = detailsQuery.data as
    | {
        programme?: Record<string, unknown>;
        offerings?: Array<Record<string, unknown>>;
        subjects?: Array<Record<string, unknown>>;
        relatedProgrammes?: Array<Record<string, unknown>>;
        specialisations?: Array<Record<string, unknown>>;
        history?: Array<Record<string, unknown>>;
      }
    | undefined;

  // Support both wrapped { programme, offerings, ... } and flat object responses
  const programme = (rawDetails?.programme ?? rawDetails) as
    | Record<string, unknown>
    | undefined;
  const offerings = rawDetails?.offerings ?? [];
  const subjects = rawDetails?.subjects ?? [];
  const relatedProgrammes = rawDetails?.relatedProgrammes ?? [];
  const specialisations = rawDetails?.specialisations ?? [];
  const history = rawDetails?.history ?? [];

  useEffect(() => {
    if (!programme) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOverviewForm({
      name: String(programme.name ?? ''),
      shortName: String(programme.shortName ?? ''),
      description: String(programme.description ?? ''),
      educationLevelId: String(
        programme.educationLevelId ??
          (programme.educationLevel as { id?: string } | undefined)?.id ??
          '',
      ),
      qualificationId: String(
        programme.qualificationId ??
          (programme.qualification as { id?: string } | undefined)?.id ??
          '',
      ),
      streamId: String(
        programme.streamId ??
          (programme.stream as { id?: string } | undefined)?.id ??
          '',
      ),
      disciplineId: String(
        programme.disciplineId ??
          (programme.discipline as { id?: string } | undefined)?.id ??
          '',
      ),
    });
  }, [programme]);

  const updateOverviewMutation = useMutation({
    mutationFn: () =>
      adminService.updateAcademicItem('programmes', programmeId, {
        name: overviewForm.name.trim(),
        shortName: overviewForm.shortName.trim() || null,
        description: overviewForm.description.trim() || null,
        educationLevelId: overviewForm.educationLevelId || undefined,
        qualificationId: overviewForm.qualificationId || undefined,
        streamId: overviewForm.streamId || null,
        disciplineId: overviewForm.disciplineId || null,
      }),
    onSuccess: () => {
      toast.success('Programme details updated.');
      void queryClient.invalidateQueries({
        queryKey: ['admin-programme-details', programmeId],
      });
      void queryClient.invalidateQueries({ queryKey: ['admin-academics'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Update failed'),
  });

  const addEligibilityMutation = useMutation({
    mutationFn: () =>
      adminService.createProgrammeEligibility(programmeId, {
        entryQualificationLevelId: eligForm.entryQualificationLevelId,
        pathwayType: eligForm.pathwayType.trim() || 'STANDARD',
        requiredStreamId: eligForm.requiredStreamId || undefined,
        minPercentage: eligForm.minPercentage
          ? Number(eligForm.minPercentage)
          : undefined,
        isLateralEntry: eligForm.isLateralEntry,
        notes: eligForm.notes.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success('Eligibility rule added.');
      setEligForm({
        entryQualificationLevelId: '',
        pathwayType: 'STANDARD',
        requiredStreamId: '',
        minPercentage: '',
        isLateralEntry: false,
        notes: '',
      });
      void queryClient.invalidateQueries({
        queryKey: ['admin-programme-eligibilities', programmeId],
      });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to add eligibility'),
  });

  const mapExamMutation = useMutation({
    mutationFn: () =>
      adminService.mapProgrammeExam(programmeId, {
        examinationId: examForm.examinationId,
        isMandatory: examForm.isMandatory,
      }),
    onSuccess: () => {
      toast.success('Entrance examination mapped.');
      setExamForm({ examinationId: '', isMandatory: false });
      void queryClient.invalidateQueries({
        queryKey: ['admin-programme-exams', programmeId],
      });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to map examination'),
  });

  const addPathwayMutation = useMutation({
    mutationFn: () =>
      adminService.createProgrammePathway(programmeId, {
        pathwayName: pathwayForm.pathwayName.trim(),
        targetProgrammeId: pathwayForm.targetProgrammeId || undefined,
        targetEducationLevelId:
          pathwayForm.targetEducationLevelId || undefined,
        isLateralEntry: pathwayForm.isLateralEntry,
        description: pathwayForm.description.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success('Academic pathway added.');
      setPathwayForm({
        pathwayName: '',
        targetProgrammeId: '',
        targetEducationLevelId: '',
        isLateralEntry: false,
        description: '',
      });
      void queryClient.invalidateQueries({
        queryKey: ['admin-programme-pathways', programmeId],
      });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to add pathway'),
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
      void queryClient.invalidateQueries({
        queryKey: ['admin-programme-details', programmeId],
      });
    },
  });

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
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push('/admin/academics')}
        >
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
  const lookups = lookupsQuery.data;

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
              AI Action Result ({String(aiResult.actionType ?? '')}) â€”{' '}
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
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Programme Name *"
                value={overviewForm.name}
                onChange={(e) =>
                  setOverviewForm({ ...overviewForm, name: e.target.value })
                }
              />
              <Input
                label="Short Name"
                value={overviewForm.shortName}
                onChange={(e) =>
                  setOverviewForm({
                    ...overviewForm,
                    shortName: e.target.value,
                  })
                }
              />
              <Select
                label="Education Level *"
                value={overviewForm.educationLevelId}
                onChange={(e) =>
                  setOverviewForm({
                    ...overviewForm,
                    educationLevelId: e.target.value,
                  })
                }
              >
                <option value="">Select Level</option>
                {lookups?.educationLevels?.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </Select>
              <Select
                label="Qualification *"
                value={overviewForm.qualificationId}
                onChange={(e) =>
                  setOverviewForm({
                    ...overviewForm,
                    qualificationId: e.target.value,
                  })
                }
              >
                <option value="">Select Qualification</option>
                {lookups?.qualifications?.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.name}
                  </option>
                ))}
              </Select>
              <Select
                label="Stream"
                value={overviewForm.streamId}
                onChange={(e) =>
                  setOverviewForm({ ...overviewForm, streamId: e.target.value })
                }
              >
                <option value="">None</option>
                {lookups?.streams?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
              <Select
                label="Discipline"
                value={overviewForm.disciplineId}
                onChange={(e) =>
                  setOverviewForm({
                    ...overviewForm,
                    disciplineId: e.target.value,
                  })
                }
              >
                <option value="">None</option>
                {lookups?.disciplines?.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
              <div className="md:col-span-2">
                <label className="block text-[13px] font-medium text-[var(--color-text)] mb-1">
                  Description
                </label>
                <textarea
                  rows={4}
                  value={overviewForm.description}
                  onChange={(e) =>
                    setOverviewForm({
                      ...overviewForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="Enter programme overview description..."
                  className="w-full rounded-md border border-[var(--color-border-strong)] bg-white px-3 py-2 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                disabled={
                  !overviewForm.name.trim() || updateOverviewMutation.isPending
                }
                onClick={() => updateOverviewMutation.mutate()}
              >
                <Save className="w-4 h-4 mr-1.5" />
                Save Changes
              </Button>
            </div>
          </div>
        )}

        {activeTab === 'structure' && (
          <div className="space-y-4">
            <h3 className="font-semibold">Academic Structure</h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {[
                [
                  'Education Level',
                  (programme.educationLevel as { name?: string } | null)?.name,
                ],
                [
                  'Qualification',
                  (programme.qualification as { name?: string } | null)?.name,
                ],
                [
                  'Stream',
                  (programme.stream as { name?: string } | null)?.name,
                ],
                [
                  'Discipline',
                  (programme.discipline as { name?: string } | null)?.name,
                ],
                [
                  'Branch',
                  (programme.branch as { name?: string } | null)?.name,
                ],
                [
                  'Specialisation',
                  (programme.specialisation as { name?: string } | null)?.name,
                ],
                [
                  'Default Duration',
                  (
                    programme.defaultDuration as {
                      displayLabel?: string;
                    } | null
                  )?.displayLabel,
                ],
                [
                  'Study Mode',
                  (programme.defaultStudyMode as { name?: string } | null)
                    ?.name,
                ],
                [
                  'Learning Mode',
                  (programme.defaultLearningMode as { name?: string } | null)
                    ?.name,
                ],
                [
                  'Credit System',
                  (programme.creditSystem as { name?: string } | null)?.name,
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-lg border border-[var(--color-border)] p-3"
                >
                  <dt className="text-[var(--color-text-secondary)]">
                    {label}
                  </dt>
                  <dd className="font-medium text-[var(--color-text)] mt-0.5">
                    {value || 'â€”'}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="pt-2">
              <h4 className="font-semibold text-xs uppercase tracking-wider text-[var(--color-text-secondary)] mb-2">
                Linked Subjects ({subjects.length})
              </h4>
              {subjects.length === 0 ? (
                <p className="text-xs text-[var(--color-text-secondary)]">
                  No subjects mapped to this programme yet.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {subjects.map((s) => {
                    const subj = s.subject as { name?: string; code?: string };
                    return (
                      <span
                        key={String(s.id)}
                        className="px-2.5 py-1 rounded-full bg-slate-100 text-xs font-medium text-slate-800"
                      >
                        {subj?.name ?? subj?.code ?? 'Subject'}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'specializations' && (
          <div className="space-y-3">
            <h3 className="font-semibold">
              Specializations ({specialisations.length})
            </h3>
            {specialisations.length === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                No specializations linked to this programme branch yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {specialisations.map((sp) => (
                  <div
                    key={String(sp.id)}
                    className="p-3 rounded-lg border border-[var(--color-border)] text-xs"
                  >
                    <p className="font-semibold text-[var(--color-text)]">
                      {String(sp.name ?? '')}
                    </p>
                    <p className="text-[var(--color-text-muted)]">
                      {String(sp.code ?? '')}
                    </p>
                    {sp.description ? (
                      <p className="mt-1 text-[var(--color-text-secondary)]">
                        {String(sp.description)}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'eligibility' && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h3 className="font-semibold">Structured Eligibility Criteria</h3>
              {eligibilitiesQuery.isLoading ? (
                <p className="text-xs text-[var(--color-text-secondary)]">
                  Loading eligibility...
                </p>
              ) : (eligibilitiesQuery.data?.length ?? 0) === 0 ? (
                <p className="text-xs text-[var(--color-text-secondary)]">
                  No structured eligibility rules recorded yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {eligibilitiesQuery.data?.map((e) => (
                    <div
                      key={String(e.id)}
                      className="p-3 rounded-lg border border-[var(--color-border)] text-xs"
                    >
                      <p className="font-medium">
                        Pathway: {String(e.pathwayType ?? 'STANDARD')}
                      </p>
                      {e.minPercentage ? (
                        <p>Min Percentage: {String(e.minPercentage)}%</p>
                      ) : null}
                      {e.notes ? (
                        <p className="text-[var(--color-text-secondary)]">
                          {String(e.notes)}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-3">
              <h4 className="font-semibold text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Add Eligibility Rule
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Select
                  label="Entry Qualification Level *"
                  value={eligForm.entryQualificationLevelId}
                  onChange={(e) =>
                    setEligForm({
                      ...eligForm,
                      entryQualificationLevelId: e.target.value,
                    })
                  }
                >
                  <option value="">Select Level *</option>
                  {lookups?.educationLevels?.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Pathway Type"
                  value={eligForm.pathwayType}
                  onChange={(e) =>
                    setEligForm({ ...eligForm, pathwayType: e.target.value })
                  }
                />
                <Select
                  label="Required Stream (optional)"
                  value={eligForm.requiredStreamId}
                  onChange={(e) =>
                    setEligForm({
                      ...eligForm,
                      requiredStreamId: e.target.value,
                    })
                  }
                >
                  <option value="">Any Stream</option>
                  {lookups?.streams?.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Minimum Percentage"
                  type="number"
                  min={0}
                  max={100}
                  placeholder="e.g., 50"
                  value={eligForm.minPercentage}
                  onChange={(e) =>
                    setEligForm({ ...eligForm, minPercentage: e.target.value })
                  }
                />
                <Input
                  label="Notes"
                  placeholder="Additional criteria notes..."
                  value={eligForm.notes}
                  onChange={(e) =>
                    setEligForm({ ...eligForm, notes: e.target.value })
                  }
                />
                <label className="flex items-center gap-2 text-xs text-[var(--color-text)] self-end pb-2">
                  <input
                    type="checkbox"
                    checked={eligForm.isLateralEntry}
                    onChange={(e) =>
                      setEligForm({
                        ...eligForm,
                        isLateralEntry: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Lateral Entry
                </label>
              </div>
              <Button
                size="sm"
                disabled={
                  !eligForm.entryQualificationLevelId ||
                  addEligibilityMutation.isPending
                }
                onClick={() => addEligibilityMutation.mutate()}
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                Add Eligibility
              </Button>
            </div>
          </div>
        )}

        {activeTab === 'examinations' && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h3 className="font-semibold">Mapped Entrance Examinations</h3>
              {examsQuery.isLoading ? (
                <p className="text-xs text-[var(--color-text-secondary)]">
                  Loading examinations...
                </p>
              ) : (examsQuery.data?.length ?? 0) === 0 ? (
                <p className="text-xs text-[var(--color-text-secondary)]">
                  No entrance examinations mapped yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {examsQuery.data?.map((m) => (
                    <div
                      key={String(m.id)}
                      className="p-3 rounded-lg border border-[var(--color-border)] text-xs"
                    >
                      <p className="font-medium">
                        {String(
                          (m.examination as Record<string, unknown> | undefined)
                            ?.name ?? m.examinationId,
                        )}
                      </p>
                      <p className="text-[var(--color-text-secondary)]">
                        {m.isMandatory ? 'Mandatory' : 'Accepted / Alternative'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-3">
              <h4 className="font-semibold text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Map Entrance Examination
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
                <Select
                  label="Examination *"
                  value={examForm.examinationId}
                  onChange={(e) =>
                    setExamForm({ ...examForm, examinationId: e.target.value })
                  }
                >
                  <option value="">Select Examination *</option>
                  {(examsListQuery.data?.data ?? []).map((ex) => (
                    <option key={String(ex.id)} value={String(ex.id)}>
                      {String(ex.name ?? ex.code)}
                    </option>
                  ))}
                </Select>
                <label className="flex items-center gap-2 text-xs text-[var(--color-text)] pb-2">
                  <input
                    type="checkbox"
                    checked={examForm.isMandatory}
                    onChange={(e) =>
                      setExamForm({
                        ...examForm,
                        isMandatory: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Mandatory entrance exam
                </label>
              </div>
              <Button
                size="sm"
                disabled={!examForm.examinationId || mapExamMutation.isPending}
                onClick={() => mapExamMutation.mutate()}
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                Map Examination
              </Button>
            </div>
          </div>
        )}

        {activeTab === 'institutions' && (
          <div className="space-y-3">
            <h3 className="font-semibold">
              Institutions Offering ({offerings.length})
            </h3>
            {offerings.length === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                No active institution offerings recorded for this programme yet.
              </p>
            ) : (
              <div className="space-y-2">
                {offerings.map((off) => {
                  const inst = off.institution as {
                    id?: string;
                    canonicalName?: string;
                    slug?: string;
                  } | null;
                  const mode = off.studyMode as { name?: string } | null;
                  const dur = off.duration as { displayLabel?: string } | null;
                  return (
                    <div
                      key={String(off.id)}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border border-[var(--color-border)] text-xs"
                    >
                      <div>
                        {inst?.id ? (
                          <Link
                            href={`/admin/institutions/${inst.id}`}
                            className="font-semibold text-[var(--color-primary)] hover:underline"
                          >
                            {inst.canonicalName}
                          </Link>
                        ) : (
                          <span className="font-semibold">Institution</span>
                        )}
                        <div className="text-[var(--color-text-secondary)] mt-0.5 flex flex-wrap gap-2">
                          {mode?.name && <span>Mode: {mode.name}</span>}
                          {dur?.displayLabel && (
                            <span>Duration: {dur.displayLabel}</span>
                          )}
                          {off.totalIntake !== null &&
                            off.totalIntake !== undefined && (
                              <span>Intake: {String(off.totalIntake)} seats</span>
                            )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'pathways' && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h3 className="font-semibold">Academic Progression Pathways</h3>
              {pathwaysQuery.isLoading ? (
                <p className="text-xs text-[var(--color-text-secondary)]">
                  Loading pathways...
                </p>
              ) : (pathwaysQuery.data?.length ?? 0) === 0 ? (
                <p className="text-xs text-[var(--color-text-secondary)]">
                  No academic progression pathways configured yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {pathwaysQuery.data?.map((p) => (
                    <div
                      key={String(p.id)}
                      className="p-3 rounded-lg border border-[var(--color-border)] text-xs"
                    >
                      <p className="font-medium">
                        {String(p.pathwayName ?? '')}
                      </p>
                      {p.description ? (
                        <p className="text-[var(--color-text-secondary)]">
                          {String(p.description)}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-[var(--color-border)] pt-4 space-y-3">
              <h4 className="font-semibold text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
                Add Academic Pathway
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Input
                  label="Pathway Name *"
                  placeholder="e.g., B.Tech to M.Tech Progression"
                  value={pathwayForm.pathwayName}
                  onChange={(e) =>
                    setPathwayForm({
                      ...pathwayForm,
                      pathwayName: e.target.value,
                    })
                  }
                />
                <Select
                  label="Target Education Level (optional)"
                  value={pathwayForm.targetEducationLevelId}
                  onChange={(e) =>
                    setPathwayForm({
                      ...pathwayForm,
                      targetEducationLevelId: e.target.value,
                    })
                  }
                >
                  <option value="">Select Level</option>
                  {lookups?.educationLevels?.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </Select>
                <Select
                  label="Target Programme (optional)"
                  value={pathwayForm.targetProgrammeId}
                  onChange={(e) =>
                    setPathwayForm({
                      ...pathwayForm,
                      targetProgrammeId: e.target.value,
                    })
                  }
                >
                  <option value="">Select Target Programme</option>
                  {(programmesLookupQuery.data?.data ?? [])
                    .filter((p) => String(p.id) !== programmeId)
                    .map((p) => (
                      <option key={String(p.id)} value={String(p.id)}>
                        {String(p.name ?? p.code)}
                      </option>
                    ))}
                </Select>
                <label className="flex items-center gap-2 text-xs text-[var(--color-text)] self-end pb-2">
                  <input
                    type="checkbox"
                    checked={pathwayForm.isLateralEntry}
                    onChange={(e) =>
                      setPathwayForm({
                        ...pathwayForm,
                        isLateralEntry: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Lateral Entry Pathway
                </label>
                <div className="md:col-span-2">
                  <Input
                    label="Description"
                    placeholder="Describe eligibility/progression details..."
                    value={pathwayForm.description}
                    onChange={(e) =>
                      setPathwayForm({
                        ...pathwayForm,
                        description: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
              <Button
                size="sm"
                disabled={
                  !pathwayForm.pathwayName.trim() ||
                  addPathwayMutation.isPending
                }
                onClick={() => addPathwayMutation.mutate()}
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                Add Pathway
              </Button>
            </div>
          </div>
        )}

        {activeTab === 'related' && (
          <div className="space-y-3">
            <h3 className="font-semibold">
              Related Programmes ({relatedProgrammes.length})
            </h3>
            {relatedProgrammes.length === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                No related programmes share this stream or discipline yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {relatedProgrammes.map((rp) => (
                  <Link
                    key={String(rp.id)}
                    href={`/admin/academics/programmes/${String(rp.id)}`}
                    className="p-3 rounded-lg border border-[var(--color-border)] hover:border-[var(--color-primary)] text-xs block"
                  >
                    <p className="font-semibold text-[var(--color-primary)]">
                      {String(rp.name ?? '')}
                    </p>
                    <p className="text-[var(--color-text-muted)]">
                      {String(rp.code ?? '')} Â·{' '}
                      {String(rp.publicationStatus ?? 'DRAFT')} /{' '}
                      {String(rp.verificationStatus ?? 'UNVERIFIED')}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'sources' && (
          <div className="space-y-3">
            <h3 className="font-semibold">Official Sources &amp; Provenance</h3>
            <div className="p-3 rounded-lg border border-[var(--color-border)] text-xs space-y-1">
              <p>
                <strong>Record Version:</strong>{' '}
                {String(programme.recordVersion ?? 1)}
              </p>
              <p>
                <strong>Verification Status:</strong>{' '}
                {String(programme.verificationStatus ?? 'UNVERIFIED')}
              </p>
              <p>
                <strong>Last Verified At:</strong>{' '}
                {programme.lastVerifiedAt
                  ? new Date(String(programme.lastVerifiedAt)).toLocaleString()
                  : 'Not yet verified'}
              </p>
            </div>
            {history.filter((h) => String(h.action ?? '').includes('ai'))
              .length === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                No AI discovery or external source runs logged yet for this
                programme.
              </p>
            ) : (
              <div className="space-y-2">
                {history
                  .filter((h) => String(h.action ?? '').includes('ai'))
                  .map((h) => (
                    <div
                      key={String(h.id)}
                      className="p-3 rounded-lg border border-[var(--color-border)] text-xs"
                    >
                      <p className="font-medium">{String(h.action ?? '')}</p>
                      <p className="text-[var(--color-text-muted)]">
                        {new Date(String(h.createdAt)).toLocaleString()}
                      </p>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-3">
            <h3 className="font-semibold">
              Verification &amp; Audit History ({history.length})
            </h3>
            {history.length === 0 ? (
              <p className="text-xs text-[var(--color-text-secondary)]">
                No audit history entries found for this programme yet.
              </p>
            ) : (
              <div className="space-y-2">
                {history.map((h) => (
                  <div
                    key={String(h.id)}
                    className="p-3 rounded-lg border border-[var(--color-border)] text-xs flex flex-wrap justify-between gap-2"
                  >
                    <div>
                      <p className="font-semibold text-[var(--color-text)]">
                        {String(h.action ?? '')}
                      </p>
                      <p className="text-[var(--color-text-secondary)]">
                        Outcome: {String(h.outcome ?? 'SUCCESS')}
                      </p>
                    </div>
                    <span className="text-[var(--color-text-muted)]">
                      {new Date(String(h.createdAt)).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
