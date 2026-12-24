'use client';

import React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Award, CalendarClock, Clock, ShieldCheck, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import {
  formatINR,
  formatIST,
  scholarshipExamsService,
} from '@/services/scholarship-exams.service';

export default function PublicScholarshipExamDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const slug = params.slug;

  const examQuery = useQuery({
    queryKey: ['public-scholarship-exam', slug],
    queryFn: () => scholarshipExamsService.getPublicExam(slug),
  });

  const exam = examQuery.data;

  const eligibilityQuery = useQuery({
    queryKey: ['student-scholarship-eligibility', exam?.id],
    queryFn: () => scholarshipExamsService.checkEligibility(exam!.id),
    enabled: Boolean(exam?.id && user?.role === 'STUDENT'),
  });

  const leaderboardQuery = useQuery({
    queryKey: ['public-scholarship-leaderboard', exam?.id],
    queryFn: () => scholarshipExamsService.getPublicLeaderboard(exam!.id),
    enabled: Boolean(exam?.id && exam.status === 'RESULTS_PUBLISHED'),
  });

  const registerMut = useMutation({
    mutationFn: () => scholarshipExamsService.registerForExam(exam!.id),
    onSuccess: () => {
      toast.success('Registered successfully! Good luck.');
      void queryClient.invalidateQueries({ queryKey: ['student-scholarship-eligibility', exam?.id] });
    },
    onError: (err) => toast.error(err instanceof ApiClientError ? err.message : 'Registration failed'),
  });

  if (examQuery.isLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10 space-y-4">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }
  if (examQuery.isError || !exam) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10">
        <ErrorState message="Scholarship examination not found." onRetry={() => void examQuery.refetch()} />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <Link href="/scholarship-exams" className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline">
        <ArrowLeft className="h-4 w-4" /> All Scholarship Exams
      </Link>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary">{exam.category.name}</Badge>
          <Badge variant="neutral">{exam.difficultyLevel}</Badge>
          <Badge variant={exam.status === 'LIVE' || exam.status === 'REGISTRATION_OPEN' ? 'success' : 'neutral'}>
            {exam.status.replace(/_/g, ' ')}
          </Badge>
          <Badge variant="success">Free Entry</Badge>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{exam.title}</h1>
        <p className="text-sm text-slate-600 whitespace-pre-line">{exam.description}</p>

        {/* Prize Pool Cards */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
            <p className="text-xs font-bold text-amber-800">🥇 First Place Scholarship</p>
            <p className="text-2xl font-extrabold text-amber-950">{formatINR(exam.firstPrizeAmountInr)}</p>
          </div>
          <div className="rounded-2xl border border-slate-300 bg-slate-50 p-4">
            <p className="text-xs font-bold text-slate-700">🥈 Second Place Scholarship</p>
            <p className="text-2xl font-extrabold text-slate-900">{formatINR(exam.secondPrizeAmountInr)}</p>
          </div>
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4">
            <p className="text-xs font-bold text-indigo-800 flex items-center gap-1"><Award className="h-3.5 w-3.5" /> Total Pool</p>
            <p className="text-2xl font-extrabold text-indigo-950">{formatINR(exam.totalPrizePoolInr)}</p>
          </div>
        </div>

        {/* Schedule & Details */}
        <div className="grid sm:grid-cols-3 gap-3 text-xs text-slate-700">
          <div className="p-3 bg-slate-50 rounded-xl flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-indigo-600" />
            <div><strong>Start:</strong> {formatIST(exam.examStartAt)}</div>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl flex items-center gap-2">
            <Clock className="h-4 w-4 text-indigo-600" />
            <div><strong>Duration:</strong> {exam.durationMinutes} min • {exam.totalQuestions} Qs</div>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <div><strong>Marks:</strong> {exam.totalMarks} total / {exam.passingMarks} pass</div>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="pt-2 flex flex-wrap gap-3">
          {!user ? (
            <Button onClick={() => router.push('/login')}>Sign In to Register (Free)</Button>
          ) : user.role !== 'STUDENT' ? (
            <Badge variant="neutral">Student account required to register</Badge>
          ) : eligibilityQuery.data?.alreadyRegistered ? (
            <>
              <Link href={`/student/scholarship-exams/${exam.id}/attempt`}>
                <Button>Start / Resume Exam</Button>
              </Link>
              {exam.status === 'RESULTS_PUBLISHED' && (
                <Link href={`/student/scholarship-exams/${exam.id}/result`}>
                  <Button variant="outline">View Result & Claim</Button>
                </Link>
              )}
            </>
          ) : (
            <Button
              loading={registerMut.isPending}
              disabled={eligibilityQuery.data ? !eligibilityQuery.data.eligible : false}
              onClick={() => registerMut.mutate()}
            >
              Register Free for Exam
            </Button>
          )}
        </div>

        {eligibilityQuery.data && !eligibilityQuery.data.eligible && !eligibilityQuery.data.alreadyRegistered && (
          <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {eligibilityQuery.data.reasons.join(' ')}
          </p>
        )}
      </div>

      {/* Instructions */}
      <Card className="p-6 space-y-2">
        <h2 className="text-base font-bold">Examination Instructions</h2>
        <p className="text-sm text-slate-600 whitespace-pre-line">{exam.instructions}</p>
        {exam.tieBreakingRules && (
          <p className="text-xs text-slate-500 pt-2">
            <strong>Tie-Breaking Policy:</strong> {exam.tieBreakingRules}
          </p>
        )}
      </Card>

      {/* Privacy-Safe Leaderboard */}
      {exam.status === 'RESULTS_PUBLISHED' && leaderboardQuery.data && leaderboardQuery.data.entries.length > 0 && (
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-600" />
            Scholarship Winners & Leaderboard
          </h2>
          <div className="space-y-2">
            {leaderboardQuery.data.entries.map((entry) => (
              <div
                key={`${entry.rank}-${entry.displayName}`}
                className={`p-3 rounded-xl border flex items-center justify-between text-sm ${
                  entry.rank === 1
                    ? 'bg-amber-50 border-amber-300'
                    : entry.rank === 2
                      ? 'bg-slate-100 border-slate-300'
                      : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-extrabold w-8">#{entry.rank}</span>
                  <span className="font-semibold">{entry.displayName}</span>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <span>{entry.score} / {entry.totalMarks} ({entry.percentage}%)</span>
                  {entry.prizeInr > 0 && (
                    <Badge variant="success">{formatINR(entry.prizeInr)}</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
