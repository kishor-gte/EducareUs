'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Building2,
  CheckCircle2,
  Circle,
  ClipboardList,
  Compass,
  FileCheck2,
  GitCompare,
  GraduationCap,
  Landmark,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  User,
  UserCheck,
} from 'lucide-react';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { useShortlistSummary } from '@/hooks/use-shortlist';
import { useAuth } from '@/providers/auth-provider';
import { MODE_LABEL } from '@/providers/comparison-provider';
import { comparisonService } from '@/services/comparison.service';
import { discoveryService } from '@/services/discovery.service';
import { studentService } from '@/services/student.service';

const SECTION_META: Record<
  string,
  { label: string; step: number; hint: string }
> = {
  account_verification: {
    label: 'Account Verification',
    step: 1,
    hint: 'Mobile & email verified',
  },
  basic_info: {
    label: 'Basic Information',
    step: 1,
    hint: 'Personal details & language',
  },
  location: {
    label: 'Location & Domicile',
    step: 2,
    hint: 'State, district & domicile',
  },
  current_education: {
    label: 'Current Education',
    step: 3,
    hint: 'Current level & institution',
  },
  academic_history: {
    label: 'Academic History',
    step: 4,
    hint: 'Past qualifications & marks',
  },
  examination_records: {
    label: 'Examination Records',
    step: 5,
    hint: 'Entrance exams & participation',
  },
  education_preferences: {
    label: 'Education Preferences',
    step: 6,
    hint: 'Streams, budget & goals',
  },
};

