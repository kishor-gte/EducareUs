'use client';

import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Award,
  BookOpen,
  Building2,
  ClipboardCheck,
  Copy,
  Eye,
  FileText,
  GraduationCap,
  Landmark,
  Search,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { useAuth } from '@/providers/auth-provider';
import {
  type CounselorCatalogCutoff,
  type CounselorCatalogExamination,
  type CounselorCatalogInstitution,
  type CounselorCatalogInstitutionDetail,
  type CounselorCatalogProgramme,
  type CounselorCatalogUniversity,
  counselorService,
} from '@/services/counselor.service';

type CatalogTab = 'institutions' | 'universities' | 'programmes' | 'examinations' | 'cutoffs';

function visibilityBadge(pub?: string, ver?: string) {
  const isPublic = pub === 'PUBLISHED' && ver === 'VERIFIED';
  return isPublic ? (
    <Badge variant="success">Public</Badge>
  ) : (
    <Badge variant="warning">Restricted ({pub ?? 'DRAFT'})</Badge>
  );
}

function formatInr(val?: string | number | null) {
  if (val === undefined || val === null || val === '') return '—';
  const num = Number(val);
  if (Number.isNaN(num)) return '—';
  return `₹${num.toLocaleString('en-IN')}`;
}

function formatCutoffValue(c: {
  cutoffType: string;
  openingRank: number | null;
  closingRank: number | null;
  openingScore: string | number | null;
  closingScore: string | number | null;
  cutoffPercentage: string | number | null;
}) {
  if (c.cutoffType === 'PERCENTAGE') {
    return c.cutoffPercentage !== null ? `${Number(c.cutoffPercentage)}%` : '—';
  }
  if (c.cutoffType === 'SCORE') {
    return `${c.openingScore ?? '—'} – ${c.closingScore ?? '—'}`;
  }
  return `${c.openingRank ?? '—'} – ${c.closingRank ?? '—'}`;
}

function buildInstitutionSummary(inst: CounselorCatalogInstitution) {
  const loc = [inst.district?.name, inst.state?.name].filter(Boolean).join(', ');
  const lines = [
    `College: ${inst.canonicalName}`,
    loc ? `Location: ${loc}` : null,
    `Type: ${inst.institutionType.name} | ${inst.ownership.name}`,
    inst.establishedYear ? `Established: ${inst.establishedYear}` : null,
    `Programmes Offered: ${inst._count.programmeOfferings}`,
    inst.websites[0]?.url ? `Website: ${inst.websites[0].url}` : null,
    inst.contacts[0]?.phone ? `Phone: ${inst.contacts[0].phone}` : null,
    inst.contacts[0]?.email ? `Email: ${inst.contacts[0].email}` : null,
  ];
  const p = inst.placementStats[0];
  if (p) {
    lines.push(
      `Placements (${p.academicSession?.name ?? 'Latest'}): ${
        p.placedStudents ?? '—'
      }/${p.eligibleStudents ?? '—'} placed | Median CTC: ${formatInr(
        p.medianCtc,
      )} | Highest CTC: ${formatInr(p.highestCtc)}`,
    );
  }
  return lines.filter(Boolean).join('\n');
}

function buildInstitutionDetailSummary(inst: CounselorCatalogInstitutionDetail) {
  const loc = [inst.district?.name, inst.state?.name].filter(Boolean).join(', ');
  const lines = [
    `College: ${inst.canonicalName}`,
    loc ? `Location: ${loc}` : null,
    `Type: ${inst.institutionType.name} | ${inst.ownership.name}`,
    inst.websites[0]?.url ? `Website: ${inst.websites[0].url}` : null,
    inst.contacts[0]?.phone ? `Phone: ${inst.contacts[0].phone}` : null,
    inst.contacts[0]?.email ? `Email: ${inst.contacts[0].email}` : null,
  ];
  if (inst.programmeOfferings.length > 0) {
    lines.push('', 'Top Programmes & Fees:');
    for (const off of inst.programmeOfferings.slice(0, 5)) {
      const fee = off.feeStructures[0];
      const seats = off.seatMatrices[0]?.totalApprovedSeats ?? off.totalIntake;
      lines.push(
        `- ${off.programme.shortName ?? off.programme.name}${
          fee ? ` | Annual Fee: ${formatInr(fee.totalAnnualAmount)}` : ''
        }${seats ? ` | Seats: ${seats}` : ''}`,
      );
    }
  }
  return lines.filter(Boolean).join('\n');
}

