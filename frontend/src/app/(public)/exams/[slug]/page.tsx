'use client';

import { use } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  IndianRupee,
  Info,
  Landmark,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { discoveryService } from '@/services/discovery.service';
import { SaveBookmarkButton } from '@/components/shortlist/save-bookmark-button';

interface NamedEntity {
  id?: string;
  name?: string;
  shortName?: string | null;
  slug?: string;
  websiteUrl?: string | null;
}

function formatDateRange(
  start?: string | null,
  end?: string | null,
  isTentative?: boolean,
): string {
  if (!start) return isTentative ? 'Tentative (Date TBA)' : 'Date TBA';
  const fmt = (d: string) =>
    new Date(d).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    });
  const base = end ? `${fmt(start)} – ${fmt(end)}` : fmt(start);
  return isTentative ? `${base} (Tentative)` : base;
}

function formatINR(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export default function ExamDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);

  const detailQuery = useQuery({
    queryKey: ['public-examination-detail', slug],
    queryFn: () => discoveryService.getExaminationBySlug(slug),
  });

  if (detailQuery.isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <Link
          href="/exams"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Examinations
        </Link>
        <ErrorState
          title="Examination not found or unavailable"
          message="This examination may not be published yet or could not be loaded."
          onRetry={() => void detailQuery.refetch()}
        />
      </div>
    );
  }

  const exam = detailQuery.data as Record<string, unknown>;
  const name = String(exam.name ?? 'Examination');
  const shortName = exam.shortName ? String(exam.shortName) : null;
  const description = exam.description ? String(exam.description) : null;
  const scopeLevel = exam.scopeLevel ? String(exam.scopeLevel) : null;
  const officialUrl = exam.officialUrl ? String(exam.officialUrl) : null;
  const category = exam.category as NamedEntity | null;
  const authority = exam.authority as NamedEntity | null;
  const state = exam.state as NamedEntity | null;

  const sessions =
    (exam.sessions as Array<{
      id: string;
      sessionLabel: string;
      academicSession?: NamedEntity | null;
      schedules?: Array<{
        id: string;
        eventType: string;
        eventName: string;
        startDate?: string | null;
        endDate?: string | null;
        isTentative: boolean;
      }>;
      fees?: Array<{
        id: string;
        applicantCategoryLabel: string;
        amount: number | string;
        notes?: string | null;
      }>;
    }>) ?? [];

  const eligibilities =
    (exam.eligibilities as Array<{
      id: string;
      eligibilitySummary: string;
      minPercentage?: number | string | null;
      minAge?: number | null;
      maxAge?: number | null;
      entryQualificationLevel?: NamedEntity | null;
      requiredStream?: NamedEntity | null;
    }>) ?? [];

  const patterns =
    (exam.patterns as Array<{
      id: string;
      paperName: string;
      modeOfExam: string;
      durationMinutes?: number | null;
      totalMarks?: number | string | null;
      totalQuestions?: number | null;
      markingScheme?: string | null;
    }>) ?? [];

  const syllabi =
    (exam.syllabi as Array<{
      id: string;
      title: string;
      syllabusSummary?: string | null;
      officialDocumentUrl?: string | null;
      subject?: NamedEntity | null;
    }>) ?? [];

  const programmeMappings =
    (exam.programmeMappings as Array<{
      id: string;
      programme?: {
        id: string;
        code: string;
        slug?: string | null;
        name: string;
        educationLevel?: NamedEntity | null;
        stream?: NamedEntity | null;
      } | null;
    }>) ?? [];

  const institutionMappings =
    (exam.institutionMappings as Array<{
      id: string;
      institution?: {
        id: string;
        canonicalName: string;
        slug: string;
        state?: NamedEntity | null;
      } | null;
    }>) ?? [];

  const allSchedules = sessions.flatMap((s) =>
    (s.schedules ?? []).map((sch) => ({
      ...sch,
      sessionLabel: s.sessionLabel,
    })),
  );
  const allFees = sessions.flatMap((s) =>
    (s.fees ?? []).map((f) => ({ ...f, sessionLabel: s.sessionLabel })),
  );

  const sectionTabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'dates', label: `Important Dates (${allSchedules.length})` },
    { id: 'eligibility', label: 'Eligibility' },
    { id: 'fees', label: 'Application Fees' },
    { id: 'pattern', label: 'Pattern & Syllabus' },
    { id: 'programmes', label: `Programmes (${programmeMappings.length})` },
    {
      id: 'institutions',
      label: `Institutions (${institutionMappings.length})`,
    },
  ];

  return (
    <div className="edu-enhanced edu-page-enter min-h-screen bg-slate-50/60 pb-16">
      <div className="edu-hero-band">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-slate-500"
          >
            <Link href="/" className="hover:text-indigo-600">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/exams" className="hover:text-indigo-600">
              Examinations
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-slate-800">
              {shortName || name}
            </span>
          </nav>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Verified &amp; Published
                </Badge>
                {category?.name && (
                  <Badge variant="info">{category.name}</Badge>
                )}
                {scopeLevel && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    <Globe className="h-3.5 w-3.5 text-slate-500" />
                    {scopeLevel}
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {name}
                {shortName && shortName !== name && (
                  <span className="ml-2 text-lg font-medium text-slate-500">
                    ({shortName})
                  </span>
                )}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                {authority?.name && (
                  <span className="inline-flex items-center gap-1">
                    <Landmark className="h-4 w-4 text-slate-400" />
                    Conducted by {authority.name}
                  </span>
                )}
                {state?.name && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    {state.name}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SaveBookmarkButton
                entityType="EXAMINATION"
                entityId={String(exam.id)}
                label={shortName || name}
                variant="button"
                stopPropagation={false}
              />
              {officialUrl && (
                <a
                  href={officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button size="sm" className="gap-1.5">
                    Official Portal
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </a>
              )}
              <Link
                href={
                  exam.id
                    ? `/exam-calendar?examinationId=${encodeURIComponent(String(exam.id))}`
                    : '/exam-calendar'
                }
              >
                <Button variant="outline" size="sm" className="gap-1.5">
                  <Calendar className="h-4 w-4" />
                  Exam Calendar
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Section Anchor Tabs */}
      <div className="sticky top-[57px] z-20 border-b border-slate-200 bg-slate-50/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
          {sectionTabs.map((tab) => (
            <a
              key={tab.id}
              href={`#${tab.id}`}
              className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-white hover:text-indigo-700 hover:shadow-xs"
            >
              {tab.label}
            </a>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-6 grid max-w-7xl grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="space-y-6 lg:col-span-2">
          {/* Overview */}
          <section id="overview" className="scroll-mt-28">
            <Card className="p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <Info className="h-5 w-5 text-indigo-600" />
                Examination Overview
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                {description ??
                  `${name} is a verified ${scopeLevel?.toLowerCase() ?? ''} entrance examination conducted by ${authority?.name ?? 'the designated examination authority'}.`}
              </p>
            </Card>
          </section>

          {/* Important Dates */}
          <section id="dates" className="scroll-mt-28">
            <Card className="p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <Calendar className="h-5 w-5 text-indigo-600" />
                Important Dates &amp; Schedules
              </h2>
              {allSchedules.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  Official examination schedule dates have not been published
                  yet.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <th className="py-2 pr-4">Session</th>
                        <th className="py-2 pr-4">Event</th>
                        <th className="py-2 pr-4">Type</th>
                        <th className="py-2">Date / Window</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {allSchedules.map((sch) => (
                        <tr key={sch.id}>
                          <td className="py-2.5 pr-4 font-medium text-slate-700">
                            {sch.sessionLabel}
                          </td>
                          <td className="py-2.5 pr-4 font-medium text-slate-900">
                            {sch.eventName}
                          </td>
                          <td className="py-2.5 pr-4">
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                              {sch.eventType}
                            </span>
                          </td>
                          <td className="py-2.5 text-slate-700">
                            {formatDateRange(
                              sch.startDate,
                              sch.endDate,
                              sch.isTentative,
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </section>

          {/* Eligibility */}
          <section id="eligibility" className="scroll-mt-28">
            <Card className="p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <ShieldCheck className="h-5 w-5 text-indigo-600" />
                Eligibility Criteria
              </h2>
              {eligibilities.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  Official eligibility criteria have not been published yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {eligibilities.map((el) => (
                    <div
                      key={el.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700"
                    >
                      <p>{el.eligibilitySummary}</p>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
                        {el.entryQualificationLevel?.name && (
                          <span className="rounded bg-slate-100 px-2 py-0.5">
                            Qual: {el.entryQualificationLevel.name}
                          </span>
                        )}
                        {el.requiredStream?.name && (
                          <span className="rounded bg-indigo-50 px-2 py-0.5 text-indigo-700">
                            Stream: {el.requiredStream.name}
                          </span>
                        )}
                        {el.minPercentage && (
                          <span className="rounded bg-emerald-50 px-2 py-0.5 text-emerald-700">
                            Min. {el.minPercentage}%
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </section>

          {/* Application Fees */}
          <section id="fees" className="scroll-mt-28">
            <Card className="p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <IndianRupee className="h-5 w-5 text-indigo-600" />
                Application Fees
              </h2>
              {allFees.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  Application fee details have not been published yet.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <th className="py-2 pr-4">Session</th>
                        <th className="py-2 pr-4">Applicant Category</th>
                        <th className="py-2">Fee</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {allFees.map((f) => (
                        <tr key={f.id}>
                          <td className="py-2.5 pr-4 text-slate-600">
                            {f.sessionLabel}
                          </td>
                          <td className="py-2.5 pr-4 font-medium text-slate-900">
                            {f.applicantCategoryLabel}
                          </td>
                          <td className="py-2.5 font-semibold text-slate-900">
                            {formatINR(f.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </section>

          {/* Pattern & Syllabus */}
          <section id="pattern" className="scroll-mt-28">
            <Card className="p-6 space-y-4">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <FileText className="h-5 w-5 text-indigo-600" />
                Examination Pattern &amp; Syllabus
              </h2>
              {patterns.length === 0 && syllabi.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Pattern and syllabus details have not been published yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {patterns.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl border border-slate-200 p-4 text-sm"
                    >
                      <p className="font-semibold text-slate-900">
                        {p.paperName} ({p.modeOfExam})
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        {p.durationMinutes
                          ? `Duration: ${p.durationMinutes} mins`
                          : ''}
                        {p.totalQuestions
                          ? ` • Questions: ${p.totalQuestions}`
                          : ''}
                        {p.totalMarks ? ` • Marks: ${p.totalMarks}` : ''}
                      </p>
                      {p.markingScheme && (
                        <p className="mt-1 text-xs text-slate-500">
                          {p.markingScheme}
                        </p>
                      )}
                    </div>
                  ))}
                  {syllabi.map((sy) => (
                    <div
                      key={sy.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm"
                    >
                      <p className="font-semibold text-slate-900">{sy.title}</p>
                      {sy.syllabusSummary && (
                        <p className="mt-1 text-xs text-slate-600">
                          {sy.syllabusSummary}
                        </p>
                      )}
                      {sy.officialDocumentUrl && (
                        <a
                          href={sy.officialDocumentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                        >
                          Official Syllabus Document
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </section>

          {/* Accepted Programmes */}
          <section id="programmes" className="scroll-mt-28">
            <Card className="p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <GraduationCap className="h-5 w-5 text-indigo-600" />
                Relevant Programmes ({programmeMappings.length})
              </h2>
              {programmeMappings.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  No programmes have been mapped to this examination yet.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {programmeMappings.map((pm) => (
                    <div
                      key={pm.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {pm.programme?.name ?? 'Programme'}
                        </p>
                        <div className="mt-1 flex gap-2 text-xs text-slate-500">
                          {pm.programme?.educationLevel?.name && (
                            <span>{pm.programme.educationLevel.name}</span>
                          )}
                          {pm.programme?.stream?.name && (
                            <span>• {pm.programme.stream.name}</span>
                          )}
                        </div>
                      </div>
                      {pm.programme && (
                        <Link
                          href={`/courses/${encodeURIComponent(pm.programme.slug || pm.programme.code)}`}
                        >
                          <Button variant="outline" size="sm">
                            View Course
                          </Button>
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </section>

          {/* Participating Institutions */}
          <section id="institutions" className="scroll-mt-28">
            <Card className="p-6">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <Building2 className="h-5 w-5 text-indigo-600" />
                Participating Institutions ({institutionMappings.length})
              </h2>
              {institutionMappings.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  Participating institution mappings have not been published
                  yet.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {institutionMappings.map((im) => (
                    <div
                      key={im.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {im.institution?.canonicalName ?? 'Institution'}
                        </p>
                        {im.institution?.state?.name && (
                          <p className="text-xs text-slate-500">
                            {im.institution.state.name}
                          </p>
                        )}
                      </div>
                      {im.institution?.slug && (
                        <Link href={`/colleges/${im.institution.slug}`}>
                          <Button variant="outline" size="sm">
                            View College
                          </Button>
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </section>
        </div>

        {/* Sticky At a Glance Sidebar */}
        <aside className="space-y-4">
          <Card className="sticky top-28 space-y-3 p-5">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              At a Glance
            </h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Category</dt>
                <dd className="text-right font-medium text-slate-900">
                  {category?.name ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Scope</dt>
                <dd className="text-right font-medium text-slate-900">
                  {scopeLevel ?? '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Authority</dt>
                <dd className="text-right font-medium text-slate-900">
                  {authority?.shortName || authority?.name || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Sessions</dt>
                <dd className="text-right font-medium text-slate-900">
                  {sessions.length}
                </dd>
              </div>
            </dl>

            <Link href="/exams" className="block pt-2">
              <Button variant="outline" size="sm" className="w-full gap-1.5">
                <ArrowLeft className="h-4 w-4" />
                Back to Examinations
              </Button>
            </Link>
          </Card>
        </aside>
      </div>
    </div>
  );
}
