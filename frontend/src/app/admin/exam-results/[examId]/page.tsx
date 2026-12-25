'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  FileQuestion,
  Trash2,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Modal } from '@/components/ui/modal';
import { PaginationBar, paginateItems } from '@/components/ui/pagination';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  formatINR,
  formatIST,
  scholarshipExamsService,
} from '@/services/scholarship-exams.service';

export default function AdminExamResultQuestionsPage() {
  const params = useParams<{ examId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const examId = params.examId;
  const [page, setPage] = useState(1);
  const [deleteExamOpen, setDeleteExamOpen] = useState(false);

  const examQuery = useQuery({
    queryKey: ['admin-scholarship-exam', examId],
    queryFn: () => scholarshipExamsService.getAdminExam(examId),
  });

  const deleteQuestionMut = useMutation({
    mutationFn: (questionId: string) =>
      scholarshipExamsService.deleteQuestion(examId, questionId),
    onSuccess: () => {
      toast.success('Question deleted.');
      void queryClient.invalidateQueries({ queryKey: ['admin-scholarship-exam', examId] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiClientError ? err.message : 'Unable to delete question.'),
  });

  const deleteExamMut = useMutation({
    mutationFn: () => scholarshipExamsService.deleteExam(examId),
    onSuccess: () => {
      toast.success('Exam deleted.');
      router.push('/admin/exam-results');
    },
    onError: (err) =>
      toast.error(err instanceof ApiClientError ? err.message : 'Unable to delete exam.'),
  });

  const questions = useMemo(() => examQuery.data?.questions ?? [], [examQuery.data?.questions]);
  const paginated = useMemo(() => paginateItems(questions, page, 10), [questions, page]);

  if (examQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }
  if (examQuery.isError || !examQuery.data) {
    return (
      <ErrorState
        message="Unable to load examination details."
        onRetry={() => void examQuery.refetch()}
      />
    );
  }

  const exam = examQuery.data;

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
        <div className="flex items-start gap-3">
          <Link href="/admin/exam-results">
            <Button size="sm" variant="outline">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-extrabold text-[var(--color-text)]">
                {exam.title}
              </h1>
              <Badge variant="primary">{exam.category.name}</Badge>
              <Badge variant={exam.status === 'RESULTS_PUBLISHED' ? 'success' : 'neutral'}>
                {exam.status.replace(/_/g, ' ')}
              </Badge>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
              {questions.length} Questions • {Number(exam.totalMarks)} Marks • Pool: {formatINR(Number(exam.totalPrizePoolInr))} • {formatIST(exam.examStartAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <Link href={`/admin/exam-results/${exam.id}/examinees`}>
            <Button size="sm">
              <Users className="h-4 w-4" />
              View Examinees
            </Button>
          </Link>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setDeleteExamOpen(true)}
          >
            <Trash2 className="h-4 w-4 text-rose-600" />
            Delete Exam
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-bold text-[var(--color-text)] flex items-center gap-2">
          <FileQuestion className="h-4 w-4 text-[var(--color-primary)]" />
          All Questions ({questions.length})
        </h2>

        {questions.length === 0 ? (
          <Card className="p-8">
            <EmptyState
              title="No questions added"
              description="This examination does not have any questions yet."
            />
          </Card>
        ) : (
          <>
            {paginated.items.map((q, i) => {
              const globalIdx = (paginated.page - 1) * 10 + i + 1;
              return (
                <Card key={q.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-[var(--color-primary)]">
                        Q{globalIdx}
                      </span>
                      <Badge variant="neutral">{q.questionType.replace(/_/g, ' ')}</Badge>
                      <Badge variant="neutral">{q.difficultyLevel}</Badge>
                      <Badge variant="primary">{Number(q.marks)} marks</Badge>
                      {Number(q.negativeMarks) > 0 && (
                        <Badge variant="error">-{Number(q.negativeMarks)}</Badge>
                      )}
                      {q.isAiGenerated && (
                        <Badge variant={q.aiApproved ? 'success' : 'neutral'}>
                          {q.aiApproved ? 'AI Approved' : 'AI Draft'}
                        </Badge>
                      )}
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      title="Delete Question"
                      disabled={deleteQuestionMut.isPending}
                      onClick={() => deleteQuestionMut.mutate(q.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                    </Button>
                  </div>

                  <p className="text-sm font-medium text-[var(--color-text)] whitespace-pre-line">
                    {q.questionText}
                  </p>

                  {q.passageText && (
                    <div className="p-3 rounded-lg bg-slate-50 border text-xs text-slate-700 whitespace-pre-line">
                      {q.passageText}
                    </div>
                  )}

                  {q.codeSnippet && (
                    <pre className="p-3 rounded-lg bg-slate-900 text-slate-100 text-xs overflow-x-auto">
                      {q.codeSnippet}
                    </pre>
                  )}

                  {q.options.length > 0 && (
                    <div className="grid sm:grid-cols-2 gap-2 text-xs">
                      {q.options.map((opt) => (
                        <div
                          key={opt.id}
                          className={`px-3 py-2 rounded-lg border flex items-center justify-between gap-2 ${
                            opt.isCorrect
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          <span>
                            <strong>{opt.label}.</strong> {opt.optionText}
                          </span>
                          {opt.isCorrect && (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {q.explanation && (
                    <p className="text-xs text-[var(--color-text-secondary)] bg-indigo-50/50 border border-indigo-100 rounded-lg px-3 py-2">
                      <strong>Explanation:</strong> {q.explanation}
                    </p>
                  )}
                </Card>
              );
            })}

            <div className="pt-2 flex justify-end">
              <PaginationBar
                page={paginated.page}
                totalPages={paginated.totalPages}
                totalItems={paginated.totalItems}
                onPageChange={setPage}
              />
            </div>
          </>
        )}
      </div>

      <Modal
        open={deleteExamOpen}
        onClose={() => setDeleteExamOpen(false)}
        title="Delete Examination"
        description="Are you sure you want to delete this exam and all its unpaid attempts, questions, and registrations?"
      >
        <div className="space-y-4">
          <p className="text-sm font-medium">{exam.title}</p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteExamOpen(false)}>Cancel</Button>
            <Button
              loading={deleteExamMut.isPending}
              className="bg-rose-600 hover:bg-rose-700 text-white"
              onClick={() => deleteExamMut.mutate()}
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
