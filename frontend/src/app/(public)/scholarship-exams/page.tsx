'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Award, CalendarClock, Clock, Search, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import {
  formatINR,
  formatIST,
  scholarshipExamsService,
} from '@/services/scholarship-exams.service';

export default function PublicScholarshipExamsPage() {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');

  const categoriesQuery = useQuery({
    queryKey: ['public-scholarship-categories'],
    queryFn: () => scholarshipExamsService.listPublicCategories(),
  });

  const examsQuery = useQuery({
    queryKey: ['public-scholarship-exams', search, categoryId],
    queryFn: () =>
      scholarshipExamsService.listPublicExams({
        search: search.trim() || undefined,
        categoryId: categoryId || undefined,
        limit: 24,
      }),
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-amber-50/60 p-8 sm:p-10 space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 text-amber-900 px-3 py-1 text-xs font-bold">
          <Trophy className="h-3.5 w-3.5" />
          100% Free Registration • Real Monetary Scholarships
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
          Online Scholarship Examinations
        </h1>
        <p className="text-slate-600 max-w-2xl text-sm sm:text-base">
          Participate in verified online examinations across Mathematics, Science, Programming, Aptitude, Law, and General Knowledge to win Rank 1 and Rank 2 cash scholarships.
        </p>
      </div>

      <Card className="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search scholarship examinations..."
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <Select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="sm:w-64"
          >
            <option value="">All Categories</option>
            {(categoriesQuery.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </div>
      </Card>

      {examsQuery.isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-64 rounded-2xl" />)}
        </div>
      ) : examsQuery.isError ? (
        <ErrorState message="Unable to load scholarship examinations." onRetry={() => void examsQuery.refetch()} />
      ) : (examsQuery.data?.items.length ?? 0) === 0 ? (
        <EmptyState
          title="No scholarship exams published right now"
          description="Check back soon for upcoming free online scholarship competitions."
        />
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {examsQuery.data!.items.map((exam) => (
            <Card key={exam.id} className="p-5 flex flex-col justify-between gap-4 hover:shadow-md transition">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="primary">{exam.category.name}</Badge>
                  <Badge variant={exam.status === 'LIVE' || exam.status === 'REGISTRATION_OPEN' ? 'success' : 'neutral'}>
                    {exam.status.replace(/_/g, ' ')}
                  </Badge>
                </div>
                <h2 className="text-lg font-bold text-slate-900 line-clamp-2">{exam.title}</h2>
                <p className="text-xs text-slate-600 line-clamp-2">{exam.description}</p>
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-amber-900 flex items-center gap-1.5">
                    <Award className="h-4 w-4 text-amber-600" />
                    Prize Pool
                  </span>
                  <span className="text-base font-extrabold text-amber-950">
                    {formatINR(exam.totalPrizePoolInr)}
                  </span>
                </div>
                <div className="space-y-1 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" /> {formatIST(exam.examStartAt)}</p>
                  <p className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {exam.durationMinutes} min • {exam.totalQuestions} Questions • {exam.totalMarks} Marks</p>
                </div>
              </div>
              <Link href={`/scholarship-exams/${exam.slug}`} className="block">
                <Button className="w-full" size="sm">View Details & Register</Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
