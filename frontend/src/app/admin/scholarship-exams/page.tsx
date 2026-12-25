'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  CalendarClock,
  CheckCircle2,
  Copy,
  ExternalLink,
  GraduationCap,
  IndianRupee,
  Pencil,
  Plus,
  Radio,
  Search,
  Settings,
  Trash2,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Modal } from '@/components/ui/modal';
import { PaginationBar } from '@/components/ui/pagination';
import { Select } from '@/components/ui/select';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  type ScholarshipExamStatus,
  formatINR,
  formatIST,
  scholarshipExamsService,
} from '@/services/scholarship-exams.service';

const STATUS_OPTIONS: ScholarshipExamStatus[] = [
  'DRAFT',
  'PUBLISHED',
  'REGISTRATION_OPEN',
  'REGISTRATION_CLOSED',
  'UPCOMING',
  'LIVE',
  'COMPLETED',
  'UNDER_EVALUATION',
  'RESULTS_PUBLISHED',
  'CANCELLED',
  'ARCHIVED',
];

function statusBadgeVariant(status: ScholarshipExamStatus) {
  switch (status) {
    case 'LIVE':
    case 'RESULTS_PUBLISHED':
    case 'REGISTRATION_OPEN':
      return 'success' as const;
    case 'PUBLISHED':
    case 'UPCOMING':
      return 'primary' as const;
    case 'CANCELLED':
      return 'error' as const;
    default:
      return 'neutral' as const;
  }
}