export default function StudentDashboardPage() {
  const { user } = useAuth();

  const completionQuery = useQuery({
    queryKey: ['student-completion'],
    queryFn: () => studentService.getProfileCompletion(),
  });

  const draftQuery = useQuery({
    queryKey: ['student-profile-draft'],
    queryFn: () => studentService.getProfileDraft(),
  });

  const educationQuery = useQuery({
    queryKey: ['student-education'],
    queryFn: () => studentService.listEducation(),
  });

  const examsQuery = useQuery({
    queryKey: ['student-examinations'],
    queryFn: () => studentService.listExaminations(),
  });

  const prefsQuery = useQuery({
    queryKey: ['student-preferences'],
    queryFn: () => studentService.getPreferences(),
  });

  const institutionsPreviewQuery = useQuery({
    queryKey: ['dashboard-institutions-preview'],
    queryFn: () => discoveryService.listInstitutions({ limit: 2, page: 1 }),
  });

  const universitiesPreviewQuery = useQuery({
    queryKey: ['dashboard-universities-preview'],
    queryFn: () => discoveryService.listUniversities(),
  });

  const programmesPreviewQuery = useQuery({
    queryKey: ['dashboard-programmes-preview'],
    queryFn: () => discoveryService.listProgrammes({}),
  });

  const examsPublicPreviewQuery = useQuery({
    queryKey: ['dashboard-exams-preview'],
    queryFn: () => discoveryService.listExaminations({}),
  });

  const counselorQuery = useQuery({
    queryKey: ['student-assigned-counselor'],
    queryFn: () => studentService.getAssignedCounselor(),
  });

  const admissionsPreviewQuery = useQuery({
    queryKey: ['dashboard-admissions-preview'],
    queryFn: () => discoveryService.listAdmissions({ limit: 1 }),
  });

  const cutoffsPreviewQuery = useQuery({
    queryKey: ['dashboard-cutoffs-preview'],
    queryFn: () => discoveryService.listCutoffs({ limit: 1 }),
  });

  const shortlistSummaryQuery = useShortlistSummary();

  const savedComparisonsCountQuery = useQuery({
    queryKey: ['student-comparisons-count'],
    queryFn: () => comparisonService.getSavedCount(),
  });

  const savedComparisonsPreviewQuery = useQuery({
    queryKey: ['student-comparisons'],
    queryFn: () => comparisonService.listSaved(),
  });

  if (completionQuery.isLoading) {
    return (
      <div className="w-full max-w-[1440px] space-y-6">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Skeleton className="h-36 rounded-2xl" />
          <Skeleton className="h-36 rounded-2xl" />
          <Skeleton className="h-36 rounded-2xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Skeleton className="h-72 lg:col-span-7 rounded-2xl" />
          <Skeleton className="h-72 lg:col-span-5 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (completionQuery.isError) {
    return (
      <ErrorState
        message="Unable to load your student dashboard."
        onRetry={() => void completionQuery.refetch()}
      />
    );
  }

  const completion = completionQuery.data;
  const percentage = completion?.completionPercentage ?? 0;
  const isComplete = percentage === 100;
  const completedSections = completion?.completedSections ?? [];
  const pendingSections = completion?.pendingSections ?? [];
  const totalSections = completedSections.length + pendingSections.length;

  const educationCount = educationQuery.data?.length ?? 0;
  const examCount = examsQuery.data?.length ?? 0;
  const prefs = prefsQuery.data;
  const draft = draftQuery.data;
  const draftData = (draft?.data ?? {}) as Record<string, unknown>;
  const examParticipation = draftData.examParticipation as string | undefined;
  const noExamsOptOut =
    Boolean(draft?.noEntranceExamsYet) || examParticipation === 'NO';
  const preparingForExam = examParticipation === 'PREPARING';
  const noPrevAcademics = Boolean(draft?.noPreviousAcademicRecords);

  const ringRadius = 34;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (percentage / 100) * ringCircumference;

  const miniRadius = 20;
  const miniCircumference = 2 * Math.PI * miniRadius;
  const miniOffset =
    miniCircumference - (percentage / 100) * miniCircumference;

  return (
    <div className="w-full max-w-[1440px] space-y-6">
      {/* 1. Personalised Welcome Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-6 sm:p-7 text-white shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-28 -bottom-20 h-52 w-52 rounded-full bg-violet-400/20 blur-2xl"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-white/15 text-white border border-white/20">
                {user?.mobileVerified ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                )}
                {user?.mobileVerified
                  ? 'Verified Account'
                  : 'Verification Pending'}
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-950/35 text-indigo-100 border border-white/10">
                {isComplete
                  ? 'Profile 100% Ready'
                  : `${pendingSections.length} Section(s) Pending`}
              </span>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                Welcome back, {user?.profile?.fullName ?? 'Student'}
              </h2>
              <p className="mt-1 text-sm text-indigo-100/90 leading-relaxed">
                {isComplete
                  ? 'Your student profile is complete. Explore verified institutions, courses, and entrance pathways tailored to your goals.'
                  : (completion?.recommendedNextAction ??
                    'Complete your 7-step academic profile to unlock personalised college and pathway guidance.')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/student/profile"
                className="inline-flex items-center gap-2 h-10 px-4 text-sm font-semibold rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 shadow-xs transition-all"
              >
                {isComplete ? 'View / Edit Profile' : 'Complete Profile'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/colleges"
                className="inline-flex items-center gap-1.5 h-10 px-4 text-sm font-medium rounded-xl bg-white/10 text-white hover:bg-white/20 border border-white/20 transition-colors"
              >
                Explore Colleges
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right Frosted Progress Widget */}
          <div className="flex items-center gap-4 rounded-2xl bg-white/12 backdrop-blur-sm border border-white/20 px-5 py-4 shrink-0 self-start lg:self-center">
            <div className="relative h-20 w-20 flex items-center justify-center">
              <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                <circle
                  cx="40"
                  cy="40"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="7"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={ringRadius}
                  fill="none"
                  stroke={isComplete ? '#34D399' : '#FFFFFF'}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <span className="absolute text-base font-bold text-white">
                {percentage}%
              </span>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-indigo-100">
                Profile Readiness
              </p>
              <p className="text-base font-semibold text-white">
                {completion?.completionStatus ?? 'INCOMPLETE'}
              </p>
              <p className="text-xs text-indigo-100/90">
                {completedSections.length} of {totalSections || 7} sections
                complete
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Assigned Counselor Card (Permanent 1-to-1 Match) */}
      <section className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Your Assigned Counselor
                </h3>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Dedicated Match
                </span>
              </div>
              {counselorQuery.isLoading ? (
                <p className="mt-1 text-xs text-slate-500">
                  Loading your assigned counselor...
                </p>
              ) : counselorQuery.data ? (
                <div className="mt-1 space-y-1">
                  <p className="text-base font-bold text-slate-900">
                    {counselorQuery.data.fullName}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    {counselorQuery.data.email && (
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-indigo-600" />
                        {counselorQuery.data.email}
                      </span>
                    )}
                    {counselorQuery.data.mobileNumber && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-indigo-600" />
                        {counselorQuery.data.mobileNumber}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <p className="mt-1 text-xs text-slate-500">
                  No active counselor is available right now. Please check back
                  soon.
                </p>
              )}
            </div>
          </div>

          {counselorQuery.data && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs text-slate-500 max-w-xs">
                This counselor is permanently assigned to your account for
                personalised guidance.
              </p>
              <Link
                href="/student/messages"
                aria-label="Message assigned counselor"
                className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors"
              >
                <MessageSquare className="h-4 w-4" />
                Message
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 2. Metric Cards Row */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Profile Completion Card */}
        <div className="group rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs hover:border-indigo-300 hover:shadow-sm transition-all min-w-0 overflow-hidden">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-indigo-600">
                <User className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Profile Completion</span>
              </span>
              <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
                <span className="text-2xl sm:text-3xl font-bold text-slate-900">
                  {percentage}%
                </span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    isComplete
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {completion?.completionStatus ?? 'INCOMPLETE'}
                </span>
              </div>
            </div>
            <div className="relative h-12 w-12 flex items-center justify-center shrink-0">
              <svg className="h-12 w-12 -rotate-90" viewBox="0 0 48 48">
                <circle
                  cx="24"
                  cy="24"
                  r={miniRadius}
                  fill="none"
                  stroke="#EEF2FF"
                  strokeWidth="5"
                />
                <circle
                  cx="24"
                  cy="24"
                  r={miniRadius}
                  fill="none"
                  stroke="#4F46E5"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={miniCircumference}
                  strokeDashoffset={miniOffset}
                />
              </svg>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {isComplete
              ? 'All required sections verified and saved.'
              : (completion?.recommendedNextAction ??
                'Finish pending profile sections.')}
          </p>
          <Link
            href="/student/profile"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            {isComplete ? 'Review profile details' : 'Continue profile setup'}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Academic History Card */}
        <div className="group rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs hover:border-sky-300 hover:shadow-sm transition-all">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-sky-700">
                <GraduationCap className="h-3.5 w-3.5" />
                Academic Records
              </span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-slate-900">
                  {educationCount}
                </span>
                {noPrevAcademics && educationCount === 0 && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700">
                    First Qualification
                  </span>
                )}
              </div>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600 border border-sky-100">
              <GraduationCap className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {educationCount > 0
              ? `${educationCount} qualification record(s) saved in your academic history.`
              : noPrevAcademics
                ? 'Marked as pursuing your first relevant qualification.'
                : 'Add Class 10, 12/PUC, diploma, or degree records.'}
          </p>
          <Link
            href="/student/profile?step=4"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-800"
          >
            Manage academic history
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Examination Records Card */}
        <div className="group rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs hover:border-emerald-300 hover:shadow-sm transition-all">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-700">
                <FileCheck2 className="h-3.5 w-3.5" />
                Examination Records
              </span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-slate-900">
                  {examCount}
                </span>
                {examCount === 0 && noExamsOptOut && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    Not Appeared
                  </span>
                )}
                {examCount === 0 && preparingForExam && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                    Preparing
                  </span>
                )}
              </div>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
              <FileCheck2 className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {examCount > 0
              ? `${examCount} entrance examination record(s) saved.`
              : noExamsOptOut
                ? 'Saved as not appeared for any entrance exam yet.'
                : preparingForExam
                  ? 'Marked as preparing for an upcoming entrance exam.'
                  : 'Add entrance exam attempts or update participation status.'}
          </p>
          <Link
            href="/student/profile?step=5"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            Manage exam records
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* 3. Main Bento Grid: Profile Readiness Checklist + Quick Actions & Preferences */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Profile Readiness Checklist */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-2xs flex flex-col justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Profile Checklist
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click any section to review or update your saved details.
                </p>
              </div>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  isComplete
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                }`}
              >
                {completedSections.length}/{totalSections || 7} Completed
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {completedSections.map((sec) => {
                const meta = SECTION_META[sec] ?? {
                  label: sec.replace(/_/g, ' '),
                  step: 1,
                  hint: 'Completed',
                };
                return (
                  <Link
                    key={sec}
                    href={`/student/profile?section=${sec}`}
                    className="group flex items-center justify-between gap-3 p-3 rounded-xl border border-emerald-200/70 bg-emerald-50/40 hover:bg-emerald-50 hover:border-emerald-300 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-600" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate capitalize">
                          {meta.label}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {meta.hint}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-emerald-600 opacity-60 group-hover:translate-x-0.5 group-hover:opacity-100 transition-all" />
                  </Link>
                );
              })}

              {pendingSections.map((sec) => {
                const meta = SECTION_META[sec] ?? {
                  label: sec.replace(/_/g, ' '),
                  step: 1,
                  hint: 'Pending',
                };
                return (
                  <Link
                    key={sec}
                    href={`/student/profile?section=${sec}`}
                    className="group flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-indigo-50/60 hover:border-indigo-300 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Circle className="h-4.5 w-4.5 shrink-0 text-amber-500" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate capitalize">
                          {meta.label}
                        </p>
                        <p className="text-[11px] text-amber-700 truncate">
                          Pending — Click to complete
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
                  </Link>
                );
              })}
            </div>
          </div>

          {isComplete && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200/80 px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs text-emerald-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  All mandatory profile sections are verified and up to date.
                </span>
              </div>
              <Link
                href="/student/profile?step=7"
                className="text-xs font-semibold text-emerald-700 hover:underline shrink-0"
              >
                View Summary
              </Link>
            </div>
          )}
        </div>

        {/* Quick Actions & Preferences Column */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Quick Actions */}
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs space-y-3.5">
            <h3 className="text-base font-semibold text-slate-900">
              Quick Actions
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                href="/student/profile?step=4"
                className="group p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-all flex items-start gap-3"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 group-hover:bg-sky-600 group-hover:text-white transition-colors">
                  <GraduationCap className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">
                    Add Academic Record
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Marks, CGPA &amp; board
                  </p>
                </div>
              </Link>

              <Link
                href="/student/profile?step=5"
                className="group p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-all flex items-start gap-3"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <FileCheck2 className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">
                    Add Exam Record
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    NEET, JEE, KCET &amp; more
                  </p>
                </div>
              </Link>

              <Link
                href="/student/profile?step=6"
                className="group p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-all flex items-start gap-3"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                  <SlidersHorizontal className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">
                    Update Preferences
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Courses, budget &amp; hostel
                  </p>
                </div>
              </Link>

              <Link
                href="/careers"
                className="group p-3.5 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-all flex items-start gap-3"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600 group-hover:bg-violet-600 group-hover:text-white transition-colors">
                  <Compass className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">
                    Career Pathways
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    AI guidance, roadmaps &amp; roles
                  </p>
                </div>
              </Link>
            </div>
          </div>

          {/* Education Preferences Summary */}
          <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs space-y-3 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Education Preferences
              </h3>
              <Link
                href="/student/profile?step=6"
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                Edit
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-700">
                <span className="text-slate-400">Course:</span>
                <span className="font-medium text-slate-900">
                  {String(
                    draftData.preferredCourse ??
                      prefs?.notes ??
                      'Not set',
                  )}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-700">
                <span className="text-slate-400">Admission Year:</span>
                <span className="font-medium text-slate-900">
                  {String(draftData.intendedAdmissionYear ?? 'Not set')}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-700">
                <span className="text-slate-400">Scholarship:</span>
                <span className="font-medium text-slate-900">
                  {prefs?.scholarshipInterest ? 'Interested' : 'Not set'}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-700">
                <span className="text-slate-400">Hostel:</span>
                <span className="font-medium text-slate-900">
                  {prefs?.hostelRequired ? 'Required' : 'No'}
                </span>
              </span>
              {prefs?.minAnnualBudget != null &&
                prefs?.maxAnnualBudget != null && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200/70 text-xs text-indigo-800 font-medium">
                    Budget: ₹
                    {Number(prefs.minAnnualBudget).toLocaleString('en-IN')} – ₹
                    {Number(prefs.maxAnnualBudget).toLocaleString('en-IN')}
                  </span>
                )}
            </div>
          </div>
        </div>
      </section>

      {/* 3b. My Shortlist Overview */}
      <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <Bookmark className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                My Shortlist
              </h3>
              <p className="text-xs text-slate-500">
                Your saved institutions, courses, exams, admissions, and cutoffs.
              </p>
            </div>
          </div>
          <Link
            href="/student/shortlist"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline shrink-0"
          >
            View All Saved Items
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            {
              label: 'Total Saved',
              value: shortlistSummaryQuery.data?.total ?? 0,
              href: '/student/shortlist',
            },
            {
              label: 'Colleges',
              value: shortlistSummaryQuery.data?.byType.INSTITUTION ?? 0,
              href: '/student/shortlist?entityType=INSTITUTION',
            },
            {
              label: 'Universities',
              value: shortlistSummaryQuery.data?.byType.UNIVERSITY ?? 0,
              href: '/student/shortlist?entityType=UNIVERSITY',
            },
            {
              label: 'Courses & Offerings',
              value:
                (shortlistSummaryQuery.data?.byType.PROGRAMME ?? 0) +
                (shortlistSummaryQuery.data?.byType.PROGRAMME_OFFERING ?? 0),
              href: '/student/shortlist?entityType=PROGRAMME',
            },
            {
              label: 'Examinations',
              value: shortlistSummaryQuery.data?.byType.EXAMINATION ?? 0,
              href: '/student/shortlist?entityType=EXAMINATION',
            },
            {
              label: 'Admissions & Cutoffs',
              value:
                (shortlistSummaryQuery.data?.byType.ADMISSION_CYCLE ?? 0) +
                (shortlistSummaryQuery.data?.byType.HISTORICAL_CUTOFF ?? 0),
              href: '/student/shortlist?entityType=ADMISSION_CYCLE',
            },
          ].map((stat) => (
            <Link
              key={stat.label}
              href={stat.href}
              className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 transition-colors hover:border-indigo-200 hover:bg-indigo-50/40"
            >
              <p className="text-lg font-bold text-slate-900 tabular-nums">
                {stat.value}
              </p>
              <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                {stat.label}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 3b. My Comparisons Summary */}
      <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
              <GitCompare className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-slate-900">
                  My Comparisons
                </h3>
                <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                  {savedComparisonsCountQuery.data?.total ?? 0} saved
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Compare colleges, universities, courses, or programme offerings
                side by side on fees, cutoffs, rankings, and placements.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/compare#saved-comparisons"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-indigo-600 hover:underline"
            >
              View Saved Comparisons
            </Link>
            <Link
              href="/compare"
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Start Comparison
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {savedComparisonsPreviewQuery.data &&
        savedComparisonsPreviewQuery.data.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {savedComparisonsPreviewQuery.data.slice(0, 3).map((saved) => (
              <Link
                key={saved.id}
                href={`/compare?savedId=${encodeURIComponent(saved.id)}`}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 transition-colors hover:border-indigo-200 hover:bg-indigo-50/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-slate-900">
                    {saved.name}
                  </p>
                  <span className="shrink-0 rounded-md bg-white border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                    {MODE_LABEL[saved.mode]}
                  </span>
                </div>
                <p className="mt-1 truncate text-[11px] text-slate-500">
                  {saved.items.map((it) => it.label).join(' • ')}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-3 text-xs text-slate-500">
            No saved comparison sets yet. Select any 2–4 colleges, universities,
            courses, or offerings to evaluate them side by side.
          </div>
        )}
      </section>

      {/* 4. Educational Discovery Hub */}
      <section className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Educational Discovery
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Jump directly to verified colleges, universities, programmes,
              entrance examinations, admissions, and historical cutoffs.
            </p>
          </div>
          <Link
            href="/colleges"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline shrink-0"
          >
            Browse full directory
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              title: 'Explore Colleges',
              href: '/colleges',
              count: institutionsPreviewQuery.data?.total ?? 0,
              label: 'Verified institutions',
              icon: Building2,
              accent: 'bg-indigo-50 text-indigo-600 border-indigo-100',
            },
            {
              title: 'Explore Universities',
              href: '/universities',
              count: universitiesPreviewQuery.data?.length ?? 0,
              label: 'Published universities',
              icon: Landmark,
              accent: 'bg-violet-50 text-violet-600 border-violet-100',
            },
            {
              title: 'Explore Courses',
              href: '/courses',
              count: programmesPreviewQuery.data?.length ?? 0,
              label: 'Active programmes',
              icon: BookOpen,
              accent: 'bg-sky-50 text-sky-600 border-sky-100',
            },
            {
              title: 'Explore Examinations',
              href: '/exams',
              count: examsPublicPreviewQuery.data?.total ?? 0,
              label: 'Published exams',
              icon: FileCheck2,
              accent: 'bg-emerald-50 text-emerald-600 border-emerald-100',
            },
            {
              title: 'Explore Admissions',
              href: '/admissions',
              count: admissionsPreviewQuery.data?.total ?? 0,
              label: 'Admission cycles',
              icon: ClipboardList,
              accent: 'bg-amber-50 text-amber-700 border-amber-100',
            },
            {
              title: 'Historical Cutoffs',
              href: '/cutoffs',
              count: cutoffsPreviewQuery.data?.total ?? 0,
              label: 'Closing ranks & trends',
              icon: TrendingUp,
              accent: 'bg-rose-50 text-rose-600 border-rose-100',
            },
            {
              title: 'Career Pathways',
              href: '/careers',
              count: 21,
              label: 'AI guidance & Indian streams',
              icon: Compass,
              accent: 'bg-teal-50 text-teal-600 border-teal-100',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-xl border border-slate-200/90 p-4 hover:border-indigo-300 hover:shadow-xs transition-all flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border ${item.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {item.count} {item.label}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        {(institutionsPreviewQuery.data?.items.length ?? 0) > 0 && (
          <div className="pt-2 border-t border-slate-100">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              Verified Institution Highlights
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {institutionsPreviewQuery.data?.items.map((inst) => (
                <Link
                  key={inst.id}
                  href={`/colleges/${inst.slug}`}
                  className="group flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-indigo-300 transition-all"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-indigo-700">
                      {inst.canonicalName}
                    </p>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      {[inst.district?.name, inst.state?.name]
                        .filter(Boolean)
                        .join(', ') || 'India'}
                      {inst.institutionType?.name
                        ? ` • ${inst.institutionType.name}`
                        : ''}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-indigo-600 shrink-0">
                    View →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
