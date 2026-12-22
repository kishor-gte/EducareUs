'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Bookmark,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  List,
  Sparkles,
  X,
} from 'lucide-react';
import { useShortlistSummary } from '@/hooks/use-shortlist';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import {
  discoveryService,
  type PublicExamCalendarEvent,
} from '@/services/discovery.service';

const EVENT_TYPE_BADGES: Record<
  string,
  { label: string; color: string; pill: string }
> = {
  REGISTRATION: {
    label: 'Registration',
    color: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    pill: 'bg-indigo-600',
  },
  APPLICATION_DEADLINE: {
    label: 'Application Deadline',
    color: 'bg-rose-100 text-rose-800 border-rose-200',
    pill: 'bg-rose-600',
  },
  EXAMINATION: {
    label: 'Examination',
    color: 'bg-purple-100 text-purple-800 border-purple-200',
    pill: 'bg-purple-600',
  },
  EXAM_DATE: {
    label: 'Examination',
    color: 'bg-purple-100 text-purple-800 border-purple-200',
    pill: 'bg-purple-600',
  },
  ADMIT_CARD: {
    label: 'Admit Card',
    color: 'bg-amber-100 text-amber-800 border-amber-200',
    pill: 'bg-amber-500',
  },
  RESULT: {
    label: 'Result',
    color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    pill: 'bg-emerald-600',
  },
  COUNSELLING: {
    label: 'Counselling',
    color: 'bg-sky-100 text-sky-800 border-sky-200',
    pill: 'bg-sky-600',
  },
};

function getEventStyle(eventType: string) {
  return (
    EVENT_TYPE_BADGES[eventType] ?? {
      label: eventType,
      color: 'bg-slate-100 text-slate-800 border-slate-200',
      pill: 'bg-slate-600',
    }
  );
}

function formatISTDate(iso?: string | null): string {
  if (!iso) return 'To Be Announced';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

function toISTDateKey(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(iso));
  return parts;
}