export default function AdminScholarshipExamsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);

  const statsQuery = useQuery({
    queryKey: ['admin-scholarship-stats'],
    queryFn: () => scholarshipExamsService.getAdminDashboardStats(),
  });

  const examsQuery = useQuery({
    queryKey: ['admin-scholarship-exams', search, statusFilter, page],
    queryFn: () =>
      scholarshipExamsService.listAdminExams({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        page,
        limit: 12,
      }),
  });

  const duplicateMutation = useMutation({
    mutationFn: (examId: string) => scholarshipExamsService.duplicateExam(examId),
    onSuccess: () => {
      toast.success('Exam duplicated as draft.');
      void queryClient.invalidateQueries({ queryKey: ['admin-scholarship-exams'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-scholarship-stats'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiClientError ? err.message : 'Failed to duplicate exam.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (examId: string) => scholarshipExamsService.deleteExam(examId),
    onSuccess: () => {
      toast.success('Scholarship exam deleted.');
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['admin-scholarship-exams'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-scholarship-stats'] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiClientError ? err.message : 'Failed to delete exam.');
    },
  });

  const stats = statsQuery.data;
  const kpis = [
    { label: 'Total Exams', value: stats?.totalExams ?? 0, icon: GraduationCap, accent: 'text-indigo-600 bg-indigo-50' },
    { label: 'Upcoming Exams', value: stats?.upcomingExams ?? 0, icon: CalendarClock, accent: 'text-blue-600 bg-blue-50' },
    { label: 'Live Exams', value: stats?.liveExams ?? 0, icon: Radio, accent: 'text-emerald-600 bg-emerald-50' },
    { label: 'Completed Exams', value: stats?.completedExams ?? 0, icon: CheckCircle2, accent: 'text-slate-700 bg-slate-100' },
    { label: 'Total Participants', value: stats?.totalParticipants ?? 0, icon: Users, accent: 'text-violet-600 bg-violet-50' },
    {
      label: 'Total Scholarship Pool',
      value: formatINR(stats?.totalScholarshipAmountInr ?? 0),
      icon: IndianRupee,
      accent: 'text-amber-700 bg-amber-50',
    },
    {
      label: 'Pending Distributions',
      value: stats?.pendingScholarshipDistributions ?? 0,
      icon: Award,
      accent: 'text-rose-600 bg-rose-50',
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/40 px-5 py-4 shadow-xs">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[var(--color-text)]">
            Scholarship Examinations
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Create exams in any field, evaluate attempts, select winners, and manage scholarship payouts.
          </p>
        </div>
        <Link href="/admin/scholarship-exams/new">
          <Button size="sm" className="shrink-0">
            <Plus className="h-4 w-4" />
            Add Exam
          </Button>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="p-3.5 space-y-2">
              <div className={`h-8 w-8 rounded-lg inline-flex items-center justify-center ${item.accent}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-lg font-bold text-[var(--color-text)] tabular-nums truncate">
                  {statsQuery.isLoading ? '—' : item.value}
                </p>
                <p className="text-[11px] text-[var(--color-text-secondary)] leading-tight">
                  {item.label}
                </p>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Search & Filter Bar */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search exams by title, description, or authority..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-[var(--color-bg)] border border-[var(--color-border-strong)] rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="sm:w-56"
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {/* Exams Table */}
      <Card className="overflow-hidden">
        {examsQuery.isLoading ? (
          <div className="p-6 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : examsQuery.isError ? (
          <div className="p-6">
            <ErrorState
              message="Unable to load scholarship exams."
              onRetry={() => void examsQuery.refetch()}
            />
          </div>
        ) : (examsQuery.data?.items.length ?? 0) === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No scholarship exams yet"
              description="Click Add Exam to launch your first online scholarship examination."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-secondary)]">
                  <tr>
                    <th className="px-4 py-3">Exam</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Schedule (IST)</th>
                    <th className="px-4 py-3">Prize Pool</th>
                    <th className="px-4 py-3">Qs / Regs</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {examsQuery.data!.items.map((exam) => (
                    <tr key={exam.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[var(--color-text)]">{exam.title}</p>
                        <p className="text-xs text-[var(--color-text-muted)]">
                          {exam.durationMinutes} min • {exam.totalMarks} marks • {exam.difficultyLevel}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--color-text-secondary)]">
                        {exam.category.name}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--color-text-secondary)] whitespace-nowrap">
                        {formatIST(exam.examStartAt)}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-amber-800 whitespace-nowrap">
                        {formatINR(exam.totalPrizePoolInr)}
                        <span className="block text-[10px] font-normal text-[var(--color-text-muted)]">
                          1st: {formatINR(exam.firstPrizeAmountInr)} • 2nd: {formatINR(exam.secondPrizeAmountInr)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--color-text-secondary)] tabular-nums">
                        {exam._count?.questions ?? exam.totalQuestions} Qs / {exam._count?.registrations ?? 0} Regs
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={statusBadgeVariant(exam.status)}>
                          {exam.status.replace(/_/g, ' ')}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link href={`/admin/scholarship-exams/${exam.id}`}>
                            <Button size="sm" variant="outline">
                              <Settings className="h-3.5 w-3.5" />
                              Manage
                            </Button>
                          </Link>
                          <Link href={`/admin/scholarship-exams/new?editId=${exam.id}`}>
                            <Button size="sm" variant="outline" title="Edit Exam">
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                          <Button
                            size="sm"
                            variant="outline"
                            title="Delete Exam"
                            onClick={() => setDeleteTarget({ id: exam.id, title: exam.title })}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            title="Duplicate Exam"
                            disabled={duplicateMutation.isPending}
                            onClick={() => duplicateMutation.mutate(exam.id)}
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                          <Link href={`/scholarship-exams/${exam.slug}`} target="_blank">
                            <Button size="sm" variant="outline" title="Public Preview">
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {examsQuery.data && examsQuery.data.meta.totalPages > 1 && (
              <div className="p-4 border-t border-[var(--color-border)] flex justify-end">
                <PaginationBar
                  page={page}
                  totalPages={examsQuery.data.meta.totalPages}
                  onPageChange={setPage}
                />
              </div>
            )}
          </>
        )}
      </Card>
      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Scholarship Exam"
        description="Are you sure you want to permanently delete this exam? Unpaid attempts, questions, and registrations for this exam will also be removed. Exams with verified PAID payouts cannot be deleted."
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--color-text)]">
            Exam: <strong>{deleteTarget?.title}</strong>
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              loading={deleteMutation.isPending}
              className="bg-rose-600 hover:bg-rose-700 text-white"
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Exam
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
