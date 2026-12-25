'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  IndianRupee,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import { getApiOrigin } from '@/lib/env';
import {
  type ScholarshipClaimStatus,
  type ScholarshipDifficultyLevel,
  type ScholarshipExamStatus,
  type ScholarshipQuestionType,
  formatINR,
  formatIST,
  scholarshipExamsService,
} from '@/services/scholarship-exams.service';

type TabKey = 'overview' | 'questions' | 'participants' | 'live' | 'violations' | 'winners' | 'claims';

export default function AdminScholarshipExamDetailPage() {
  const params = useParams<{ examId: string }>();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const examId = params.examId;
  const initialTab = (searchParams.get('tab') as TabKey) || 'overview';
  const [tab, setTab] = useState<TabKey>(initialTab);

  // Question builder state
  const [qForm, setQForm] = useState({
    questionType: 'MCQ_SINGLE' as ScholarshipQuestionType,
    questionText: '',
    explanation: '',
    marks: 1,
    negativeMarks: 0,
    difficultyLevel: 'MEDIUM' as ScholarshipDifficultyLevel,
    numericAnswer: '',
    options: [
      { label: 'A', optionText: '', isCorrect: true },
      { label: 'B', optionText: '', isCorrect: false },
      { label: 'C', optionText: '', isCorrect: false },
      { label: 'D', optionText: '', isCorrect: false },
    ],
  });
  const [aiCount, setAiCount] = useState(5);
  const [aiDifficulty, setAiDifficulty] = useState<ScholarshipDifficultyLevel>('MEDIUM');
  const [aiType, setAiType] = useState<ScholarshipQuestionType>('MCQ_SINGLE');
  const [importPreview, setImportPreview] = useState<{
    totalRows: number;
    validCount: number;
    invalidCount: number;
    rows: Array<{ rowNumber: number; valid: boolean; error?: string; question?: Record<string, unknown> }>;
  } | null>(null);

  // Payout modal state
  const [payoutClaimId, setPayoutClaimId] = useState<string | null>(null);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [uploadingExcel, setUploadingExcel] = useState(false);
  const [payoutForm, setPayoutForm] = useState({
    mode: 'MANUAL_BANK_TRANSFER' as 'MANUAL_BANK_TRANSFER' | 'MANUAL_UPI',
    status: 'PAID' as ScholarshipClaimStatus,
    transactionRef: '',
    paymentProofUrl: '',
    notes: '',
  });

  const examQuery = useQuery({
    queryKey: ['admin-scholarship-exam', examId],
    queryFn: () => scholarshipExamsService.getAdminExam(examId),
  });

  const [playbackUrl, setPlaybackUrl] = useState<string | null>(null);

  const liveMonitorQuery = useQuery({
    queryKey: ['admin-scholarship-live-monitor', examId],
    queryFn: () => scholarshipExamsService.getAdminLiveMonitor(examId),
    enabled: tab === 'live',
    refetchInterval: tab === 'live' ? 10_000 : false,
  });

  const monitorQuery = useQuery({
    queryKey: ['admin-scholarship-monitor', examId],
    queryFn: () => scholarshipExamsService.getExamMonitor(examId),
    enabled: tab === 'participants' || tab === 'violations' || tab === 'winners',
  });

  const claimsQuery = useQuery({
    queryKey: ['admin-scholarship-claims', examId],
    queryFn: () => scholarshipExamsService.listClaims(examId),
    enabled: tab === 'claims',
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin-scholarship-exam', examId] });
    void queryClient.invalidateQueries({ queryKey: ['admin-scholarship-monitor', examId] });
    void queryClient.invalidateQueries({ queryKey: ['admin-scholarship-claims', examId] });
    void queryClient.invalidateQueries({ queryKey: ['admin-scholarship-stats'] });
  };

  const statusMut = useMutation({
    mutationFn: (payload: { status: ScholarshipExamStatus; prizePoolFundedConfirmed?: boolean }) =>
      scholarshipExamsService.updateExamStatus(examId, payload),
    onSuccess: () => {
      toast.success('Exam status updated.');
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof ApiClientError ? err.message : 'Status update failed'),
  });

  const addQuestionMut = useMutation({
    mutationFn: () =>
      scholarshipExamsService.addQuestion(examId, {
        questionType: qForm.questionType,
        questionText: qForm.questionText,
        explanation: qForm.explanation || null,
        marks: Number(qForm.marks),
        negativeMarks: Number(qForm.negativeMarks),
        difficultyLevel: qForm.difficultyLevel,
        correctAnswerJson:
          qForm.questionType === 'NUMERICAL' && qForm.numericAnswer !== ''
            ? { value: Number(qForm.numericAnswer), tolerance: 0.01 }
            : undefined,
        options:
          qForm.questionType === 'MCQ_SINGLE' ||
          qForm.questionType === 'MCQ_MULTI' ||
          qForm.questionType === 'TRUE_FALSE'
            ? qForm.options.filter((o) => o.optionText.trim())
            : [],
      }),
    onSuccess: () => {
      toast.success('Question added.');
      setQForm((f) => ({
        ...f,
        questionText: '',
        explanation: '',
        numericAnswer: '',
        options: f.options.map((o, i) => ({ ...o, optionText: '', isCorrect: i === 0 })),
      }));
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof ApiClientError ? err.message : 'Failed to add question'),
  });

  const deleteQuestionMut = useMutation({
    mutationFn: (questionId: string) => scholarshipExamsService.deleteQuestion(examId, questionId),
    onSuccess: () => {
      toast.success('Question deleted.');
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof ApiClientError ? err.message : 'Failed to delete'),
  });

  const approveAiMut = useMutation({
    mutationFn: (questionId: string) => scholarshipExamsService.approveAiQuestion(examId, questionId),
    onSuccess: () => {
      toast.success('AI question approved.');
      invalidateAll();
    },
  });

  const aiGenerateMut = useMutation({
    mutationFn: () =>
      scholarshipExamsService.generateAiQuestions(examId, {
        categoryName: examQuery.data?.category.name ?? 'General Knowledge',
        subjectName: examQuery.data?.subject?.name,
        difficultyLevel: aiDifficulty,
        count: aiCount,
        questionType: aiType,
        marks: Number(examQuery.data?.marksPerCorrect ?? 1),
        negativeMarks: Number(examQuery.data?.negativeMarksPerWrong ?? 0),
      }),
    onSuccess: (res) => {
      toast.success(`Generated ${res.createdCount} AI questions. Review and approve before publishing.`);
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof ApiClientError ? err.message : 'AI generation failed'),
  });

  const commitImportMut = useMutation({
    mutationFn: () =>
      scholarshipExamsService.commitExcelImport(
        examId,
        (importPreview?.rows ?? []).filter((r) => r.valid && r.question).map((r) => r.question!),
      ),
    onSuccess: (res) => {
      toast.success(`Imported ${res.added} questions (${res.skipped} skipped as duplicates).`);
      setImportPreview(null);
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof ApiClientError ? err.message : 'Import failed'),
  });

  const genRankingsMut = useMutation({
    mutationFn: () => scholarshipExamsService.generateRankings(examId),
    onSuccess: (res) => {
      toast.success(`Ranked ${res.rankedCount} participants (${res.tiesDetected} ties flagged).`);
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof ApiClientError ? err.message : 'Ranking failed'),
  });

  const approveWinnersMut = useMutation({
    mutationFn: () => scholarshipExamsService.approveWinners(examId),
    onSuccess: () => {
      toast.success('Winners approved! You can now publish results.');
      invalidateAll();
    },
  });

  const reviewViolationMut = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'DISMISSED' | 'CONFIRMED' | 'DISQUALIFY' }) =>
      scholarshipExamsService.reviewViolation(id, { decision }),
    onSuccess: () => {
      toast.success('Violation updated.');
      invalidateAll();
    },
  });

  const reviewClaimMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ScholarshipClaimStatus }) =>
      scholarshipExamsService.reviewClaim(id, { status }),
    onSuccess: () => {
      toast.success('Claim status updated.');
      invalidateAll();
    },
  });

  const recordPayoutMut = useMutation({
    mutationFn: () =>
      scholarshipExamsService.recordPayout(payoutClaimId!, {
        idempotencyKey: `payout-${payoutClaimId}-${Date.now()}`,
        mode: payoutForm.mode,
        status: payoutForm.status,
        transactionRef: payoutForm.transactionRef || undefined,
        paymentProofUrl: payoutForm.paymentProofUrl || undefined,
        notes: payoutForm.notes || undefined,
      }),
    onSuccess: () => {
      toast.success('Payout recorded successfully.');
      setPayoutClaimId(null);
      setPayoutForm({ mode: 'MANUAL_BANK_TRANSFER', status: 'PAID', transactionRef: '', paymentProofUrl: '', notes: '' });
      invalidateAll();
    },
    onError: (err) => toast.error(err instanceof ApiClientError ? err.message : 'Payout failed'),
  });

  if (examQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }
  if (examQuery.isError || !examQuery.data) {
    return <ErrorState message="Unable to load scholarship exam." onRetry={() => void examQuery.refetch()} />;
  }

  const exam = examQuery.data;
  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: 'overview', label: 'Overview' },
    { key: 'questions', label: `Questions (${exam.questions?.length ?? 0})` },
    { key: 'participants', label: 'Participants & Eval' },
    { key: 'live', label: 'Live Monitor' },
    { key: 'violations', label: 'Violations' },
    { key: 'winners', label: 'Rankings & Winners' },
    { key: 'claims', label: 'Claims & Payouts' },
  ];

  return (
    <div className="space-y-5 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
        <div className="flex items-start gap-3">
          <Link href="/admin/scholarship-exams">
            <Button size="sm" variant="outline"><ArrowLeft className="h-4 w-4" /></Button>
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-extrabold text-[var(--color-text)]">{exam.title}</h1>
              <Badge variant={exam.status === 'LIVE' || exam.status === 'RESULTS_PUBLISHED' ? 'success' : 'primary'}>
                {exam.status.replace(/_/g, ' ')}
              </Badge>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)]">
              {exam.category.name} • {exam.durationMinutes} min • Pool: {formatINR(Number(exam.totalPrizePoolInr))} • Starts {formatIST(exam.examStartAt)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            loading={exportingExcel}
            onClick={async () => {
              setExportingExcel(true);
              try {
                await scholarshipExamsService.downloadExportReport(exam.id);
                toast.success('Excel report downloaded.');
              } catch (err) {
                toast.error(
                  err instanceof ApiClientError
                    ? err.message
                    : 'Failed to export Excel report.',
                );
              } finally {
                setExportingExcel(false);
              }
            }}
          >
            <Download className="h-3.5 w-3.5" />
            Export Excel
          </Button>
          {exam.status === 'DRAFT' && (
            <Button
              size="sm"
              loading={statusMut.isPending}
              onClick={() => statusMut.mutate({ status: 'REGISTRATION_OPEN', prizePoolFundedConfirmed: true })}
            >
              Publish & Open Registration
            </Button>
          )}
          {exam.status === 'REGISTRATION_OPEN' && (
            <Button
              size="sm"
              loading={statusMut.isPending}
              onClick={() => statusMut.mutate({ status: 'LIVE' })}
            >
              Start Live Exam
            </Button>
          )}
          {(exam.status === 'LIVE' || exam.status === 'COMPLETED' || exam.status === 'UNDER_EVALUATION') && (
            <Button
              size="sm"
              variant="outline"
              loading={statusMut.isPending}
              onClick={() => statusMut.mutate({ status: 'RESULTS_PUBLISHED' })}
            >
              Publish Results
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--color-border)] pb-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
              tab === t.key
                ? 'bg-[var(--color-primary)] text-white'
                : 'bg-white text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div className="grid md:grid-cols-3 gap-4">
          <Card className="p-5 space-y-2 md:col-span-2">
            <h2 className="text-sm font-bold">Examination Summary</h2>
            <p className="text-sm text-[var(--color-text-secondary)] whitespace-pre-line">{exam.description}</p>
            <div className="grid sm:grid-cols-2 gap-3 pt-2 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg"><strong>Start:</strong> {formatIST(exam.examStartAt)}</div>
              <div className="p-3 bg-slate-50 rounded-lg"><strong>End:</strong> {formatIST(exam.examEndAt)}</div>
              <div className="p-3 bg-slate-50 rounded-lg"><strong>Total Questions:</strong> {exam.totalQuestions}</div>
              <div className="p-3 bg-slate-50 rounded-lg"><strong>Total / Passing Marks:</strong> {Number(exam.totalMarks)} / {Number(exam.passingMarks)}</div>
            </div>
          </Card>
          <Card className="p-5 space-y-3 border-amber-200 bg-amber-50/40">
            <h2 className="text-sm font-bold flex items-center gap-2 text-amber-900">
              <Award className="h-4 w-4" />
              Scholarship Prize Pool
            </h2>
            <p className="text-2xl font-extrabold text-amber-950">{formatINR(Number(exam.totalPrizePoolInr))}</p>
            <div className="space-y-1 text-xs text-amber-900">
              <p>🥇 1st Place: <strong>{formatINR(Number(exam.firstPrizeAmountInr))}</strong></p>
              <p>🥈 2nd Place: <strong>{formatINR(Number(exam.secondPrizeAmountInr))}</strong></p>
              <p>Funded Confirmed: <strong>{exam.prizePoolFundedConfirmed ? 'Yes' : 'No'}</strong></p>
            </div>
          </Card>
        </div>
      )}

      {/* TAB: QUESTION BUILDER */}
      {tab === 'questions' && (
        <div className="space-y-5">
          {/* AI & Excel Import Bar */}
          <div className="grid lg:grid-cols-2 gap-4">
            <Card className="p-4 space-y-3 border-indigo-200 bg-indigo-50/30">
              <h3 className="text-sm font-bold flex items-center gap-2 text-indigo-900">
                <Sparkles className="h-4 w-4" />
                AI Question Generator (Gemini)
              </h3>
              <div className="grid grid-cols-3 gap-2">
                <Select value={aiType} onChange={(e) => setAiType(e.target.value as ScholarshipQuestionType)}>
                  <option value="MCQ_SINGLE">MCQ Single</option>
                  <option value="MCQ_MULTI">MCQ Multi</option>
                  <option value="TRUE_FALSE">True/False</option>
                  <option value="NUMERICAL">Numerical</option>
                </Select>
                <Select value={aiDifficulty} onChange={(e) => setAiDifficulty(e.target.value as ScholarshipDifficultyLevel)}>
                  <option value="EASY">Easy</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HARD">Hard</option>
                </Select>
                <Input type="number" min={1} max={20} value={aiCount} onChange={(e) => setAiCount(Number(e.target.value))} />
              </div>
              <Button size="sm" loading={aiGenerateMut.isPending} onClick={() => aiGenerateMut.mutate()}>
                <Sparkles className="h-3.5 w-3.5" />
                Generate Draft Questions
              </Button>
            </Card>

            <Card className="p-4 space-y-3">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                Excel Import & Template
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  loading={downloadingTemplate}
                  onClick={async () => {
                    setDownloadingTemplate(true);
                    try {
                      await scholarshipExamsService.downloadTemplateExcel();
                      toast.success('Template downloaded.');
                    } catch (err) {
                      toast.error(
                        err instanceof ApiClientError
                          ? err.message
                          : 'Failed to download template.',
                      );
                    } finally {
                      setDownloadingTemplate(false);
                    }
                  }}
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Template
                </Button>
                <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-[var(--color-border-strong)] text-xs font-semibold cursor-pointer hover:bg-slate-50">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingExcel ? 'Uploading...' : 'Upload Excel (.xlsx)'}
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    disabled={uploadingExcel}
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      setUploadingExcel(true);
                      try {
                        const preview = await scholarshipExamsService.previewExcelImport(examId, file);
                        setImportPreview(preview);
                        toast.success(`Parsed ${preview.validCount} valid rows.`);
                      } catch (err) {
                        toast.error(err instanceof ApiClientError ? err.message : 'Invalid Excel file');
                      } finally {
                        setUploadingExcel(false);
                      }
                    }}
                  />
                </label>
              </div>
              {importPreview && (
                <div className="p-3 rounded-lg bg-slate-50 border text-xs space-y-2">
                  <p>
                    Total: <strong>{importPreview.totalRows}</strong> • Valid: <strong className="text-emerald-700">{importPreview.validCount}</strong> • Invalid: <strong className="text-rose-700">{importPreview.invalidCount}</strong>
                  </p>
                  {importPreview.invalidCount > 0 && (
                    <ul className="list-disc pl-4 text-rose-700 space-y-0.5 max-h-24 overflow-y-auto">
                      {importPreview.rows
                        .filter((r) => !r.valid)
                        .slice(0, 5)
                        .map((r) => (
                          <li key={r.rowNumber}>
                            Row {r.rowNumber}: {r.error}
                          </li>
                        ))}
                    </ul>
                  )}
                  <Button
                    size="sm"
                    disabled={importPreview.validCount === 0}
                    loading={commitImportMut.isPending}
                    onClick={() => commitImportMut.mutate()}
                  >
                    Commit {importPreview.validCount} Valid Questions
                  </Button>
                </div>
              )}
            </Card>
          </div>

          {/* Manual Question Form */}
          <Card className="p-5 space-y-4">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add Question Manually
            </h3>
            <div className="grid sm:grid-cols-4 gap-3">
              <Select
                value={qForm.questionType}
                onChange={(e) => {
                  const next = e.target.value as ScholarshipQuestionType;
                  setQForm((f) => ({
                    ...f,
                    questionType: next,
                    options:
                      next === 'TRUE_FALSE'
                        ? [
                            { label: 'A', optionText: 'True', isCorrect: true },
                            { label: 'B', optionText: 'False', isCorrect: false },
                          ]
                        : f.options.length === 2
                          ? [
                              { label: 'A', optionText: '', isCorrect: true },
                              { label: 'B', optionText: '', isCorrect: false },
                              { label: 'C', optionText: '', isCorrect: false },
                              { label: 'D', optionText: '', isCorrect: false },
                            ]
                          : f.options,
                  }));
                }}
              >
                <option value="MCQ_SINGLE">MCQ (Single)</option>
                <option value="MCQ_MULTI">Multiple Select</option>
                <option value="TRUE_FALSE">True / False</option>
                <option value="NUMERICAL">Numerical</option>
                <option value="SHORT_ANSWER">Short Answer</option>
                <option value="DESCRIPTIVE">Descriptive</option>
                <option value="IMAGE_BASED">Image Based</option>
                <option value="PASSAGE_BASED">Passage Based</option>
              </Select>
              <Select value={qForm.difficultyLevel} onChange={(e) => setQForm((f) => ({ ...f, difficultyLevel: e.target.value as ScholarshipDifficultyLevel }))}>
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
                <option value="EXPERT">Expert</option>
              </Select>
              <Input type="number" step="0.25" value={qForm.marks} onChange={(e) => setQForm((f) => ({ ...f, marks: Number(e.target.value) }))} placeholder="Marks" />
              <Input type="number" step="0.25" value={qForm.negativeMarks} onChange={(e) => setQForm((f) => ({ ...f, negativeMarks: Number(e.target.value) }))} placeholder="Negative" />
            </div>
            <textarea
              rows={2}
              value={qForm.questionText}
              onChange={(e) => setQForm((f) => ({ ...f, questionText: e.target.value }))}
              placeholder="Enter question text (supports math/code)..."
              className="w-full rounded-md border border-[var(--color-border-strong)] p-2.5 text-sm"
            />
            {(qForm.questionType === 'MCQ_SINGLE' ||
              qForm.questionType === 'MCQ_MULTI' ||
              qForm.questionType === 'TRUE_FALSE') && (
              <div className="grid sm:grid-cols-2 gap-2">
                {qForm.options.map((opt, idx) => (
                  <div key={opt.label} className="flex items-center gap-2">
                    <input
                      type={qForm.questionType === 'MCQ_MULTI' ? 'checkbox' : 'radio'}
                      name="correctOpt"
                      checked={opt.isCorrect}
                      onChange={() =>
                        setQForm((f) => ({
                          ...f,
                          options: f.options.map((o, i) =>
                            f.questionType === 'MCQ_MULTI'
                              ? i === idx
                                ? { ...o, isCorrect: !o.isCorrect }
                                : o
                              : { ...o, isCorrect: i === idx },
                          ),
                        }))
                      }
                    />
                    <Input
                      value={opt.optionText}
                      onChange={(e) =>
                        setQForm((f) => ({
                          ...f,
                          options: f.options.map((o, i) =>
                            i === idx ? { ...o, optionText: e.target.value } : o,
                          ),
                        }))
                      }
                      placeholder={`Option ${opt.label}`}
                    />
                  </div>
                ))}
              </div>
            )}
            {qForm.questionType === 'NUMERICAL' && (
              <Input
                type="number"
                step="any"
                value={qForm.numericAnswer}
                onChange={(e) => setQForm((f) => ({ ...f, numericAnswer: e.target.value }))}
                placeholder="Correct numerical answer"
                className="max-w-xs"
              />
            )}
            <Input
              value={qForm.explanation}
              onChange={(e) => setQForm((f) => ({ ...f, explanation: e.target.value }))}
              placeholder="Answer explanation (optional)"
            />
            <Button
              size="sm"
              loading={addQuestionMut.isPending}
              disabled={!qForm.questionText.trim()}
              onClick={() => addQuestionMut.mutate()}
            >
              Add Question
            </Button>
          </Card>

          {/* Existing Questions List */}
          <div className="space-y-3">
            {(exam.questions ?? []).length === 0 ? (
              <Card className="p-6"><EmptyState title="No questions added yet" description="Add questions manually, import Excel, or generate with AI." /></Card>
            ) : (
              (exam.questions ?? []).map((q, idx) => (
                <Card key={q.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-[var(--color-primary)]">Q{idx + 1}</span>
                        <Badge variant="neutral">{q.questionType.replace(/_/g, ' ')}</Badge>
                        <Badge variant="neutral">{Number(q.marks)} marks</Badge>
                        {q.isAiGenerated && (
                          <Badge variant={q.aiApproved ? 'success' : 'primary'}>
                            {q.aiApproved ? 'AI Approved' : 'AI Pending Approval'}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm font-medium text-[var(--color-text)]">{q.questionText}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {q.isAiGenerated && !q.aiApproved && (
                        <Button size="sm" variant="outline" onClick={() => approveAiMut.mutate(q.id)}>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          Approve
                        </Button>
                      )}
                      <Button size="sm" variant="outline" onClick={() => deleteQuestionMut.mutate(q.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                      </Button>
                    </div>
                  </div>
                  {q.options.length > 0 && (
                    <div className="grid sm:grid-cols-2 gap-1.5 pt-1 text-xs">
                      {q.options.map((o) => (
                        <div
                          key={o.id}
                          className={`px-2.5 py-1.5 rounded border ${
                            o.isCorrect
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          {o.label}. {o.optionText}
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB: PARTICIPANTS */}
      {tab === 'participants' && (
        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Users className="h-4 w-4" />
            Registered Participants ({monitorQuery.data?.registrations.length ?? 0})
          </h2>
          {monitorQuery.isLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : (monitorQuery.data?.registrations.length ?? 0) === 0 ? (
            <EmptyState title="No registrations yet" description="Students who register will appear here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b text-xs">
                  <tr>
                    <th className="px-3 py-2">Student</th>
                    <th className="px-3 py-2">Email</th>
                    <th className="px-3 py-2">Registered At</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-xs">
                  {monitorQuery.data!.registrations.map((r) => (
                    <tr key={r.id}>
                      <td className="px-3 py-2 font-medium">{r.student.userProfile?.fullName ?? 'Student'}</td>
                      <td className="px-3 py-2 text-[var(--color-text-secondary)]">{r.student.email ?? '—'}</td>
                      <td className="px-3 py-2">{formatIST(r.registeredAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* TAB: LIVE PROCTORING MONITOR */}
      {tab === 'live' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Registered', value: liveMonitorQuery.data?.summary.registeredCount ?? 0 },
              { label: 'Active', value: liveMonitorQuery.data?.summary.activeCount ?? 0 },
              { label: 'Completed', value: liveMonitorQuery.data?.summary.completedCount ?? 0 },
              { label: 'Terminated', value: liveMonitorQuery.data?.summary.terminatedCount ?? 0 },
              { label: 'Disconnected', value: liveMonitorQuery.data?.summary.disconnectedCount ?? 0 },
            ].map((s) => (
              <Card key={s.label} className="p-3 text-center">
                <p className="text-xl font-extrabold tabular-nums">{s.value}</p>
                <p className="text-xs text-[var(--color-text-secondary)]">{s.label}</p>
              </Card>
            ))}
          </div>

          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-bold">Live Participant Monitoring &amp; Recordings</h2>
            {(liveMonitorQuery.data?.participants.length ?? 0) === 0 ? (
              <EmptyState title="No active or completed attempts yet" description="Live proctoring telemetry will appear here once students begin the exam." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b">
                    <tr>
                      <th className="px-3 py-2">Student</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Cam / Mic / Rec</th>
                      <th className="px-3 py-2">Warnings</th>
                      <th className="px-3 py-2">Latest Violation</th>
                      <th className="px-3 py-2 text-right">Recording</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {liveMonitorQuery.data!.participants.map((p) => (
                      <tr key={p.attemptId}>
                        <td className="px-3 py-2 font-semibold">{p.studentName}</td>
                        <td className="px-3 py-2">
                          <Badge variant={p.status === 'TERMINATED' ? 'error' : p.status === 'IN_PROGRESS' ? 'primary' : 'success'}>
                            {p.status}
                          </Badge>
                        </td>
                        <td className="px-3 py-2">{p.cameraStatus} / {p.micStatus} / {p.recordingStatus}</td>
                        <td className="px-3 py-2 font-bold">{p.warningCount}/{p.maxWarnings}</td>
                        <td className="px-3 py-2">{p.latestViolation ? p.latestViolation.type.replace(/_/g, ' ') : '—'}</td>
                        <td className="px-3 py-2 text-right">
                          {p.recordingId ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={async () => {
                                try {
                                  const res = await scholarshipExamsService.getRecordingStreamUrl(p.recordingId!);
                                  setPlaybackUrl(`${getApiOrigin()}/api/v1${res.streamPath}`);
                                } catch {
                                  toast.error('Unable to open recording stream.');
                                }
                              }}
                            >
                              Play ({p.totalChunks} chunks)
                            </Button>
                          ) : (
                            <span className="text-[var(--color-text-muted)]">No recording</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Modal
            open={Boolean(playbackUrl)}
            onClose={() => setPlaybackUrl(null)}
            title="Authorized Recording Playback"
            description="Access is logged in the immutable audit trail. Signed link expires in 5 minutes."
          >
            {playbackUrl && (
              <video src={playbackUrl} controls autoPlay className="w-full rounded-lg bg-black aspect-video" />
            )}
          </Modal>
        </div>
      )}

      {/* TAB: VIOLATIONS */}
      {tab === 'violations' && (
        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Integrity Violation Logs
          </h2>
          {(monitorQuery.data?.violations.length ?? 0) === 0 ? (
            <EmptyState title="No integrity violations logged" description="Suspicious activity signals will appear here for human review." />
          ) : (
            <div className="space-y-2">
              {monitorQuery.data!.violations.map((v) => (
                <div key={v.id} className="p-3 rounded-lg border flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold">
                      {v.attempt.student.userProfile?.fullName ?? 'Student'} — {v.type.replace(/_/g, ' ')}
                    </p>
                    <p className="text-[var(--color-text-secondary)]">{v.details ?? 'Browser integrity signal'} • {formatIST(v.occurredAt)}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => reviewViolationMut.mutate({ id: v.id, decision: 'DISMISSED' })}>Dismiss</Button>
                    <Button size="sm" variant="outline" onClick={() => reviewViolationMut.mutate({ id: v.id, decision: 'DISQUALIFY' })}>Disqualify</Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* TAB: WINNERS */}
      {tab === 'winners' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" loading={genRankingsMut.isPending} onClick={() => genRankingsMut.mutate()}>
              <Trophy className="h-3.5 w-3.5" />
              Generate Rankings & Select Winners
            </Button>
            <Button size="sm" variant="outline" loading={approveWinnersMut.isPending} onClick={() => approveWinnersMut.mutate()}>
              Approve Winners
            </Button>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {(monitorQuery.data?.winners ?? []).map((w) => (
              <Card
                key={w.id}
                className={`p-5 space-y-1 ${w.rankNumber === 1 ? 'border-amber-300 bg-amber-50/50' : 'border-slate-300 bg-slate-50/70'}`}
              >
                <p className="text-xs font-bold uppercase tracking-wide text-amber-900">
                  {w.rankNumber === 1 ? '🥇 Rank 1 — First Place' : '🥈 Rank 2 — Second Place'}
                </p>
                <p className="text-base font-extrabold">{w.student.userProfile?.fullName ?? 'Student'}</p>
                <p className="text-sm font-bold text-amber-800">{formatINR(Number(w.amountInr))}</p>
                <Badge variant={w.isApproved ? 'success' : 'neutral'}>
                  {w.isApproved ? 'Approved' : 'Pending Approval'}
                </Badge>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB: CLAIMS & PAYOUTS */}
      {tab === 'claims' && (
        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <IndianRupee className="h-4 w-4 text-emerald-700" />
            Scholarship Claims & Manual Payouts
          </h2>
          {(claimsQuery.data?.length ?? 0) === 0 ? (
            <EmptyState title="No claims submitted yet" description="Winners can submit encrypted payout details after results are published." />
          ) : (
            <div className="space-y-3">
              {claimsQuery.data!.map((c) => (
                <div key={c.id} className="p-4 rounded-xl border space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold">
                        Rank #{c.rankNumber} — {c.studentName} ({formatINR(c.amountInr)})
                      </p>
                      <p className="text-[var(--color-text-secondary)]">
                        Bank: {c.bankAccountMasked ?? '—'} • IFSC: {c.ifscMasked ?? '—'} • UPI: {c.upiIdMasked ?? '—'}
                      </p>
                    </div>
                    <Badge variant={c.status === 'PAID' ? 'success' : 'primary'}>
                      {c.status.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {c.status !== 'PAID' && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => reviewClaimMut.mutate({ id: c.id, status: 'APPROVED' })}>Approve Claim</Button>
                        <Button size="sm" onClick={() => setPayoutClaimId(c.id)}>Record Manual Payout</Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Record Payout Modal */}
      <Modal
        open={Boolean(payoutClaimId)}
        onClose={() => setPayoutClaimId(null)}
        title="Record Manual Scholarship Payout"
        description="Verified transaction reference and payment proof URL are strictly required before marking as PAID."
      >
        <div className="space-y-3">
          <Select
            value={payoutForm.mode}
            onChange={(e) => setPayoutForm((f) => ({ ...f, mode: e.target.value as 'MANUAL_BANK_TRANSFER' | 'MANUAL_UPI' }))}
          >
            <option value="MANUAL_BANK_TRANSFER">Manual Bank Transfer (NEFT/IMPS/RTGS)</option>
            <option value="MANUAL_UPI">Manual UPI Transfer</option>
          </Select>
          <Select
            value={payoutForm.status}
            onChange={(e) => setPayoutForm((f) => ({ ...f, status: e.target.value as ScholarshipClaimStatus }))}
          >
            <option value="PAID">Paid (verified proof required)</option>
            <option value="PAYMENT_PROCESSING">Payment Processing</option>
            <option value="PAYMENT_FAILED">Payment Failed</option>
          </Select>
          <Input
            value={payoutForm.transactionRef}
            onChange={(e) => setPayoutForm((f) => ({ ...f, transactionRef: e.target.value }))}
            placeholder="UTR / Transaction Reference *"
          />
          <Input
            value={payoutForm.paymentProofUrl}
            onChange={(e) => setPayoutForm((f) => ({ ...f, paymentProofUrl: e.target.value }))}
            placeholder="Payment Proof Receipt URL *"
          />
          <Button className="w-full" loading={recordPayoutMut.isPending} onClick={() => recordPayoutMut.mutate()}>
            Save Payout Record
          </Button>
        </div>
      </Modal>
    </div>
  );
}
