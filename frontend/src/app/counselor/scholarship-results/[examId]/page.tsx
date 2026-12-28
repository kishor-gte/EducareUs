'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  GraduationCap,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
  PhoneCall,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  Trophy,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Modal } from '@/components/ui/modal';
import { PaginationBar, paginateItems } from '@/components/ui/pagination';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  formatIST,
  scholarshipExamsService,
} from '@/services/scholarship-exams.service';

type ExamineeRow = NonNullable<
  Awaited<ReturnType<typeof scholarshipExamsService.getExamExaminees>>
>['examinees'][number];

export default function CounselorExamStudentResultsPage() {
  const params = useParams<{ examId: string }>();
  const queryClient = useQueryClient();
  const examId = params.examId;
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState<ExamineeRow | null>(
    null,
  );
  const [feedbackModalStudent, setFeedbackModalStudent] =
    useState<ExamineeRow | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [detailFeedbackText, setDetailFeedbackText] = useState('');
  const [isEditingDetailFeedback, setIsEditingDetailFeedback] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const examineesQuery = useQuery({
    queryKey: ['counselor-exam-examinees', examId],
    queryFn: () => scholarshipExamsService.getExamExaminees(examId),
    refetchInterval: 10_000,
  });

  const contactMut = useMutation({
    mutationFn: ({
      attemptId,
      contactStatus,
      feedback,
    }: {
      attemptId: string;
      contactStatus: 'CONTACTED' | 'NOT_CONTACTED';
      feedback?: string | null;
    }) =>
      scholarshipExamsService.updateAttemptContactStatus(
        attemptId,
        contactStatus,
        feedback,
      ),
    onSuccess: (updated, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['counselor-exam-examinees', examId],
      });
      setSelectedStudent((prev) =>
        prev && prev.attemptId === updated.attemptId
          ? {
              ...prev,
              contactStatus: updated.contactStatus,
              contactedAt: updated.contactedAt,
              contactedByName: updated.contactedByName,
              contactFeedback: updated.contactFeedback,
            }
          : prev,
      );
      setFeedbackModalStudent((prev) =>
        prev && prev.attemptId === updated.attemptId
          ? {
              ...prev,
              contactStatus: updated.contactStatus,
              contactedAt: updated.contactedAt,
              contactedByName: updated.contactedByName,
              contactFeedback: updated.contactFeedback,
            }
          : prev,
      );

      if (variables.feedback !== undefined) {
        toast.success('Call feedback saved — visible to all counselors.');
        setFeedbackModalStudent(null);
        setFeedbackText('');
        setIsEditingDetailFeedback(false);
      } else {
        toast.success(
          updated.contactStatus === 'CONTACTED'
            ? 'Marked as Contacted — please add call feedback when the call ends.'
            : 'Call status reset to Not Contacted.',
        );
      }
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to update contact status.',
      );
    },
    onSettled: () => setUpdatingId(null),
  });

  const openDetailsModal = (ex: ExamineeRow) => {
    setSelectedStudent(ex);
    setDetailFeedbackText(ex.contactFeedback ?? '');
    setIsEditingDetailFeedback(false);
  };

  const handleCallStudent = (ex: ExamineeRow) => {
    if (ex.studentMobile) {
      window.location.href = `tel:${ex.studentMobile}`;
    } else {
      toast.info(
        'No phone number on file for this student. Marked as Contacted.',
      );
    }
    setUpdatingId(ex.attemptId);
    contactMut.mutate({ attemptId: ex.attemptId, contactStatus: 'CONTACTED' });
    // Open feedback modal so the counselor can enter feedback once the call ends
    setFeedbackModalStudent(ex);
    setFeedbackText(ex.contactFeedback ?? '');
  };

  const handleSaveFeedbackModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackModalStudent) return;
    setUpdatingId(feedbackModalStudent.attemptId);
    contactMut.mutate({
      attemptId: feedbackModalStudent.attemptId,
      contactStatus: 'CONTACTED',
      feedback: feedbackText.trim(),
    });
  };

  const handleSaveDetailFeedback = () => {
    if (!selectedStudent) return;
    setUpdatingId(selectedStudent.attemptId);
    contactMut.mutate({
      attemptId: selectedStudent.attemptId,
      contactStatus: 'CONTACTED',
      feedback: detailFeedbackText.trim(),
    });
  };

  const handleToggleContactStatus = (
    ex: ExamineeRow,
    nextStatus: 'CONTACTED' | 'NOT_CONTACTED',
  ) => {
    setUpdatingId(ex.attemptId);
    contactMut.mutate({ attemptId: ex.attemptId, contactStatus: nextStatus });
  };

  const filteredExaminees = useMemo(() => {
    const items = examineesQuery.data?.examinees ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (ex) =>
        ex.studentName.toLowerCase().includes(q) ||
        (ex.studentEmail ?? '').toLowerCase().includes(q) ||
        (ex.studentMobile ?? '').toLowerCase().includes(q),
    );
  }, [examineesQuery.data, search]);

  const paginated = useMemo(
    () => paginateItems(filteredExaminees, page, 15),
    [filteredExaminees, page],
  );

  return (
    <div className="w-full min-w-0 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/counselor/scholarship-results"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2851BD] hover:text-[#173A83]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Scholarship Results
          </Link>
          <h1 className="text-xl font-bold text-[#102445] flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#B98B42]" />
            {examineesQuery.data?.exam?.title ?? 'Student Results'}
          </h1>
          <p className="text-xs text-[#526174]">
            All student attempts sorted from highest to lowest score. Call status and feedback are shared with all counselors.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          loading={examineesQuery.isFetching}
          onClick={() => void examineesQuery.refetch()}
        >
          Refresh
        </Button>
      </div>

      {/* Search Students */}
      <Card className="p-3.5">
        <div className="relative w-full max-w-md">
          <Search className="h-4 w-4 text-[#526174] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search student by name, email, or phone..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#E7D5B3] bg-white text-sm text-[#102438] placeholder:text-[#526174] focus:outline-none focus:ring-2 focus:ring-[#2851BD]/25 focus:border-[#2851BD]"
          />
        </div>
      </Card>

      {examineesQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
      ) : examineesQuery.isError ? (
        <ErrorState
          message="Unable to load student results for this exam."
          onRetry={() => void examineesQuery.refetch()}
        />
      ) : filteredExaminees.length === 0 ? (
        <Card className="p-10">
          <EmptyState
            title="No student results found"
            description="Student results will appear here once students attempt this examination."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {paginated.items.map((ex) => {
            const isContacted = ex.contactStatus === 'CONTACTED';
            return (
              <Card key={ex.attemptId} className="p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-[#102445] px-2 text-xs font-bold text-[#E5B85C]">
                      #{ex.rank ?? '—'}
                    </span>
                    <h2 className="text-base font-bold text-[#102445]">
                      {ex.studentName}
                    </h2>
                    {ex.rank === 1 && <Badge variant="warning">1st Place</Badge>}
                    {ex.rank === 2 && <Badge variant="neutral">2nd Place</Badge>}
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
                    <Badge variant={isContacted ? 'success' : 'neutral'}>
                      {isContacted ? (
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Contacted
                        </span>
                      ) : (
                        'Not Contacted'
                      )}
                    </Badge>
                  </div>

                  <div className="text-sm font-bold text-[#2851BD] tabular-nums shrink-0">
                    {ex.finalScore} / {ex.totalMarks}{' '}
                    <span className="text-xs font-semibold text-[#526174]">
                      ({ex.percentage}%)
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#526174]">
                  <span>{ex.studentEmail ?? 'No email'}</span>
                  {ex.studentMobile && (
                    <span className="inline-flex items-center gap-1 text-[#102445] font-medium">
                      <Phone className="h-3 w-3 text-[#2851BD]" />
                      {ex.studentMobile}
                    </span>
                  )}
                  <span>
                    Started: {formatIST(ex.startedAt)} • Submitted:{' '}
                    {formatIST(ex.submittedAt)}
                  </span>
                </div>

                {isContacted && (ex.contactedByName || ex.contactedAt) && (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] text-emerald-800 space-y-1">
                    <p className="font-medium inline-flex items-center gap-1.5">
                      <PhoneCall className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Contacted
                        {ex.contactedByName ? ` by ${ex.contactedByName}` : ''}
                        {ex.contactedAt ? ` on ${formatIST(ex.contactedAt)}` : ''}
                      </span>
                    </p>
                    {ex.contactFeedback && (
                      <p className="text-[#102438] line-clamp-2 pl-5">
                        <strong>Feedback:</strong> {ex.contactFeedback}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E7D5B3]/60">
                  <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#102438]">
                    <span>
                      Accuracy: <strong>{ex.accuracy}%</strong>
                    </span>
                    <span>
                      Correct:{' '}
                      <strong className="text-emerald-700">
                        {ex.correctCount}
                      </strong>
                    </span>
                    <span>
                      Wrong:{' '}
                      <strong className="text-rose-700">
                        {ex.incorrectCount}
                      </strong>
                    </span>
                    <span>
                      Unanswered:{' '}
                      <strong className="text-[#526174]">
                        {ex.unansweredCount}
                      </strong>
                    </span>
                    <span>
                      Time: <strong>{ex.completionTimeSeconds}s</strong>
                    </span>
                  </div>

                  {/* Card Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openDetailsModal(ex)}
                    >
                      <Eye className="h-4 w-4" />
                      View Details
                    </Button>
                    <Button
                      size="sm"
                      loading={updatingId === ex.attemptId && contactMut.isPending}
                      onClick={() => handleCallStudent(ex)}
                      className={
                        isContacted
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : ''
                      }
                    >
                      <Phone className="h-4 w-4" />
                      {isContacted ? 'Call Again' : 'Call'}
                    </Button>
                  </div>
                </div>

                {ex.terminationReason && (
                  <p className="text-xs text-rose-700 flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                    {ex.terminationReason}
                  </p>
                )}
              </Card>
            );
          })}

          {paginated.totalPages > 1 && (
            <PaginationBar
              page={paginated.page}
              totalPages={paginated.totalPages}
              totalItems={filteredExaminees.length}
              onPageChange={setPage}
            />
          )}
        </div>
      )}

      {/* Post-Call Feedback Modal */}
      <Modal
        open={Boolean(feedbackModalStudent)}
        onClose={() => {
          setFeedbackModalStudent(null);
          setFeedbackText('');
        }}
        title="Call Feedback"
        size="md"
      >
        {feedbackModalStudent && (
          <form onSubmit={handleSaveFeedbackModal} className="space-y-4">
            <div className="rounded-xl bg-[#FAF6ED] border border-[#E7D5B3] p-3.5 text-sm">
              <p className="font-bold text-[#102445]">
                {feedbackModalStudent.studentName}
              </p>
              <p className="text-xs text-[#526174]">
                {feedbackModalStudent.studentMobile ??
                  feedbackModalStudent.studentEmail ??
                  'Student'}
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="call-feedback-input"
                className="block text-xs font-semibold text-[#102445]"
              >
                Enter feedback after your call ends
              </label>
              <textarea
                id="call-feedback-input"
                rows={4}
                required
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="e.g., Student is interested in B.Tech admission in Bengaluru, asked for follow-up next week..."
                className="w-full rounded-xl border border-[#E7D5B3] bg-white p-3 text-sm text-[#102438] placeholder:text-[#526174] focus:outline-none focus:ring-2 focus:ring-[#2851BD]/25 focus:border-[#2851BD]"
              />
              <p className="text-[11px] text-[#526174]">
                This feedback will be visible inside View Details for all counselors.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E7D5B3]/70">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setFeedbackModalStudent(null);
                  setFeedbackText('');
                }}
              >
                Skip for Now
              </Button>
              <Button
                type="submit"
                loading={
                  updatingId === feedbackModalStudent.attemptId &&
                  contactMut.isPending
                }
                disabled={!feedbackText.trim()}
              >
                <Save className="h-4 w-4" />
                Save Feedback
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Student Details Modal */}
      <Modal
        open={Boolean(selectedStudent)}
        onClose={() => {
          setSelectedStudent(null);
          setIsEditingDetailFeedback(false);
        }}
        title="Student Details"
        size="lg"
      >
        {selectedStudent && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl bg-[#FAF6ED] border border-[#E7D5B3] p-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#102445] text-[#E5B85C] shrink-0">
                  <User className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#102445]">
                    {selectedStudent.studentName}
                  </h3>
                  <p className="text-xs text-[#526174]">
                    Rank #{selectedStudent.rank ?? '—'} •{' '}
                    {selectedStudent.isDisqualified
                      ? 'DISQUALIFIED'
                      : selectedStudent.status}
                  </p>
                </div>
              </div>

              <Badge
                variant={
                  selectedStudent.contactStatus === 'CONTACTED'
                    ? 'success'
                    : 'neutral'
                }
              >
                {selectedStudent.contactStatus === 'CONTACTED'
                  ? 'Contacted'
                  : 'Not Contacted'}
              </Badge>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-[#E7D5B3]/80 bg-white p-3.5 space-y-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#526174]">
                  <Mail className="h-3.5 w-3.5 text-[#2851BD]" />
                  Email
                </span>
                <p className="font-medium text-[#102438] break-all">
                  {selectedStudent.studentEmail ?? 'Not provided'}
                </p>
              </div>
              <div className="rounded-xl border border-[#E7D5B3]/80 bg-white p-3.5 space-y-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#526174]">
                  <Phone className="h-3.5 w-3.5 text-[#2851BD]" />
                  Mobile Number
                </span>
                <p className="font-medium text-[#102438]">
                  {selectedStudent.studentMobile ?? 'Not provided'}
                </p>
              </div>
              <div className="rounded-xl border border-[#E7D5B3]/80 bg-white p-3.5 space-y-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#526174]">
                  <GraduationCap className="h-3.5 w-3.5 text-[#B98B42]" />
                  Education &amp; Stream
                </span>
                <p className="font-medium text-[#102438]">
                  {[selectedStudent.educationLevel, selectedStudent.stream]
                    .filter(Boolean)
                    .join(' • ') || 'Not provided'}
                </p>
              </div>
              <div className="rounded-xl border border-[#E7D5B3]/80 bg-white p-3.5 space-y-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#526174]">
                  <MapPin className="h-3.5 w-3.5 text-[#B98B42]" />
                  Location
                </span>
                <p className="font-medium text-[#102438]">
                  {selectedStudent.studentLocation ?? 'Not provided'}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#E7D5B3]/80 bg-[#F8FAFF] p-4 space-y-2.5 text-xs">
              <p className="text-xs font-bold uppercase tracking-wider text-[#102445]">
                Exam Performance Summary
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[#102438]">
                <div>
                  <span className="text-[#526174] block">Score</span>
                  <strong className="text-sm text-[#2851BD]">
                    {selectedStudent.finalScore} / {selectedStudent.totalMarks} (
                    {selectedStudent.percentage}%)
                  </strong>
                </div>
                <div>
                  <span className="text-[#526174] block">Accuracy</span>
                  <strong className="text-sm">{selectedStudent.accuracy}%</strong>
                </div>
                <div>
                  <span className="text-[#526174] block">Result</span>
                  <strong className="text-sm">
                    {selectedStudent.passed ? 'Passed' : 'Not Passed'}
                  </strong>
                </div>
                <div>
                  <span className="text-[#526174] block">Correct / Wrong</span>
                  <strong className="text-sm">
                    {selectedStudent.correctCount} /{' '}
                    {selectedStudent.incorrectCount}
                  </strong>
                </div>
                <div>
                  <span className="text-[#526174] block">Unanswered</span>
                  <strong className="text-sm">
                    {selectedStudent.unansweredCount}
                  </strong>
                </div>
                <div>
                  <span className="text-[#526174] block">Warnings</span>
                  <strong className="text-sm">
                    {selectedStudent.warningCount}/{selectedStudent.maxWarnings}
                  </strong>
                </div>
              </div>
            </div>

            {/* Counselor Call Feedback Section */}
            <div className="rounded-xl border border-[#E7D5B3] bg-[#FAF6ED]/60 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#102445] inline-flex items-center gap-1.5">
                  <MessageSquareText className="h-4 w-4 text-[#2851BD]" />
                  Counselor Call Feedback
                </p>
                {!isEditingDetailFeedback && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setDetailFeedbackText(
                        selectedStudent.contactFeedback ?? '',
                      );
                      setIsEditingDetailFeedback(true);
                    }}
                  >
                    {selectedStudent.contactFeedback
                      ? 'Edit Feedback'
                      : 'Add Feedback'}
                  </Button>
                )}
              </div>

              {isEditingDetailFeedback ? (
                <div className="space-y-2.5">
                  <textarea
                    rows={3}
                    value={detailFeedbackText}
                    onChange={(e) => setDetailFeedbackText(e.target.value)}
                    placeholder="Write call feedback for other counselors to see..."
                    className="w-full rounded-xl border border-[#E7D5B3] bg-white p-3 text-sm text-[#102438] placeholder:text-[#526174] focus:outline-none focus:ring-2 focus:ring-[#2851BD]/25 focus:border-[#2851BD]"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setIsEditingDetailFeedback(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      loading={
                        updatingId === selectedStudent.attemptId &&
                        contactMut.isPending
                      }
                      onClick={handleSaveDetailFeedback}
                    >
                      <Save className="h-3.5 w-3.5" />
                      Save Feedback
                    </Button>
                  </div>
                </div>
              ) : selectedStudent.contactFeedback ? (
                <div className="space-y-1.5">
                  <p className="text-sm text-[#102438] whitespace-pre-line bg-white border border-[#E7D5B3]/70 rounded-lg p-3">
                    {selectedStudent.contactFeedback}
                  </p>
                  {(selectedStudent.contactedByName ||
                    selectedStudent.contactedAt) && (
                    <p className="text-[11px] text-[#526174]">
                      Updated
                      {selectedStudent.contactedByName
                        ? ` by ${selectedStudent.contactedByName}`
                        : ''}
                      {selectedStudent.contactedAt
                        ? ` on ${formatIST(selectedStudent.contactedAt)}`
                        : ''}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[#526174]">
                  No call feedback added yet.
                </p>
              )}
            </div>

            {selectedStudent.contactStatus === 'CONTACTED' && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-center justify-between gap-2 flex-wrap">
                <span>
                  Contacted
                  {selectedStudent.contactedByName
                    ? ` by ${selectedStudent.contactedByName}`
                    : ''}
                  {selectedStudent.contactedAt
                    ? ` on ${formatIST(selectedStudent.contactedAt)}`
                    : ''}
                  . Visible to all counselors.
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  loading={
                    updatingId === selectedStudent.attemptId &&
                    contactMut.isPending
                  }
                  onClick={() =>
                    handleToggleContactStatus(selectedStudent, 'NOT_CONTACTED')
                  }
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Status
                </Button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#E7D5B3]/70">
              <Button
                variant="outline"
                onClick={() => setSelectedStudent(null)}
              >
                Close
              </Button>
              <Button
                loading={
                  updatingId === selectedStudent.attemptId &&
                  contactMut.isPending
                }
                onClick={() => handleCallStudent(selectedStudent)}
                className={
                  selectedStudent.contactStatus === 'CONTACTED'
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : ''
                }
              >
                <Phone className="h-4 w-4" />
                {selectedStudent.contactStatus === 'CONTACTED'
                  ? 'Call Again'
                  : 'Call Student'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
