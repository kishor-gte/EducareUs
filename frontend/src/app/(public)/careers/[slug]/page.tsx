'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Building2,
  ExternalLink,
  FileCheck2,
  Route,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { CareerAssistantPanel } from '@/components/careers/career-assistant-panel';
import {
  AiDisclaimerBanner,
  SourceTrustBadge,
} from '@/components/careers/career-badges';
import { CareerRoadmapViewer } from '@/components/careers/career-roadmap-viewer';
import { CounselorGuidanceModal } from '@/components/careers/counselor-guidance-modal';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { useAuth } from '@/providers/auth-provider';
import { careersService } from '@/services/careers.service';

export default function CareerDetailPage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const slug = decodeURIComponent(params.slug);
  const titleHint = searchParams.get('title') ?? undefined;

  const { isAuthenticated, user } = useAuth();
  const queryClient = useQueryClient();
  const isStudent = isAuthenticated && user?.role?.toUpperCase() === 'STUDENT';

  const [showRoadmap, setShowRoadmap] = useState(false);
  const [showAiChat, setShowAiChat] = useState(false);
  const [counselorOpen, setCounselorOpen] = useState(false);

  const detailQuery = useQuery({
    queryKey: ['career-detail', slug, titleHint],
    queryFn: () => careersService.getCareerBySlug(slug, titleHint),
  });

  const savedQuery = useQuery({
    queryKey: ['student-saved-careers'],
    queryFn: () => careersService.listSavedCareers(),
    enabled: isStudent,
  });

  const isSaved = (savedQuery.data ?? []).some((s) => s.careerSlug === slug);

  const toggleSaveMutation = useMutation({
    mutationFn: async (): Promise<unknown> => {
      if (isSaved) return careersService.unsaveCareer(slug);
      return careersService.saveCareer({
        careerSlug: slug,
        careerTitle: detailQuery.data?.career.title ?? slug,
        categoryName: detailQuery.data?.career.category?.name,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['student-saved-careers'],
      });
      toast.success(isSaved ? 'Removed from saved careers.' : 'Career saved!');
    },
    onError: () => toast.error('Sign in as a student to save careers.'),
  });

  if (detailQuery.isLoading) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 lg:px-8 py-8 space-y-5">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 lg:px-8 py-8">
        <ErrorState
          message="Unable to load career profile."
          onRetry={() => void detailQuery.refetch()}
        />
      </div>
    );
  }

  const data = detailQuery.data;
  const ai = data.aiExploratoryProfile;

  return (
    <div className="edu-enhanced edu-page-enter mx-auto max-w-[1440px] px-4 lg:px-8 py-6 space-y-6">
      <Link
        href="/careers"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Career Pathways
      </Link>

      {/* Header Card */}
      <Card className="p-6 sm:p-7 space-y-4 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/40">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2 flex-wrap">
              <SourceTrustBadge isVerifiedRecord={data.isVerifiedRecord} />
              {data.career.category?.name && (
                <span className="text-xs font-semibold text-slate-500">
                  {data.career.category.name}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              {data.career.title}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {data.career.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant={isSaved ? 'secondary' : 'outline'}
              onClick={() => toggleSaveMutation.mutate()}
              loading={toggleSaveMutation.isPending}
            >
              <Bookmark className="h-4 w-4" />
              {isSaved ? 'Saved' : 'Save Career'}
            </Button>
            <Button
              size="sm"
              onClick={() => setShowRoadmap((v) => !v)}
            >
              <Route className="h-4 w-4" />
              Generate My Roadmap
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowAiChat((v) => !v)}
            >
              Ask AI About Career
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setCounselorOpen(true)}
            >
              <UserCheck className="h-4 w-4" />
              Get Expert Guidance
            </Button>
          </div>
        </div>

        {data.isAiExploratory && (
          <AiDisclaimerBanner
            text={ai?.disclaimer}
            fallbackReason={data.aiMeta?.fallbackReason}
          />
        )}
      </Card>

      {showRoadmap && (
        <CareerRoadmapViewer
          initialSlug={slug}
          initialTitle={data.career.title}
        />
      )}

      {showAiChat && <CareerAssistantPanel careerSlug={slug} />}

      {/* Exploratory / Verified Structured Sections */}
      {ai && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card className="p-5 space-y-2.5">
            <h2 className="text-sm font-bold text-slate-900">
              Roles &amp; Responsibilities
            </h2>
            <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
              {ai.responsibilities.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </Card>

          <Card className="p-5 space-y-2.5">
            <h2 className="text-sm font-bold text-slate-900">
              Educational Requirements
            </h2>
            <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
              {ai.educationalRequirements.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </Card>

          <Card className="p-5 space-y-2.5">
            <h2 className="text-sm font-bold text-slate-900">
              Required Skills &amp; Certifications
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {ai.requiredSkills.map((s, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-medium"
                >
                  {s}
                </span>
              ))}
            </div>
            {ai.professionalCertifications.length > 0 && (
              <div className="pt-2">
                <p className="text-xs font-semibold text-slate-700 mb-1">
                  Certifications to Explore
                </p>
                <ul className="list-disc pl-4 space-y-0.5 text-xs text-slate-600">
                  {ai.professionalCertifications.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          <Card className="p-5 space-y-2.5">
            <h2 className="text-sm font-bold text-slate-900">
              Progression &amp; Alternative Careers
            </h2>
            <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
              {ai.careerProgression.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
            {ai.alternativeCareers.length > 0 && (
              <p className="text-xs text-slate-700 pt-1">
                <span className="font-semibold">Alternatives: </span>
                {ai.alternativeCareers.join(', ')}
              </p>
            )}
          </Card>
        </div>
      )}

      {/* Linked Verified Database Records */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-indigo-600" />
            Academic Programmes
          </h2>
          {data.relatedProgrammes.length === 0 ? (
            <Link
              href="/courses"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
            >
              Browse All Courses <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <ul className="space-y-2">
              {data.relatedProgrammes.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/courses/${encodeURIComponent(p.slug)}`}
                    className="text-xs font-semibold text-indigo-600 hover:underline block"
                  >
                    {p.name}
                  </Link>
                  <span className="text-[11px] text-slate-500">
                    {[p.educationLevel, p.stream].filter(Boolean).join(' • ')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <FileCheck2 className="h-4 w-4 text-emerald-600" />
            Entrance Examinations
          </h2>
          {data.relatedExaminations.length === 0 ? (
            <Link
              href="/exams"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
            >
              Browse All Exams <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <ul className="space-y-2">
              {data.relatedExaminations.map((ex) => (
                <li key={ex.id}>
                  <Link
                    href={`/exams/${encodeURIComponent(ex.slug)}`}
                    className="text-xs font-semibold text-indigo-600 hover:underline block"
                  >
                    {ex.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-teal-600" />
            Colleges &amp; Universities
          </h2>
          {data.relatedInstitutions.length === 0 ? (
            <Link
              href="/colleges"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
            >
              Explore Colleges <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <ul className="space-y-2">
              {data.relatedInstitutions.map((inst) => (
                <li key={inst.id}>
                  <Link
                    href={`/colleges/${encodeURIComponent(inst.slug)}`}
                    className="text-xs font-semibold text-indigo-600 hover:underline block"
                  >
                    {inst.canonicalName}
                  </Link>
                  {inst.state && (
                    <span className="text-[11px] text-slate-500">
                      {inst.state}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Official Portals */}
      <Card className="p-5 space-y-3">
        <h2 className="text-sm font-bold text-slate-900">
          Official Indian Reference Portals
        </h2>
        <div className="flex flex-wrap gap-3">
          {data.officialPortals.slice(0, 6).map((p) => (
            <a
              key={p.id}
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-xs font-medium text-indigo-700 hover:border-indigo-300"
            >
              {p.shortName}
              <ExternalLink className="h-3 w-3" />
            </a>
          ))}
        </div>
      </Card>

      <CounselorGuidanceModal
        open={counselorOpen}
        onClose={() => setCounselorOpen(false)}
        careerSlug={slug}
        careerTitle={data.career.title}
      />
    </div>
  );
}
