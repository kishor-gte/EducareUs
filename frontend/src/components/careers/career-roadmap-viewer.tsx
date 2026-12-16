'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  ListChecks,
  Route,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  AiDisclaimerBanner,
  SourceTrustBadge,
} from '@/components/careers/career-badges';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/providers/auth-provider';
import {
  careersService,
  type CareerRoadmapData,
  type SavedRoadmapItem,
} from '@/services/careers.service';

const STAGE_OPTIONS = [
  'Class 10 / Secondary (SSLC)',
  'Class 12 / PUC (Science PCM)',
  'Class 12 / PUC (Science PCB)',
  'Class 12 / PUC (Commerce)',
  'Class 12 / PUC (Arts & Humanities)',
  'ITI / Vocational',
  'Polytechnic Diploma',
  'Undergraduate (UG)',
  'Postgraduate (PG)',
];

export function CareerRoadmapViewer({
  initialSlug = '',
  initialTitle = '',
  onActionPlanCreated,
  onDiscussCounselor,
}: {
  initialSlug?: string;
  initialTitle?: string;
  onActionPlanCreated?: () => void;
  onDiscussCounselor?: (roadmap: SavedRoadmapItem) => void;
}) {
  const { isAuthenticated, user } = useAuth();
  const queryClient = useQueryClient();
  const isStudent = isAuthenticated && user?.role?.toUpperCase() === 'STUDENT';

  const [careerTitleInput, setCareerTitleInput] = useState(
    initialTitle || 'Software Engineer',
  );
  const [currentStage, setCurrentStage] = useState(STAGE_OPTIONS[1]);
  const [activeRouteIdx, setActiveRouteIdx] = useState(0);
  const [activeRoadmap, setActiveRoadmap] = useState<{
    savedId?: string;
    careerSlug: string;
    careerTitle: string;
    data: CareerRoadmapData;
    fallbackReason?: string;
  } | null>(null);

  const savedRoadmapsQuery = useQuery({
    queryKey: ['student-career-roadmaps'],
    queryFn: () => careersService.listRoadmaps(),
    enabled: isStudent,
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      const title = careerTitleInput.trim();
      const slug =
        initialSlug && title.toLowerCase() === initialTitle.toLowerCase()
          ? initialSlug
          : title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/(^-|-$)/g, '');
      if (isStudent) {
        return careersService.generateAndSaveRoadmap({
          careerSlug: slug,
          careerTitle: title,
          currentStage,
          save: true,
        });
      }
      const pub = await careersService.getCareerRoadmapPublic(
        slug,
        currentStage,
      );
      return {
        roadmap: null,
        roadmapData: pub.roadmap,
        aiMeta: pub.aiMeta,
      };
    },
    onSuccess: (res) => {
      setActiveRouteIdx(0);
      setActiveRoadmap({
        savedId: res.roadmap?.id,
        careerSlug:
          res.roadmap?.careerSlug ??
          careerTitleInput
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-'),
        careerTitle: res.roadmapData.careerTitle,
        data: res.roadmapData,
        fallbackReason: res.aiMeta.fallbackReason,
      });
      if (isStudent) {
        void queryClient.invalidateQueries({
          queryKey: ['student-career-roadmaps'],
        });
        toast.success('Personalised roadmap generated and saved.');
      }
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : 'Unable to generate roadmap.',
      );
    },
  });

  const convertToActionPlanMutation = useMutation({
    mutationFn: async () => {
      if (!activeRoadmap) throw new Error('No roadmap selected');
      const route =
        activeRoadmap.data.routes[activeRouteIdx] ??
        activeRoadmap.data.routes[0];
      const tasks = (route?.stages ?? []).map((st) => ({
        title: `${st.phase}: ${st.title}`,
        category: st.phase.slice(0, 60),
        description: [
          st.description,
          st.exams.length > 0 ? `Exams: ${st.exams.join(', ')}` : '',
          st.skills.length > 0 ? `Skills: ${st.skills.join(', ')}` : '',
        ]
          .filter(Boolean)
          .join(' | '),
      }));
      if (tasks.length === 0) {
        tasks.push({
          title: `Explore ${activeRoadmap.careerTitle} requirements`,
          category: 'Research',
          description: 'Review verified programmes and entrance exams.',
        });
      }
      return careersService.createActionPlan({
        roadmapId: activeRoadmap.savedId,
        careerSlug: activeRoadmap.careerSlug,
        title: `${activeRoadmap.careerTitle} Action Plan`,
        tasks,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['student-career-action-plans'],
      });
      toast.success('Converted roadmap into a tracked Career Action Plan!');
      onActionPlanCreated?.();
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : 'Could not create action plan.',
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => careersService.deleteRoadmap(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['student-career-roadmaps'],
      });
      toast.success('Saved roadmap removed.');
    },
  });

  const currentRoute =
    activeRoadmap?.data.routes[activeRouteIdx] ??
    activeRoadmap?.data.routes[0];

  return (
    <div className="space-y-5">
      <Card className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-[var(--color-text)]">
                AI-Generated Personalised Career Roadmap
              </h3>
              <SourceTrustBadge isVerifiedRecord={false} />
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
              Generate an interactive step-by-step Indian educational &amp;
              career timeline from your current stage.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (careerTitleInput.trim()) generateMutation.mutate();
          }}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3"
        >
          <div className="sm:col-span-5">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Target Career
            </label>
            <input
              type="text"
              value={careerTitleInput}
              onChange={(e) => setCareerTitleInput(e.target.value)}
              placeholder="e.g., Software Engineer, Doctor, Chartered Accountant"
              className="w-full h-10 rounded-lg border border-[var(--color-border)] bg-white px-3 text-sm"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Your Current Stage
            </label>
            <select
              value={currentStage}
              onChange={(e) => setCurrentStage(e.target.value)}
              className="w-full h-10 rounded-lg border border-[var(--color-border)] bg-white px-3 text-xs"
            >
              {STAGE_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3 flex items-end">
            <Button
              type="submit"
              className="w-full"
              loading={generateMutation.isPending}
              disabled={!careerTitleInput.trim() || generateMutation.isPending}
            >
              <Sparkles className="h-4 w-4" />
              Generate Roadmap
            </Button>
          </div>
        </form>

        {activeRoadmap && (
          <div className="space-y-4 pt-3 border-t border-[var(--color-border)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-base font-bold text-[var(--color-text)]">
                  {activeRoadmap.data.careerTitle}
                </h4>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  Starting from: {activeRoadmap.data.startingStage}
                </p>
              </div>
              {isStudent && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={convertToActionPlanMutation.isPending}
                    onClick={() => convertToActionPlanMutation.mutate()}
                  >
                    <ListChecks className="h-3.5 w-3.5" />
                    Convert to Action Plan
                  </Button>
                </div>
              )}
            </div>

            <p className="text-xs sm:text-sm text-[var(--color-text)] bg-[var(--color-bg)] p-3.5 rounded-xl border border-[var(--color-border)]">
              {activeRoadmap.data.summary}
            </p>

            {activeRoadmap.data.routes.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {activeRoadmap.data.routes.map((rt, idx) => (
                  <button
                    key={rt.routeName}
                    type="button"
                    onClick={() => setActiveRouteIdx(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      activeRouteIdx === idx
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-[var(--color-border)] hover:border-indigo-300'
                    }`}
                  >
                    {rt.routeName}
                  </button>
                ))}
              </div>
            )}

            {currentRoute && (
              <div className="space-y-3">
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {currentRoute.routeSummary}
                </p>
                <ol className="relative border-l-2 border-indigo-200 ml-3 space-y-4 pl-6">
                  {currentRoute.stages.map((stage) => (
                    <li
                      key={`${stage.stageOrder}-${stage.title}`}
                      className="relative rounded-xl border border-[var(--color-border)] bg-white p-4 space-y-2"
                    >
                      <span className="absolute -left-[33px] top-4 flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-white text-[11px] font-bold">
                        {stage.stageOrder}
                      </span>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600">
                            {stage.phase}
                          </span>
                          <h5 className="text-sm font-bold text-slate-900">
                            {stage.title}
                          </h5>
                        </div>
                        {stage.durationHint && (
                          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            <Clock className="h-3 w-3" />
                            {stage.durationHint}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {stage.description}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
                        {stage.programmes.length > 0 && (
                          <div>
                            <span className="font-semibold text-slate-800">
                              Programmes:{' '}
                            </span>
                            <span className="text-slate-600">
                              {stage.programmes.join(', ')}
                            </span>
                          </div>
                        )}
                        {stage.exams.length > 0 && (
                          <div>
                            <span className="font-semibold text-slate-800">
                              Exams:{' '}
                            </span>
                            <span className="text-slate-600">
                              {stage.exams.join(', ')}
                            </span>
                          </div>
                        )}
                        {stage.skills.length > 0 && (
                          <div>
                            <span className="font-semibold text-slate-800">
                              Skills:{' '}
                            </span>
                            <span className="text-slate-600">
                              {stage.skills.join(', ')}
                            </span>
                          </div>
                        )}
                        {stage.certifications.length > 0 && (
                          <div>
                            <span className="font-semibold text-slate-800">
                              Certifications:{' '}
                            </span>
                            <span className="text-slate-600">
                              {stage.certifications.join(', ')}
                            </span>
                          </div>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <AiDisclaimerBanner
              text={activeRoadmap.data.disclaimer}
              fallbackReason={activeRoadmap.fallbackReason}
            />
          </div>
        )}
      </Card>

      {isStudent && (savedRoadmapsQuery.data?.length ?? 0) > 0 && (
        <Card className="p-5 space-y-3">
          <h4 className="text-sm font-bold text-[var(--color-text)] flex items-center gap-2">
            <Route className="h-4 w-4 text-indigo-600" />
            Your Saved Roadmaps ({savedRoadmapsQuery.data?.length})
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {savedRoadmapsQuery.data?.map((rm) => (
              <div
                key={rm.id}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveRouteIdx(0);
                      setActiveRoadmap({
                        savedId: rm.id,
                        careerSlug: rm.careerSlug,
                        careerTitle: rm.careerTitle,
                        data: rm.roadmapJson,
                      });
                    }}
                    className="text-left text-sm font-semibold text-indigo-700 hover:underline truncate block"
                  >
                    {rm.careerTitle}
                  </button>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    Stage: {rm.currentStage}
                  </p>
                  {onDiscussCounselor && (
                    <button
                      type="button"
                      onClick={() => onDiscussCounselor(rm)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Discuss with Counsellor
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Delete saved roadmap"
                  onClick={() => deleteMutation.mutate(rm.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