function buildUniversitySummary(u: CounselorCatalogUniversity) {
  const loc = [u.district?.name, u.state?.name].filter(Boolean).join(', ');
  const lines = [
    `University: ${u.name}${u.shortName ? ` (${u.shortName})` : ''}`,
    loc ? `Location: ${loc}` : null,
    `Category: ${u.universityCategory}`,
    u.establishedYear ? `Established: ${u.establishedYear}` : null,
    u.aisheCode ? `AISHE Code: ${u.aisheCode}` : null,
    u.ugcId ? `UGC ID: ${u.ugcId}` : null,
    `Constituent Colleges: ${u._count.ownedInstitutions} | Affiliated Colleges: ${u._count.affiliations}`,
    u.websiteUrl ? `Website: ${u.websiteUrl}` : null,
  ];
  return lines.filter(Boolean).join('\n');
}

function buildProgrammeSummary(prog: CounselorCatalogProgramme) {
  const lines = [
    `Course / Programme: ${prog.name}`,
    `Level: ${prog.educationLevel.name} | Qualification: ${prog.qualification.name}`,
    prog.stream?.name ? `Stream: ${prog.stream.name}` : null,
    prog.defaultDuration?.displayLabel
      ? `Duration: ${prog.defaultDuration.displayLabel}`
      : null,
    prog.defaultStudyMode?.name
      ? `Study Mode: ${prog.defaultStudyMode.name}`
      : null,
    prog.examMappings.length > 0
      ? `Entrance Exams: ${prog.examMappings
          .map((m) => m.examination.shortName ?? m.examination.name)
          .join(', ')}`
      : null,
    `Offered at: ${prog._count.offerings} institution(s)`,
  ];
  return lines.filter(Boolean).join('\n');
}

function buildExamSummary(exam: CounselorCatalogExamination) {
  const lines = [
    `Examination: ${exam.name}${exam.shortName ? ` (${exam.shortName})` : ''}`,
    `Category: ${exam.category.name} | Authority: ${exam.authority.shortName ?? exam.authority.name}`,
    `Purpose: ${exam.examPurpose} | Scope: ${exam.scopeLevel}${
      exam.state?.name ? ` (${exam.state.name})` : ''
    }`,
    exam.officialUrl ? `Official Website: ${exam.officialUrl}` : null,
  ];
  return lines.filter(Boolean).join('\n');
}

function buildCutoffSummary(c: CounselorCatalogCutoff) {
  const lines = [
    `Cutoff: ${c.offering.institution.canonicalName} — ${c.offering.programme.shortName ?? c.offering.programme.name}`,
    `Session: ${c.academicSession.name}${
      c.examination ? ` | Exam: ${c.examination.shortName ?? c.examination.name}` : ''
    }`,
    `Quota: ${c.quota.name} | Category: ${c.reservationCategory.name}${
      c.counsellingRound
        ? ` | Round ${c.counsellingRound.roundNumber}: ${c.counsellingRound.roundName}`
        : ''
    }`,
    `${c.cutoffType.replace(/_/g, ' ')}: ${formatCutoffValue(c)}`,
    c.sourceUrl ? `Official Source: ${c.sourceUrl}` : null,
  ];
  return lines.filter(Boolean).join('\n');
}