export function ExamCalendarClient() {
  const searchParams = useSearchParams();
  const now = useMemo(() => new Date(), []);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth()); // 0-indexed
  const [viewMode, setViewMode] = useState<'month' | 'agenda'>('month');
  const [eventType, setEventType] = useState(
    () => searchParams.get('eventType') ?? '',
  );
  const [categoryId, setCategoryId] = useState(
    () => searchParams.get('categoryId') ?? '',
  );
  const [examinationId, setExaminationId] = useState(
    () => searchParams.get('examinationId') ?? '',
  );
  const [savedOnly, setSavedOnly] = useState(false);
  const [selectedEvent, setSelectedEvent] =
    useState<PublicExamCalendarEvent | null>(null);
  const { isStudent, data: shortlistSummary } = useShortlistSummary();
  const savedExamIds = useMemo(
    () => shortlistSummary?.savedExamIds ?? [],
    [shortlistSummary?.savedExamIds],
  );

  const monthParam = `${year}-${String(month + 1).padStart(2, '0')}`;

  const filtersQuery = useQuery({
    queryKey: ['public-filters'],
    queryFn: () => discoveryService.getFilterOptions(),
    staleTime: 5 * 60 * 1000,
  });

  const examsListQuery = useQuery({
    queryKey: ['public-examinations-all'],
    queryFn: () => discoveryService.listExaminations({ limit: 100 }),
    staleTime: 5 * 60 * 1000,
  });

  const calendarQuery = useQuery({
    queryKey: [
      'public-exam-calendar',
      monthParam,
      eventType,
      categoryId,
      examinationId,
      viewMode,
      savedOnly,
      savedOnly ? savedExamIds.join(',') : '',
    ],
    queryFn: () =>
      discoveryService.listExamCalendar({
        month: viewMode === 'month' ? monthParam : undefined,
        eventType: eventType || undefined,
        categoryId: categoryId || undefined,
        examinationId: examinationId || undefined,
        examinationIds: savedOnly ? savedExamIds.join(',') : undefined,
      }),
  });

  const events = useMemo(
    () => calendarQuery.data ?? [],
    [calendarQuery.data],
  );

  const datedEvents = useMemo(
    () => events.filter((e) => Boolean(e.startDate)),
    [events],
  );
  const tbaEvents = useMemo(
    () => events.filter((e) => !e.startDate),
    [events],
  );

  const eventsByDay = useMemo(() => {
    const map = new Map<string, PublicExamCalendarEvent[]>();
    datedEvents.forEach((ev) => {
      if (!ev.startDate) return;
      const key = toISTDateKey(ev.startDate);
      const list = map.get(key) ?? [];
      list.push(ev);
      map.set(key, list);
    });
    return map;
  }, [datedEvents]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay(); // 0=Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ day: number | null; dateKey: string | null }> = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ day: null, dateKey: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, dateKey });
    }
    return cells;
  }, [year, month]);

  const goPrevMonth = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const today = new Date();
    setYear(today.getFullYear());
    setMonth(today.getMonth());
  };

  const monthLabel = new Date(year, month, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="edu-enhanced edu-page-enter min-h-screen bg-slate-50/60 pb-16">
      {/* Premium Header */}
      <div className="edu-hero-band">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50/90 px-3 py-1 text-[11px] font-semibold text-indigo-700">
                <Sparkles className="h-3.5 w-3.5" />
                IST (Asia/Kolkata) Verified Schedules
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Examination <span className="text-[var(--color-primary)]">Calendar</span>
              </h1>
              <p className="max-w-2xl text-sm text-slate-600 leading-relaxed">
                Track verified registration windows, examination dates, admit
                card releases, and result announcements across India.
              </p>
            </div>

            <Link href="/exams">
              <Button variant="outline" size="sm">
                Explore All Examinations
              </Button>
            </Link>
          </div>

          {/* Controls Bar */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={goPrevMonth}
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="min-w-36 text-center text-sm font-semibold text-slate-900">
                {monthLabel}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={goNextMonth}
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={goToday}
              >
                Today
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto max-w-full">
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                aria-label="Filter by event type"
                className="edu-select h-9 w-full sm:w-auto max-w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-700"
              >
                <option value="">All Event Types</option>
                <option value="REGISTRATION">Registration</option>
                <option value="APPLICATION_DEADLINE">Application Deadline</option>
                <option value="ADMIT_CARD">Admit Card</option>
                <option value="EXAMINATION">Examination</option>
                <option value="RESULT">Result</option>
                <option value="COUNSELLING">Counselling</option>
              </select>

              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                aria-label="Filter by exam category"
                className="edu-select h-9 w-full sm:w-auto max-w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-700"
              >
                <option value="">All Categories</option>
                {filtersQuery.data?.examinationCategories?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={examinationId}
                onChange={(e) => setExaminationId(e.target.value)}
                aria-label="Filter by examination"
                className="edu-select h-9 w-full sm:w-auto sm:max-w-52 max-w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-700"
              >
                <option value="">All Examinations</option>
                {examsListQuery.data?.items.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.shortName || ex.name}
                  </option>
                ))}
              </select>

              {isStudent && (
                <button
                  type="button"
                  onClick={() => setSavedOnly((v) => !v)}
                  aria-pressed={savedOnly}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    savedOnly
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50'
                  }`}
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${savedOnly ? 'fill-current' : ''}`}
                  />
                  Saved Exams Only ({savedExamIds.length})
                </button>
              )}

              {(eventType || categoryId || examinationId || savedOnly) && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEventType('');
                    setCategoryId('');
                    setExaminationId('');
                    setSavedOnly(false);
                  }}
                >
                  Reset
                </Button>
              )}

              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('month')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                    viewMode === 'month'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  <CalendarIcon className="h-3.5 w-3.5" />
                  Month
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('agenda')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                    viewMode === 'agenda'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                  Agenda
                </button>
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-600">
            {Object.entries(EVENT_TYPE_BADGES)
              .filter(([k]) => k !== 'EXAM_DATE')
              .map(([k, v]) => (
              <span key={k} className="inline-flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${v.pill}`} />
                {v.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        {calendarQuery.isLoading && <Skeleton className="h-96 w-full rounded-2xl" />}

        {calendarQuery.isError && !calendarQuery.isLoading && (
          <ErrorState
            title="Unable to load examination calendar"
            message="Please try again."
            onRetry={() => void calendarQuery.refetch()}
          />
        )}

        {!calendarQuery.isLoading &&
          !calendarQuery.isError &&
          viewMode === 'month' && (
            <Card className="overflow-hidden">
              <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="py-2.5">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
                {calendarDays.map((cell, idx) => {
                  const dayEvents = cell.dateKey
                    ? (eventsByDay.get(cell.dateKey) ?? [])
                    : [];
                  return (
                    <div
                      key={idx}
                      className={`min-h-24 p-1.5 sm:min-h-28 sm:p-2 ${
                        cell.day ? 'bg-white' : 'bg-slate-50/50'
                      }`}
                    >
                      {cell.day && (
                        <div className="text-xs font-semibold text-slate-700">
                          {cell.day}
                        </div>
                      )}
                      <div className="mt-1 space-y-1">
                        {dayEvents.map((ev) => {
                          const st = getEventStyle(ev.eventType);
                          return (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => setSelectedEvent(ev)}
                              className={`block w-full truncate rounded border px-1.5 py-0.5 text-left text-[11px] font-medium ${st.color}`}
                            >
                              {ev.examSession.examination.shortName ||
                                ev.examSession.examination.name}
                              : {ev.eventName}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

        {!calendarQuery.isLoading &&
          !calendarQuery.isError &&
          viewMode === 'agenda' && (
            <Card className="p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Upcoming &amp; Scheduled Events ({datedEvents.length})
              </h2>
              {datedEvents.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  No dated examination events match the selected filters.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {datedEvents.map((ev) => {
                    const st = getEventStyle(ev.eventType);
                    return (
                      <div
                        key={ev.id}
                        className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded border px-2 py-0.5 text-xs font-medium ${st.color}`}
                            >
                              {st.label}
                            </span>
                            {ev.isTentative && (
                              <Badge variant="warning">Tentative</Badge>
                            )}
                            <span className="text-xs font-medium text-slate-500">
                              {formatISTDate(ev.startDate)}
                              {ev.endDate
                                ? ` – ${formatISTDate(ev.endDate)}`
                                : ''}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm font-semibold text-slate-900">
                            {ev.examSession.examination.name} — {ev.eventName}
                          </p>
                          <p className="text-xs text-slate-500">
                            Session: {ev.examSession.sessionLabel}
                          </p>
                        </div>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedEvent(ev)}
                        >
                          View Event
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          )}

        {tbaEvents.length > 0 && (
          <Card className="p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Events With Dates To Be Announced ({tbaEvents.length})
            </h2>
            <div className="mt-3 space-y-2">
              {tbaEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-sm"
                >
                  <span>
                    <strong className="text-slate-900">
                      {ev.examSession.examination.shortName ||
                        ev.examSession.examination.name}
                    </strong>{' '}
                    — {ev.eventName} ({ev.examSession.sessionLabel})
                  </span>
                  <Badge variant="info">Date TBA</Badge>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      {/* Event Detail Modal */}
      {selectedEvent && (
        <div className="edu-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/45"
            onClick={() => setSelectedEvent(null)}
          />
          <Card className="edu-modal-panel relative z-10 w-full max-w-md space-y-4 p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <Badge variant="info">
                  {getEventStyle(selectedEvent.eventType).label}
                </Badge>
                <h3 className="mt-2 text-lg font-semibold text-slate-900">
                  {selectedEvent.examSession.examination.name}
                </h3>
                <p className="text-sm text-slate-600">
                  {selectedEvent.eventName} (
                  {selectedEvent.examSession.sessionLabel})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="space-y-2 border-y border-slate-100 py-3 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Date (IST)</dt>
                <dd className="font-medium text-slate-900">
                  {formatISTDate(selectedEvent.startDate)}
                  {selectedEvent.endDate
                    ? ` – ${formatISTDate(selectedEvent.endDate)}`
                    : ''}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Schedule Status</dt>
                <dd className="font-medium text-slate-900">
                  {selectedEvent.isTentative ? 'Tentative' : 'Confirmed'}
                </dd>
              </div>
              {selectedEvent.examSession.examination.authority?.name && (
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Authority</dt>
                  <dd className="text-right font-medium text-slate-900">
                    {selectedEvent.examSession.examination.authority.name}
                  </dd>
                </div>
              )}
            </dl>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {selectedEvent.examSession.examination.officialUrl && (
                <a
                  href={selectedEvent.examSession.examination.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="outline" size="sm" className="gap-1">
                    Official Site
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </a>
              )}
              <Link
                href={`/exams/${encodeURIComponent(selectedEvent.examSession.examination.slug || selectedEvent.examSession.examination.code)}`}
              >
                <Button size="sm">View Examination</Button>
              </Link>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
