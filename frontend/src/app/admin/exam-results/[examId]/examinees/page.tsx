'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  ShieldAlert,
  Trophy,
  Video,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Modal } from '@/components/ui/modal';
import { PaginationBar, paginateItems } from '@/components/ui/pagination';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import { getApiOrigin } from '@/lib/env';
import {
  formatINR,
  formatIST,
  scholarshipExamsService,
} from '@/services/scholarship-exams.service';

export default function AdminExamExamineesPage() {
  const params = useParams<{ examId: string }>();
  const queryClient = useQueryClient();
  const examId = params.examId;
  const [page, setPage] = useState(1);

  const [playbackModal, setPlaybackModal] = useState<{
    studentName: string;
    url: string;
    totalChunks: number;
  } | null>(null);
  const [answersModal, setAnswersModal] = useState<{
    studentName: string;
    finalScore: number;
    totalMarks: number;
    answers: Array<{
      id: string;
      questionText: string;
      questionType: string;
      maxMarks: number;
      marksAwarded: number;
      isCorrect: boolean | null;
      isEvaluated: boolean;
      isUnanswered?: boolean;
      selectedOptions: string[];
      correctOptions: string[];
      correctNumericAnswer?: number | null;
      textAnswer: string | null;
      numericAnswer: number | null;
    }>;
  } | null>(null);
  const [loadingRecId, setLoadingRecId] = useState<string | null>(null);

  const examineesQuery = useQuery({
    queryKey: ['admin-exam-examinees', examId],
    queryFn: () => scholarshipExamsService.getExamExaminees(examId),
    refetchInterval: 15_000,
  });

  const reviewMut = useMutation({
    mutationFn: ({
      reviewId,
      status,
    }: {
      reviewId: string;
      status: 'CLEARED' | 'CONFIRMED_VIOLATION' | 'DISQUALIFIED';
    }) => scholarshipExamsService.reviewIntegrity(reviewId, { status }),
    onSuccess: () => {
      toast.success('Integrity review updated.');
      void queryClient.invalidateQueries({ queryKey: ['admin-exam-examinees', examId] });
    },
    onError: (err) =>
      toast.error(err instanceof ApiClientError ? err.message : 'Failed to update review'),
  });

  const openRecording = async (recordingId: string, studentName: string) => {
    setLoadingRecId(recordingId);
    try {
      const res = await scholarshipExamsService.getRecordingStreamUrl(recordingId);
      setPlaybackModal({
        studentName,
        url: `${getApiOrigin()}/api/v1${res.streamPath}`,
        totalChunks: res.totalChunks,
      });
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Unable to load camera recording.',
      );
    } finally {
      setLoadingRecId(null);
    }
  };

  const examinees = useMemo(
    () => examineesQuery.data?.examinees ?? [],
    [examineesQuery.data?.examinees],
  );
  const paginated = useMemo(
    () => paginateItems(examinees, page, 10),
    [examinees, page],
  );

  if (examineesQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    );
  }
  if (examineesQuery.isError || !examineesQuery.data) {
    return (
      <ErrorState
        message="Unable to load examinees."
        onRetry={() => void examineesQuery.refetch()}
      />
    );
  }

  const { exam } = examineesQuery.data;

  return (
    <div className="space-y-5 max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
        <div className="flex items-start gap-3">
          <Link href={`/admin/exam-results/${examId}`}>
            <Button size="sm" variant="outline">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-lg font-extrabold text-[var(--color-text)] flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-600" />
              Examinees — {exam.title}
            </h1>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Ranked dynamically from highest score to lowest • 1st: {formatINR(exam.firstPrizeAmountInr)} • 2nd: {formatINR(exam.secondPrizeAmountInr)} • {examinees.length} Total Examinee(s)
            </p>
          </div>
        </div>
      </div>

      {examinees.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            title="No examinees yet"
            description="Students who attempt this exam will appear here sorted from highest score to lowest with their answers and camera recordings."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {paginated.items.map((ex) => (
            <Card
              key={ex.attemptId}
              className={`p-5 space-y-3 ${
                ex.rank === 1
                  ? 'border-amber-300 bg-amber-50/40'
                  : ex.rank === 2
                    ? 'border-slate-300 bg-slate-50/70'
                    : ''
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-extrabold bg-slate-900 text-white">
                      #{ex.rank}
                    </span>
                    <h2 className="text-base font-bold text-[var(--color-text)]">
                      {ex.studentName}
                    </h2>
                    {ex.rank === 1 && <Badge variant="warning">🥇 1st Place</Badge>}
                    {ex.rank === 2 && <Badge variant="neutral">🥈 2nd Place</Badge>}
                    <Badge
                      variant={
                        ex.status === 'TERMINATED' || ex.isDisqualified
                          ? 'error'
                          : ex.passed
                            ? 'success'
                            : 'neutral'
                      }
                    >
                      {ex.isDisqualified ? 'DISQUALIFIED' : ex.status}
                    </Badge>
                    <Badge variant={ex.warningCount > 0 ? 'warning' : 'neutral'}>
                      Warnings: {ex.warningCount}/{ex.maxWarnings}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    {ex.studentEmail ?? 'No email'} • Started: {formatIST(ex.startedAt)} • Submitted: {formatIST(ex.submittedAt)}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--color-text)]">
                    <span>
                      Score: <strong className="text-[var(--color-primary)]">{ex.finalScore} / {ex.totalMarks}</strong> ({ex.percentage}%)
                    </span>
                    <span>Accuracy: <strong>{ex.accuracy}%</strong></span>
                    <span>Correct: <strong className="text-emerald-700">{ex.correctCount}</strong></span>
                    <span>Wrong: <strong className="text-rose-700">{ex.incorrectCount}</strong></span>
                    <span>Unanswered: <strong className="text-slate-600">{ex.unansweredCount}</strong></span>
                    <span>Time: <strong>{ex.completionTimeSeconds}s</strong></span>
                  </div>
                  {ex.terminationReason && (
                    <p className="text-xs text-rose-700 flex items-center gap-1.5">
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                      {ex.terminationReason}
                    </p>
                  )}
                </div>

                {/* Actions: View Answers, Play Recording, Integrity Review */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setAnswersModal({
                        studentName: ex.studentName,
                        finalScore: ex.finalScore,
                        totalMarks: ex.totalMarks,
                        answers: ex.answers ?? [],
                      })
                    }
                  >
                    <ClipboardList className="h-4 w-4" />
                    View Answers ({ex.answers?.length ?? 0})
                  </Button>

                  {ex.recording && ex.recording.totalChunks > 0 ? (
                    <Button
                      size="sm"
                      loading={loadingRecId === ex.recording.id}
                      onClick={() => void openRecording(ex.recording!.id, ex.studentName)}
                    >
                      <Video className="h-4 w-4" />
                      Play Recording ({ex.recording.totalChunks})
                    </Button>
                  ) : (
                    <Badge variant="neutral">No Recording Uploaded</Badge>
                  )}

                  {ex.integrityReview && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={reviewMut.isPending}
                        onClick={() =>
                          reviewMut.mutate({
                            reviewId: ex.integrityReview!.id,
                            status: 'CLEARED',
                          })
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Clear
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={reviewMut.isPending}
                        onClick={() =>
                          reviewMut.mutate({
                            reviewId: ex.integrityReview!.id,
                            status: 'DISQUALIFIED',
                          })
                        }
                      >
                        <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
                        Disqualify
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {ex.violations.length > 0 && (
                <div className="pt-3 border-t border-[var(--color-border)] space-y-1.5">
                  <p className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Violation Log ({ex.violations.length})
                  </p>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {ex.violations.map((v) => (
                      <div
                        key={v.id}
                        className="p-2 rounded-lg bg-white border text-[11px] text-[var(--color-text-secondary)]"
                      >
                        <span className="font-bold text-[var(--color-text)]">
                          {v.type.replace(/_/g, ' ')}
                        </span>
                        {v.confidence !== null && (
                          <span className="ml-1 text-amber-700">
                            ({Math.round(v.confidence * 100)}%)
                          </span>
                        )}
                        <p className="truncate">{v.details ?? 'Integrity signal detected'}</p>
                        <p className="text-[10px] text-[var(--color-text-muted)]">
                          {formatIST(v.occurredAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          ))}

          <div className="pt-2 flex justify-end">
            <PaginationBar
              page={paginated.page}
              totalPages={paginated.totalPages}
              totalItems={paginated.totalItems}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      {/* Examinee Answers Breakdown Modal */}
      <Modal
        open={Boolean(answersModal)}
        onClose={() => setAnswersModal(null)}
        title={`Answers — ${answersModal?.studentName ?? ''}`}
        description={`Final Score: ${answersModal?.finalScore ?? 0} / ${answersModal?.totalMarks ?? 0}`}
      >
        <div className="max-h-[65vh] overflow-y-auto space-y-3 pr-1">
          {!answersModal || answersModal.answers.length === 0 ? (
            <p className="text-xs text-[var(--color-text-muted)]">No answers submitted.</p>
          ) : (
            answersModal.answers.map((ans, idx) => (
              <div
                key={ans.id}
                className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                  ans.isCorrect === true
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : ans.isCorrect === false
                      ? 'bg-rose-50/70 border-rose-200'
                      : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-[var(--color-text)]">
                    Q{idx + 1}. {ans.questionText}
                  </p>
                  <div className="shrink-0 flex items-center gap-1.5">
                    {ans.isUnanswered ? (
                      <Badge variant="neutral">Unanswered</Badge>
                    ) : ans.isCorrect === true ? (
                      <Badge variant="success">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Correct
                      </Badge>
                    ) : ans.isCorrect === false ? (
                      <Badge variant="error">
                        <XCircle className="h-3 w-3 mr-1" />
                        Wrong
                      </Badge>
                    ) : (
                      <Badge variant="warning">Pending</Badge>
                    )}
                    <span className="font-bold">
                      {ans.marksAwarded} / {ans.maxMarks}
                    </span>
                  </div>
                </div>
                <p>
                  <strong>Student Answer:</strong>{' '}
                  {ans.selectedOptions.length > 0
                    ? ans.selectedOptions.join(', ')
                    : ans.textAnswer
                      ? ans.textAnswer
                      : ans.numericAnswer !== null
                        ? String(ans.numericAnswer)
                        : 'Unanswered'}
                </p>
                {ans.correctOptions.length > 0 && (
                  <p className="text-emerald-800">
                    <strong>Correct Answer:</strong> {ans.correctOptions.join(', ')}
                  </p>
                )}
                {ans.correctOptions.length === 0 &&
                  ans.correctNumericAnswer !== null &&
                  ans.correctNumericAnswer !== undefined && (
                    <p className="text-emerald-800">
                      <strong>Correct Answer:</strong> {String(ans.correctNumericAnswer)}
                    </p>
                  )}
              </div>
            ))
          )}
        </div>
      </Modal>

      {/* Camera Recording Playback Modal */}
      <Modal
        open={Boolean(playbackModal)}
        onClose={() => setPlaybackModal(null)}
        title={`Camera Recording — ${playbackModal?.studentName ?? ''}`}
        description={`Authorized private stream (${playbackModal?.totalChunks ?? 0} chunks). Link expires in 5 minutes and access is audit-logged.`}
      >
        {playbackModal && (
          <video
            src={playbackModal.url}
            controls
            autoPlay
            playsInline
            className="w-full rounded-xl bg-black aspect-video"
          />
        )}
      </Modal>
    </div>
  );
}