export default function CounselorCatalogPage() {
  const { user, isLoading: authLoading } = useAuth();
  const isCounselorReady = !authLoading && Boolean(user && user.role === 'COUNSELOR');

  const [tab, setTab] = useState<CatalogTab>('institutions');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [detailInstId, setDetailInstId] = useState<string | null>(null);
  const [shareDraft, setShareDraft] = useState<{
    title: string;
    body: string;
  } | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState('');

  const institutionsQuery = useQuery({
    queryKey: ['counselor-catalog-institutions', search, page],
    queryFn: () =>
      counselorService.listCatalogInstitutions({
        search: search.trim() || undefined,
        page,
        limit: 12,
      }),
    enabled: isCounselorReady && tab === 'institutions',
  });

  const universitiesQuery = useQuery({
    queryKey: ['counselor-catalog-universities', search, page],
    queryFn: () =>
      counselorService.listCatalogUniversities({
        search: search.trim() || undefined,
        page,
        limit: 12,
      }),
    enabled: isCounselorReady && tab === 'universities',
  });

  const programmesQuery = useQuery({
    queryKey: ['counselor-catalog-programmes', search, page],
    queryFn: () =>
      counselorService.listCatalogProgrammes({
        search: search.trim() || undefined,
        page,
        limit: 12,
      }),
    enabled: isCounselorReady && tab === 'programmes',
  });

  const examsQuery = useQuery({
    queryKey: ['counselor-catalog-examinations', search, page],
    queryFn: () =>
      counselorService.listCatalogExaminations({
        search: search.trim() || undefined,
        page,
        limit: 12,
      }),
    enabled: isCounselorReady && tab === 'examinations',
  });

  const cutoffsQuery = useQuery({
    queryKey: ['counselor-catalog-cutoffs', search, page],
    queryFn: () =>
      counselorService.listCatalogCutoffs({
        search: search.trim() || undefined,
        page,
        limit: 15,
      }),
    enabled: isCounselorReady && tab === 'cutoffs',
  });

  const detailQuery = useQuery({
    queryKey: ['counselor-catalog-institution-detail', detailInstId],
    queryFn: () => counselorService.getCatalogInstitutionDetail(detailInstId!),
    enabled: isCounselorReady && Boolean(detailInstId),
  });

  const studentsQuery = useQuery({
    queryKey: ['counselor-share-students'],
    queryFn: () => counselorService.listUsers({ page: 1, limit: 100 }),
    enabled: isCounselorReady && Boolean(shareDraft),
  });

  const sendMutation = useMutation({
    mutationFn: () =>
      counselorService.sendStudentMessage(
        selectedStudentId,
        shareDraft?.body.trim() ?? '',
      ),
    onSuccess: () => {
      toast.success('Details sent to student chat!');
      setShareDraft(null);
      setSelectedStudentId('');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to send details');
    },
  });

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copied to clipboard — ready to share!');
    } catch {
      toast.error('Unable to copy automatically');
    }
  };

  const openShare = (title: string, body: string) => {
    setShareDraft({ title, body });
  };

  const activeMeta =
    tab === 'institutions'
      ? institutionsQuery.data?.meta
      : tab === 'universities'
        ? universitiesQuery.data?.meta
        : tab === 'programmes'
          ? programmesQuery.data?.meta
          : tab === 'examinations'
            ? examsQuery.data?.meta
            : cutoffsQuery.data?.meta;

  return (
    <div className="w-full min-w-0 space-y-5 max-w-7xl">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
            Information Hub (Read-Only)
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
            Look up all colleges, courses, exams, fees, and cutoffs added by Admin
            — including <span className="font-semibold">Restricted</span> items
            not yet public — and share summaries directly with your assigned
            students in one click.
          </p>
        </div>
        <Badge variant="primary">
          <BookOpen className="h-3 w-3 mr-1" />
          COUNSELOR REFERENCE
        </Badge>
      </div>

      {/* Tabs + Search */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-nowrap overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible gap-2">
          {(
            [
              { key: 'institutions', label: 'Colleges', icon: Building2 },
              { key: 'universities', label: 'Universities', icon: Landmark },
              { key: 'programmes', label: 'Courses', icon: GraduationCap },
              { key: 'examinations', label: 'Examinations', icon: ClipboardCheck },
              { key: 'cutoffs', label: 'Historical Cutoffs', icon: Award },
            ] as Array<{
              key: CatalogTab;
              label: string;
              icon: React.ComponentType<{ className?: string }>;
            }>
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setTab(t.key);
                  setPage(1);
                }}
                className={`shrink-0 whitespace-nowrap inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="h-4 w-4 absolute left-3 top-2.5 text-[var(--color-text-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={`Search ${tab}...`}
            className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)]"
          />
        </div>
      </Card>

      {/* Institutions Tab */}
      {tab === 'institutions' && (
        <>
          {institutionsQuery.isLoading ? (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-40 w-full" />
              ))}
            </div>
          ) : institutionsQuery.isError ? (
            <ErrorState
              message="Failed to load colleges."
              onRetry={() => void institutionsQuery.refetch()}
            />
          ) : (institutionsQuery.data?.data ?? []).length === 0 ? (
            <EmptyState
              title="No colleges found"
              description="Try a different search term."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {(institutionsQuery.data?.data ?? []).map((inst) => (
                <Card key={inst.id} className="p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900 leading-snug">
                        {inst.canonicalName}
                      </h3>
                      {visibilityBadge(inst.publicationStatus, inst.verificationStatus)}
                    </div>
                    <p className="text-xs text-slate-500">
                      {[inst.district?.name, inst.state?.name]
                        .filter(Boolean)
                        .join(', ') || 'India'}{' '}
                      • {inst.institutionType.name}
                    </p>
                    <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-600">
                      <span className="rounded bg-slate-100 px-2 py-0.5">
                        {inst.ownership.name}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5">
                        {inst._count.programmeOfferings} course(s)
                      </span>
                      {inst.placementStats[0]?.medianCtc && (
                        <span className="rounded bg-indigo-50 px-2 py-0.5 text-indigo-700 font-medium">
                          Median {formatInr(inst.placementStats[0].medianCtc)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setDetailInstId(inst.id)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleCopy(buildInstitutionSummary(inst))}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        openShare(inst.canonicalName, buildInstitutionSummary(inst))
                      }
                    >
                      <Send className="h-3.5 w-3.5" />
                      Send
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Universities Tab */}
      {tab === 'universities' && (
        <>
          {universitiesQuery.isLoading ? (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-36 w-full" />
              ))}
            </div>
          ) : universitiesQuery.isError ? (
            <ErrorState
              message="Failed to load universities."
              onRetry={() => void universitiesQuery.refetch()}
            />
          ) : (universitiesQuery.data?.data ?? []).length === 0 ? (
            <EmptyState
              title="No universities found"
              description="Try a different search term."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {(universitiesQuery.data?.data ?? []).map((u) => (
                <Card key={u.id} className="p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900 leading-snug">
                        {u.name}
                      </h3>
                      {visibilityBadge(u.publicationStatus, u.verificationStatus)}
                    </div>
                    <p className="text-xs text-slate-500">
                      {[u.district?.name, u.state?.name]
                        .filter(Boolean)
                        .join(', ') || 'India'}{' '}
                      • {u.universityCategory}
                    </p>
                    <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-600">
                      <span className="rounded bg-slate-100 px-2 py-0.5">
                        {u._count.ownedInstitutions} constituent
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5">
                        {u._count.affiliations} affiliated
                      </span>
                      {u.aisheCode && (
                        <span className="rounded bg-indigo-50 px-2 py-0.5 text-indigo-700 font-medium">
                          {u.aisheCode}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1.5 pt-2 border-t border-slate-100">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleCopy(buildUniversitySummary(u))}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => openShare(u.name, buildUniversitySummary(u))}
                    >
                      <Send className="h-3.5 w-3.5" />
                      Send
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Programmes Tab */}
      {tab === 'programmes' && (
        <>
          {programmesQuery.isLoading ? (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-36 w-full" />
              ))}
            </div>
          ) : programmesQuery.isError ? (
            <ErrorState
              message="Failed to load courses."
              onRetry={() => void programmesQuery.refetch()}
            />
          ) : (programmesQuery.data?.data ?? []).length === 0 ? (
            <EmptyState
              title="No courses found"
              description="Try a different search term."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {(programmesQuery.data?.data ?? []).map((prog) => (
                <Card key={prog.id} className="p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900 leading-snug">
                        {prog.name}
                      </h3>
                      {visibilityBadge(prog.publicationStatus, prog.verificationStatus)}
                    </div>
                    <p className="text-xs text-slate-500">
                      {prog.educationLevel.name} • {prog.qualification.name}
                      {prog.stream ? ` • ${prog.stream.name}` : ''}
                    </p>
                    <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-600">
                      {prog.defaultDuration && (
                        <span className="rounded bg-slate-100 px-2 py-0.5">
                          {prog.defaultDuration.displayLabel}
                        </span>
                      )}
                      <span className="rounded bg-slate-100 px-2 py-0.5">
                        {prog._count.offerings} college(s)
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-1.5 pt-2 border-t border-slate-100">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleCopy(buildProgrammeSummary(prog))}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        openShare(prog.name, buildProgrammeSummary(prog))
                      }
                    >
                      <Send className="h-3.5 w-3.5" />
                      Send
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Examinations Tab */}
      {tab === 'examinations' && (
        <>
          {examsQuery.isLoading ? (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-36 w-full" />
              ))}
            </div>
          ) : examsQuery.isError ? (
            <ErrorState
              message="Failed to load examinations."
              onRetry={() => void examsQuery.refetch()}
            />
          ) : (examsQuery.data?.data ?? []).length === 0 ? (
            <EmptyState
              title="No examinations found"
              description="Try a different search term."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {(examsQuery.data?.data ?? []).map((exam) => (
                <Card key={exam.id} className="p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900 leading-snug">
                        {exam.name}
                      </h3>
                      {visibilityBadge(exam.publicationStatus, exam.verificationStatus)}
                    </div>
                    <p className="text-xs text-slate-500">
                      {exam.category.name} •{' '}
                      {exam.authority.shortName ?? exam.authority.name}
                    </p>
                    <p className="text-xs text-slate-600">
                      {exam.examPurpose} • {exam.scopeLevel}
                      {exam.state ? ` (${exam.state.name})` : ''}
                    </p>
                  </div>
                  <div className="flex gap-1.5 pt-2 border-t border-slate-100">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleCopy(buildExamSummary(exam))}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => openShare(exam.name, buildExamSummary(exam))}
                    >
                      <Send className="h-3.5 w-3.5" />
                      Send
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Historical Cutoffs Tab */}
      {tab === 'cutoffs' && (
        <Card className="overflow-hidden">
          {cutoffsQuery.isLoading ? (
            <div className="p-5 space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : cutoffsQuery.isError ? (
            <div className="p-5">
              <ErrorState
                message="Failed to load cutoffs."
                onRetry={() => void cutoffsQuery.refetch()}
              />
            </div>
          ) : (cutoffsQuery.data?.data ?? []).length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No historical cutoffs found"
                description="Try searching by college or course name."
              />
            </div>
          ) : (
            <div className="overflow-x-auto min-w-0">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">
                      College &amp; Course
                    </th>
                    <th className="px-4 py-3 text-left font-semibold">
                      Session / Quota / Category
                    </th>
                    <th className="px-4 py-3 text-left font-semibold">
                      Threshold
                    </th>
                    <th className="px-4 py-3 text-right font-semibold">
                      Share
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(cutoffsQuery.data?.data ?? []).map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">
                          {c.offering.institution.canonicalName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {c.offering.programme.name}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <div>{c.academicSession.name}</div>
                        <div className="text-slate-500">
                          {c.quota.name} • {c.reservationCategory.code}
                          {c.examination
                            ? ` • ${c.examination.shortName ?? c.examination.name}`
                            : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-900">
                        <div>{formatCutoffValue(c)}</div>
                        <div className="font-normal text-[11px] text-slate-500">
                          {c.cutoffType.replace(/_/g, ' ')}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void handleCopy(buildCutoffSummary(c))}
                          >
                            <Copy className="h-3.5 w-3.5" />
                            Copy
                          </Button>
                          <Button
                            size="sm"
                            onClick={() =>
                              openShare(
                                `${c.offering.institution.shortName ?? c.offering.institution.canonicalName} Cutoff`,
                                buildCutoffSummary(c),
                              )
                            }
                          >
                            <Send className="h-3.5 w-3.5" />
                            Send
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Pagination */}
      {activeMeta && activeMeta.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>
            Page {activeMeta.page} of {activeMeta.totalPages} ({activeMeta.total}{' '}
            total)
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= activeMeta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Full Institution Detail Modal */}
      <Modal
        open={Boolean(detailInstId)}
        onClose={() => setDetailInstId(null)}
        title={detailQuery.data?.canonicalName ?? 'College Details'}
        description="Complete read-only record including public and restricted admin data."
      >
        {detailQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : detailQuery.isError || !detailQuery.data ? (
          <ErrorState
            message="Failed to load college details."
            onRetry={() => void detailQuery.refetch()}
          />
        ) : (
          <div className="space-y-4 text-xs max-h-[65vh] overflow-y-auto pr-1">
            <div className="flex flex-wrap items-center gap-2">
              {visibilityBadge(
                detailQuery.data.publicationStatus,
                detailQuery.data.verificationStatus,
              )}
              <Badge>{detailQuery.data.institutionType.name}</Badge>
              <Badge>{detailQuery.data.ownership.name}</Badge>
            </div>

            {detailQuery.data.description && (
              <p className="text-slate-600 leading-relaxed">
                {detailQuery.data.description}
              </p>
            )}

            <div className="rounded-lg bg-slate-50 p-3 space-y-1 text-slate-700">
              <p>
                <strong>Location:</strong>{' '}
                {[
                  detailQuery.data.addresses[0]?.addressLine1,
                  detailQuery.data.district?.name,
                  detailQuery.data.state?.name,
                  detailQuery.data.addresses[0]?.pincode,
                ]
                  .filter(Boolean)
                  .join(', ') || '—'}
              </p>
              <p>
                <strong>Website:</strong>{' '}
                {detailQuery.data.websites[0]?.url ? (
                  <a
                    href={detailQuery.data.websites[0].url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-600 underline"
                  >
                    {detailQuery.data.websites[0].url}
                  </a>
                ) : (
                  '—'
                )}
              </p>
              <p>
                <strong>Contact:</strong>{' '}
                {[
                  detailQuery.data.contacts[0]?.phone,
                  detailQuery.data.contacts[0]?.email,
                ]
                  .filter(Boolean)
                  .join(' • ') || '—'}
              </p>
            </div>

            {detailQuery.data.placementStats.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-semibold text-slate-900">Placement Outcomes</p>
                {detailQuery.data.placementStats.map((p, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-200 p-2.5 flex flex-wrap justify-between gap-2"
                  >
                    <span>{p.academicSession?.name ?? 'Latest'}</span>
                    <span>
                      Placed: {p.placedStudents ?? '—'}/{p.eligibleStudents ?? '—'}
                    </span>
                    <span>Median: {formatInr(p.medianCtc)}</span>
                    <span>Highest: {formatInr(p.highestCtc)}</span>
                  </div>
                ))}
              </div>
            )}

            {detailQuery.data.programmeOfferings.length > 0 && (
              <div className="space-y-2">
                <p className="font-semibold text-slate-900">
                  Courses, Fees, Seats &amp; Cutoffs (
                  {detailQuery.data.programmeOfferings.length})
                </p>
                {detailQuery.data.programmeOfferings.map((off) => (
                  <div
                    key={off.id}
                    className="rounded-lg border border-slate-200 p-3 space-y-1.5"
                  >
                    <div className="flex flex-wrap justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {off.programme.name}
                      </span>
                      <span className="text-slate-500">
                        {off.studyMode.name}
                      </span>
                    </div>
                    {off.feeStructures[0] && (
                      <p className="text-slate-600">
                        Annual Fee:{' '}
                        <strong>
                          {formatInr(off.feeStructures[0].totalAnnualAmount)}
                        </strong>
                        {off.feeStructures[0].totalProgrammeAmount
                          ? ` • Total: ${formatInr(
                              off.feeStructures[0].totalProgrammeAmount,
                            )}`
                          : ''}
                      </p>
                    )}
                    {off.seatMatrices[0] && (
                      <p className="text-slate-600">
                        Approved Seats:{' '}
                        <strong>{off.seatMatrices[0].totalApprovedSeats}</strong>
                      </p>
                    )}
                    {off.historicalCutoffs.length > 0 && (
                      <div className="pt-1 space-y-1">
                        {off.historicalCutoffs.slice(0, 3).map((hc, i) => (
                          <div
                            key={i}
                            className="text-[11px] text-slate-600 bg-slate-50 rounded px-2 py-1"
                          >
                            {hc.academicSession.name} • {hc.quota.name} •{' '}
                            {hc.reservationCategory.code}:{' '}
                            <strong>{formatCutoffValue(hc)}</strong> (
                            {hc.cutoffType.replace(/_/g, ' ')})
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void handleCopy(buildInstitutionDetailSummary(detailQuery.data!))
                }
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Full Summary
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  const data = detailQuery.data!;
                  setDetailInstId(null);
                  openShare(data.canonicalName, buildInstitutionDetailSummary(data));
                }}
              >
                <Send className="h-3.5 w-3.5" />
                Send to Student
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Send to Student Modal */}
      <Modal
        open={Boolean(shareDraft)}
        onClose={() => setShareDraft(null)}
        title={`Share: ${shareDraft?.title ?? ''}`}
        description="Pick an assigned student and send this summary directly to their chat."
      >
        <div className="space-y-3">
          <Select
            label="Select Assigned Student *"
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
          >
            <option value="">Choose a student...</option>
            {(studentsQuery.data?.data ?? []).map((st) => (
              <option key={st.userId} value={st.userId}>
                {st.fullName || st.email || st.mobileNumber || st.userId}
              </option>
            ))}
          </Select>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Message Preview (editable)
            </label>
            <textarea
              rows={7}
              value={shareDraft?.body ?? ''}
              onChange={(e) =>
                setShareDraft((prev) =>
                  prev ? { ...prev, body: e.target.value } : null,
                )
              }
              className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void handleCopy(shareDraft?.body ?? '')}
            >
              <FileText className="h-3.5 w-3.5" />
              Copy Only
            </Button>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShareDraft(null)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={
                  !selectedStudentId ||
                  !shareDraft?.body.trim() ||
                  sendMutation.isPending
                }
                loading={sendMutation.isPending}
                onClick={() => sendMutation.mutate()}
              >
                <Send className="h-3.5 w-3.5" />
                Send Message
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
