'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CalendarClock,
  Camera,
  Clock,
  Mic,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  formatINR,
  formatIST,
  scholarshipExamsService,
} from '@/services/scholarship-exams.service';

export default function StudentScholarshipExamDetailsPage() {
  const params = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const examId = params.id;

  const examQuery = useQuery({
    queryKey: ['student-scholarship-exam-detail', examId],
    queryFn: () => scholarshipExamsService.getPublicExam(examId),
  });

  const eligQuery = useQuery({
    queryKey: ['student-scholarship-eligibility', examId],
    queryFn: () => scholarshipExamsService.checkEligibility(examId),
  });

  const registerMut = useMutation({
    mutationFn: () => scholarshipExamsService.registerForExam(examId),
    onSuccess: () => {
      toast.success('Registered successfully!');
      void queryClient.invalidateQueries({ queryKey: ['student-scholarship-eligibility', examId] });
      void queryClient.invalidateQueries({ queryKey: ['student-scholarship-discover'] });
    },
    onError: (err) => toast.error(err instanceof ApiClientError ? err.message : 'Registration failed'),
  });

  if (examQuery.isLoading) {
    return <Skeleton className="h-96 w-full rounded-xl" />;
  }
  if (examQuery.isError || !examQuery.data) {
    return <ErrorState message="Examination not found." onRetry={() => void examQuery.refetch()} />;
  }

  const exam = examQuery.data;

  return (
    <div className="max-w-4xl space-y-5">
      <Link
        href="/student/scholarship-exams"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2455D6] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Scholarship Exams
      </Link>

      <Card className="p-6 space-y-5 border-[#D3DEF0]">
        <div className="flex flex-wrap gap-2">
          <Badge variant="primary">{exam.category.name}</Badge>
          <Badge variant="neutral">{exam.difficultyLevel}</Badge>
          <Badge variant="success">Free Registration</Badge>
        </div>
        <h1 className="text-2xl font-extrabold text-[#14254C]">{exam.title}</h1>
        <p className="text-sm text-[#475569] whitespace-pre-line">{exam.description}</p>

        <div className="grid sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
            <p className="text-xs font-semibold text-amber-800">🥇 First Place</p>
            <p className="text-xl font-extrabold text-amber-950">{formatINR(exam.firstPrizeAmountInr)}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs font-semibold text-slate-700">🥈 Second Place</p>
            <p className="text-xl font-extrabold text-slate-900">{formatINR(exam.secondPrizeAmountInr)}</p>
          </div>
          <div className="p-4 rounded-xl bg-[#E8F0FF] border border-[#D3DEF0]">
            <p className="text-xs font-semibold text-[#1942B5] flex items-center gap-1"><Award className="h-3.5 w-3.5" /> Total Pool</p>
            <p className="text-xl font-extrabold text-[#14254C]">{formatINR(exam.totalPrizePoolInr)}</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3 text-xs text-[#475569]">
          <div className="p-3 rounded-lg bg-slate-50 flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[#2455D6]" />
            <span><strong>Start:</strong> {formatIST(exam.examStartAt)}</span>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#2455D6]" />
            <span><strong>Duration:</strong> {exam.durationMinutes} min • {exam.totalQuestions} Qs</span>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#2455D6]" />
            <span><strong>Marks:</strong> {exam.totalMarks} total / {exam.passingMarks} pass</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {eligQuery.data?.hasAttempted &&
          eligQuery.data?.attemptStatus !== 'IN_PROGRESS' ? (
            <>
              <Badge
                variant={
                  eligQuery.data.attemptStatus === 'TERMINATED' ? 'error' : 'neutral'
                }
              >
                {eligQuery.data.attemptStatus === 'TERMINATED'
                  ? `Terminated (${eligQuery.data.warningCount ?? 3}/${eligQuery.data.maxWarnings ?? 3} warnings) — Re-attempt Blocked`
                  : 'Already Attempted — Only 1 Attempt Permitted'}
              </Badge>
              {exam.status === 'RESULTS_PUBLISHED' && (
                <Link href={`/student/scholarship-exams/${exam.id}/result`}>
                  <Button variant="outline">View Result</Button>
                </Link>
              )}
            </>
          ) : eligQuery.data?.alreadyRegistered ? (
            <Link href={`/student/scholarship-exams/${exam.id}/attempt`}>
              <Button>
                {eligQuery.data.attemptStatus === 'IN_PROGRESS'
                  ? 'Resume Examination'
                  : 'Proceed to System Check & Start Exam'}
              </Button>
            </Link>
          ) : (
            <Button
              loading={registerMut.isPending}
              disabled={eligQuery.data ? !eligQuery.data.eligible : false}
              onClick={() => registerMut.mutate()}
            >
              Register Now (Free)
            </Button>
          )}
        </div>

        {eligQuery.data && !eligQuery.data.eligible && !eligQuery.data.alreadyRegistered && (
          <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {eligQuery.data.reasons.join(' ')}
          </p>
        )}
      </Card>

      {/* Mandatory Proctoring & Single-Attempt Disclosure */}
      <Card className="p-6 space-y-3 border-amber-200 bg-amber-50/40">
        <h2 className="text-base font-bold text-amber-950 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          Important Examination Rules &amp; Proctoring Disclosure
        </h2>
        <ul className="space-y-2 text-sm text-amber-950 list-disc pl-5">
          <li><strong>Single attempt only:</strong> You can attempt this examination only once.</li>
          <li className="flex items-center gap-1.5">
            <Camera className="h-4 w-4 inline shrink-0" />
            <span>Camera and <Mic className="h-4 w-4 inline shrink-0" /> microphone access are mandatory for proctored participation.</span>
          </li>
          <li>Video and audio will be recorded privately during the active examination session only.</li>
          <li>Local AI-assisted multiple-person detection and face-presence monitoring are active.</li>
          <li>Switching browser tabs, exiting fullscreen, or copying content is restricted.</li>
          <li><strong>Three-Warning Automatic Termination:</strong> Reaching <strong>3 confirmed violations</strong> will automatically terminate and submit your examination.</li>
          <li>Refreshing your browser or disconnecting will <strong>not</strong> reset warnings or the examination timer.</li>
        </ul>
      </Card>

      <Card className="p-6 space-y-2 border-[#D3DEF0]">
        <h2 className="text-base font-bold text-[#14254C]">Instructions</h2>
        <p className="text-sm text-[#475569] whitespace-pre-line">{exam.instructions}</p>
      </Card>
    </div>
  );
}
