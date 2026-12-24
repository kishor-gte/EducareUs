'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  CalendarClock,
  ChevronRight,
  Search,
  Trash2,
  Trophy,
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

export default function AdminExamResultsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);

  const examsQuery = useQuery({
    queryKey: ['admin-exam-results-list', search, statusFilter, page],
    queryFn: () =>
      scholarshipExamsService.listAdminExams({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        page,
        limit: 10,
      }),
  });

  const deleteMut = useMutation({
    mutationFn: (examId: string) => scholarshipExamsService.deleteExam(examId),
    onSuccess: () => {
      toast.success('Exam deleted successfully.');
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['admin-exam-results-list'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-scholarship-exams'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-scholarship-stats'] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiClientError ? err.message : 'Failed to delete exam.'),
  });

  return (
    <div className="space-y-5 max-w-7xl">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-amber-50/40 px-5 py-4 shadow-xs">
        <h1 className="text-xl font-extrabold tracking-tight text-[var(--color-text)] flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-600" />
          Exam Result
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)]">
          Select any examination to review all questions, ranked examinees, answers, and camera recordings.
        </p>
      </div>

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
              placeholder="Search exams by title or description..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-[var(--color-bg)] border border-[var(--color-border-strong)] rounded-md"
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

      {examsQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      ) : examsQuery.isError ? (
        <ErrorState
          message="Unable to load exams."
          onRetry={() => void examsQuery.refetch()}
        />
      ) : (examsQuery.data?.items.length ?? 0) === 0 ? (
        <Card className="p-8">
          <EmptyState
            title="No exams found"
            description="Create a scholarship exam under Exam in the sidebar to inspect results here."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {examsQuery.data!.items.map((exam) => (
            <Card
              key={exam.id}
              className="p-4 sm:p-5 hover:border-[var(--color-primary)] hover:shadow-sm transition flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <Link
                href={`/admin/exam-results/${exam.id}`}
                className="flex-1 space-y-1.5 min-w-0 group"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="primary">{exam.category.name}</Badge>
                  <Badge variant={exam.status === 'RESULTS_PUBLISHED' || exam.status === 'LIVE' ? 'success' : 'neutral'}>
                    {exam.status.replace(/_/g, ' ')}
                  </Badge>
                </div>
                <h2 className="text-base font-bold text-[var(--color-text)] group-hover:text-[var(--color-primary)] transition truncate">
                  {exam.title}
                </h2>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--color-text-secondary)]">
                  <span className="flex items-center gap-1">
                    <CalendarClock className="h-3.5 w-3.5" />
                    {formatIST(exam.examStartAt)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {exam._count?.attempts ?? 0} Attempts • {exam._count?.questions ?? exam.totalQuestions} Questions
                  </span>
                  <span className="flex items-center gap-1 text-amber-800 font-semibold">
                    <Award className="h-3.5 w-3.5 text-amber-600" />
                    {formatINR(exam.totalPrizePoolInr)}
                  </span>
                </div>
              </Link>

              <div className="flex items-center gap-2 shrink-0">
                <Link href={`/admin/exam-results/${exam.id}`}>
                  <Button size="sm" variant="outline">
                    Open
                    <ChevronRight className="h-4 w-4" />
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
              </div>
            </Card>
          ))}

          {examsQuery.data && (
            <div className="pt-2 flex justify-end">
              <PaginationBar
                page={page}
                totalPages={examsQuery.data.meta.totalPages}
                totalItems={examsQuery.data.meta.total}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>
      )}

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Examination"
        description="Are you sure you want to delete this exam and all its unpaid attempts, questions, and registrations?"
      >
        <div className="space-y-4">
          <p className="text-sm font-medium">{deleteTarget?.title}</p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button
              loading={deleteMut.isPending}
              className="bg-rose-600 hover:bg-rose-700 text-white"
              onClick={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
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
