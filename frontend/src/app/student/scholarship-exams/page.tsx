'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarClock,
  Clock,
  GraduationCap,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { PaginationBar, paginateItems } from '@/components/ui/pagination';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  formatINR,
  formatIST,
  scholarshipExamsService,
} from '@/services/scholarship-exams.service';

type FilterTab =
  | 'ALL'
  | 'UPCOMING'
  | 'LIVE'
  | 'REGISTERED'
  | 'COMPLETED'
  | 'RESULTS'
  | 'SCHOLARSHIPS';

const TABS: Array<{ key: FilterTab; label: string }> = [
  { key: 'ALL', label: 'All Exams' },
  { key: 'UPCOMING', label: 'Upcoming Exams' },
  { key: 'LIVE', label: 'Live Exams' },
  { key: 'REGISTERED', label: 'Registered Exams' },
  { key: 'COMPLETED', label: 'Completed Exams' },
  { key: 'RESULTS', label: 'My Results' },
  { key: 'SCHOLARSHIPS', label: 'My Scholarships' },
];

export default function StudentScholarshipExamsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<FilterTab>('ALL');
  const [page, setPage] = useState(1);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Live 1-second clock so "Start Exam" appears the exact second examStartAt arrives without refreshing
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const discoverQuery = useQuery({
    queryKey: ['student-scholarship-discover'],
    queryFn: () => scholarshipExamsService.discoverStudentExams(),
    refetchInterval: 15_000,
  });

  const registerMut = useMutation({
    mutationFn: (examId: string) => scholarshipExamsService.registerForExam(examId),
    onSuccess: () => {
      toast.success('Successfully registered! You can view instructions before starting.');
      void queryClient.invalidateQueries({ queryKey: ['student-scholarship-discover'] });
    },
    onError: (err) => toast.error(err instanceof ApiClientError ? err.message : 'Registration failed'),
  });

  const examsWithLiveState = useMemo(() => {
    return (discoverQuery.data ?? []).map((e) => {
      const startMs = new Date(e.examStartAt).getTime();
      const endMs = new Date(e.examEndAt).getTime();
      let liveAction = e.actionState;
      if (!e.attempt && e.isRegistered) {
        if (nowMs >= startMs && nowMs <= endMs) {
          liveAction = 'START';
        } else if (nowMs > endMs) {
          liveAction = 'EXAM_ENDED';
        }
      }
      return { ...e, actionState: liveAction };
    });
  }, [discoverQuery.data, nowMs]);

  const filtered = useMemo(() => {
    const items = examsWithLiveState;
    const isEndedOrDone = (e: (typeof items)[number]) =>
      nowMs > new Date(e.examEndAt).getTime() ||
      Boolean(e.attempt && e.attempt.status !== 'IN_PROGRESS') ||
      ['COMPLETED', 'UNDER_EVALUATION', 'RESULTS_PUBLISHED'].includes(e.status);

    switch (tab) {
      case 'UPCOMING':
        return items.filter(
          (e) =>
            new Date(e.examStartAt).getTime() > nowMs &&
            !isEndedOrDone(e),
        );
      case 'LIVE':
        return items.filter(
          (e) =>
            !isEndedOrDone(e) &&
            (e.status === 'LIVE' ||
              (new Date(e.examStartAt).getTime() <= nowMs &&
                new Date(e.examEndAt).getTime() >= nowMs)),
        );
      case 'REGISTERED':
        return items.filter((e) => e.isRegistered && !isEndedOrDone(e));
      case 'COMPLETED':
        return items.filter((e) => isEndedOrDone(e));
      case 'RESULTS':
        return items.filter((e) => Boolean(e.result));
      case 'SCHOLARSHIPS':
        return items.filter((e) => Boolean(e.win));
      default:
        // "All Exams" shows only active/upcoming/live exams; ended/completed move to Completed tab
        return items.filter((e) => !isEndedOrDone(e));
    }
  }, [examsWithLiveState, tab, nowMs]);

  const paginated = useMemo(
    () => paginateItems(filtered, page, 10),
    [filtered, page],
  );

  return (
    <div className="w-full min-w-0 space-y-5">
      <div className="rounded-2xl border border-[#D3DEF0] bg-gradient-to-r from-[#E8F0FF] via-[#F8FAFF] to-white px-5 py-4 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#14254C] flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-[#2455D6]" />
            Scholarship Exams
          </h1>
          <p className="text-sm text-[#475569]">
            Free proctored online examinations with verified Rank 1 &amp; Rank 2 cash scholarships.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F0FF] text-[#1942B5] px-3 py-1 text-xs font-semibold">
          <ShieldCheck className="h-3.5 w-3.5" />
          Single Attempt • AI Proctored
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-nowrap overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              setTab(t.key);
              setPage(1);
            }}
            className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition border ${
              tab === t.key
                ? 'bg-[#2455D6] text-white border-[#1942B5]'
                : 'bg-white text-[#475569] border-[#D3DEF0] hover:bg-[#F8FAFF]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {discoverQuery.isLoading ? (
        <div className="grid md:grid-cols-2 gap-4">
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
        </div>
      ) : discoverQuery.isError ? (
        <ErrorState
          message="Unable to load scholarship examinations."
          onRetry={() => void discoverQuery.refetch()}
        />
      ) : filtered.length === 0 ? (
        <Card className="p-8 border-[#D3DEF0]">
          <EmptyState
            title="No examinations in this view"
            description="Published scholarship exams matching this filter will appear here automatically."
          />
        </Card>
      ) : (
        <div className="space-y-5">
          <div className="grid md:grid-cols-2 gap-4">
            {paginated.items.map((exam) => (
            <Card key={exam.id} className="p-5 flex flex-col justify-between gap-4 border-[#D3DEF0]">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <Badge variant="primary">{exam.categoryName}</Badge>
                    <Badge variant="neutral">{exam.difficultyLevel}</Badge>
                  </div>
                  <Badge
                    variant={
                      exam.actionState === 'TERMINATED'
                        ? 'error'
                        : exam.status === 'LIVE' || exam.status === 'RESULTS_PUBLISHED'
                          ? 'success'
                          : 'neutral'
                    }
                  >
                    {exam.actionState === 'TERMINATED'
                      ? 'TERMINATED'
                      : exam.status.replace(/_/g, ' ')}
                  </Badge>
                </div>

                <div>
                  <h2 className="text-base font-bold text-[#14254C]">{exam.title}</h2>
                  <p className="text-xs text-[#475569] line-clamp-2 mt-1">{exam.description}</p>
                </div>

                <div className="rounded-xl bg-[#F8FAFF] border border-[#D3DEF0] p-3 text-xs text-[#475569] space-y-1.5">
                  <p className="flex items-start gap-1.5">
                    <CalendarClock className="h-3.5 w-3.5 text-[#2455D6] mt-0.5 shrink-0" />
                    <span>
                      <strong className="text-[#14254C]">Reg. Start:</strong>{' '}
                      {exam.registrationOpenAt ? formatIST(exam.registrationOpenAt) : 'TBA'}
                    </span>
                  </p>
                  <p className="flex items-start gap-1.5">
                    <CalendarClock className="h-3.5 w-3.5 text-[#2455D6] mt-0.5 shrink-0" />
                    <span>
                      <strong className="text-[#14254C]">Reg. End:</strong>{' '}
                      {exam.registrationCloseAt ? formatIST(exam.registrationCloseAt) : 'TBA'}
                    </span>
                  </p>
                  <p className="flex items-start gap-1.5 pt-1 border-t border-[#D3DEF0]/70">
                    <Clock className="h-3.5 w-3.5 text-[#2455D6] mt-0.5 shrink-0" />
                    <span>
                      <strong className="text-[#14254C]">Exam:</strong>{' '}
                      {formatIST(exam.examStartAt)} • {exam.durationMinutes} min • {exam.totalQuestions} Questions • {exam.totalMarks} Marks
                    </span>
                  </p>
                </div>

                {exam.attempt && (
                  <div className="text-xs rounded-lg bg-slate-50 border px-3 py-2 flex items-center justify-between">
                    <span>
                      Status: <strong>{exam.attempt.status.replace(/_/g, ' ')}</strong>
                    </span>
                    <span className="font-semibold">
                      Warnings: {exam.attempt.warningCount}/{exam.attempt.maxWarnings}
                    </span>
                  </div>
                )}

                {exam.win && (
                  <div className="text-xs rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 font-semibold text-amber-900 flex items-center gap-1.5">
                    <Trophy className="h-3.5 w-3.5 text-amber-600" />
                    Rank #{exam.win.rankNumber} Winner — {formatINR(exam.win.amountInr)} ({exam.win.claimStatus.replace(/_/g, ' ')})
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#D3DEF0]/70">
                <Link href={`/student/scholarship-exams/${exam.id}`}>
                  <Button size="sm" variant="outline">View Details</Button>
                </Link>

                {exam.actionState === 'REGISTER' && (
                  <Button
                    size="sm"
                    loading={registerMut.isPending}
                    onClick={() => registerMut.mutate(exam.id)}
                  >
                    Register Now
                  </Button>
                )}
                {exam.actionState === 'START' && (
                  <Link href={`/student/scholarship-exams/${exam.id}/attempt`}>
                    <Button size="sm">Start Exam</Button>
                  </Link>
                )}
                {exam.actionState === 'RESUME' && (
                  <Link href={`/student/scholarship-exams/${exam.id}/attempt`}>
                    <Button size="sm">Resume Exam</Button>
                  </Link>
                )}
                {exam.actionState === 'VIEW_RESULT' && (
                  <Link href={`/student/scholarship-exams/${exam.id}/result`}>
                    <Button size="sm">View Result</Button>
                  </Link>
                )}
                {exam.actionState === 'REGISTERED' && (
                  <Badge variant="success">Registered • Starts Soon</Badge>
                )}
                {exam.actionState === 'ALREADY_ATTEMPTED' && (
                  <Badge variant="neutral">Already Attempted</Badge>
                )}
                {exam.actionState === 'TERMINATED' && (
                  <Link href={`/student/scholarship-exams/${exam.id}/result`}>
                    <Badge variant="error">Terminated (Under Review)</Badge>
                  </Link>
                )}
                {exam.actionState === 'REGISTRATION_CLOSED' && (
                  <Badge variant="neutral">Registration Closed</Badge>
                )}
                {exam.actionState === 'EXAM_ENDED' && (
                  <Badge variant="neutral">Exam Ended</Badge>
                )}
              </div>
            </Card>
          ))}
          </div>
          <PaginationBar
            page={paginated.page}
            totalPages={paginated.totalPages}
            totalItems={paginated.totalItems}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
