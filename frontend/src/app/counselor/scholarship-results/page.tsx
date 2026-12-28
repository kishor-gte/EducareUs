'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  CalendarClock,
  ChevronRight,
  Search,
  Trophy,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { PaginationBar } from '@/components/ui/pagination';
import { Select } from '@/components/ui/select';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import {
  type ScholarshipExamStatus,
  formatIST,
  scholarshipExamsService,
} from '@/services/scholarship-exams.service';

const STATUS_OPTIONS: ScholarshipExamStatus[] = [
  'DRAFT',
  'PUBLISHED',
  'REGISTRATION_OPEN',
  'UPCOMING',
  'LIVE',
  'COMPLETED',
  'UNDER_EVALUATION',
  'RESULTS_PUBLISHED',
];

export default function CounselorScholarshipResultsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const examsQuery = useQuery({
    queryKey: ['counselor-scholarship-results-exams', search, status, page],
    queryFn: () =>
      scholarshipExamsService.listAdminExams({
        search: search.trim() || undefined,
        status: status || undefined,
        page,
        limit: 10,
      }),
    refetchInterval: 30_000,
  });

  const exams = examsQuery.data?.items ?? [];
  const total = examsQuery.data?.meta.total ?? 0;
  const totalPages = examsQuery.data?.meta.totalPages ?? 1;

  return (
    <div className="w-full min-w-0 space-y-5">
      <div className="rounded-2xl border border-[#E7D5B3] bg-white px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#102445] flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#B98B42]" />
            Scholarship Results
          </h1>
          <p className="text-sm text-[#526174]">
            Select an examination to view all student results sorted by score.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          loading={examsQuery.isFetching}
          onClick={() => void examsQuery.refetch()}
        >
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[#526174] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search scholarship exam by title..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#E7D5B3] bg-white text-sm text-[#102438] placeholder:text-[#526174] focus:outline-none focus:ring-2 focus:ring-[#2851BD]/25 focus:border-[#2851BD]"
          />
        </div>
        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="sm:w-52"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </option>
          ))}
        </Select>
      </Card>

      {examsQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
      ) : examsQuery.isError ? (
        <ErrorState
          message="Unable to load scholarship exams."
          onRetry={() => void examsQuery.refetch()}
        />
      ) : exams.length === 0 ? (
        <Card className="p-10">
          <EmptyState
            title="No scholarship exams found"
            description="Scholarship examinations and their student results will appear here."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {exams.map((exam) => (
            <Card
              key={exam.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#2851BD]/40 transition-colors"
            >
              <Link
                href={`/counselor/scholarship-results/${exam.id}`}
                className="flex-1 min-w-0 space-y-2 group"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="primary">{exam.category.name}</Badge>
                  <Badge variant="neutral">{exam.difficultyLevel}</Badge>
                  <Badge
                    variant={
                      exam.status === 'RESULTS_PUBLISHED' || exam.status === 'LIVE'
                        ? 'success'
                        : 'neutral'
                    }
                  >
                    {exam.status.replace(/_/g, ' ')}
                  </Badge>
                </div>
                <h2 className="text-base font-bold text-[#102445] group-hover:text-[#2851BD] transition truncate">
                  {exam.title}
                </h2>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#526174]">
                  <span className="flex items-center gap-1">
                    <CalendarClock className="h-3.5 w-3.5 text-[#2851BD]" />
                    {formatIST(exam.examStartAt)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-[#B98B42]" />
                    {exam._count?.attempts ?? 0} Attempts •{' '}
                    {exam._count?.questions ?? exam.totalQuestions} Questions
                  </span>
                </div>
              </Link>

              <Link href={`/counselor/scholarship-results/${exam.id}`} className="shrink-0">
                <Button size="sm">
                  View All Results
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </Link>
            </Card>
          ))}

          {totalPages > 1 && (
            <PaginationBar
              page={page}
              totalPages={totalPages}
              totalItems={total}
              onPageChange={setPage}
            />
          )}
        </div>
      )}
    </div>
  );
}
