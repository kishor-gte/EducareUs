'use client';

import React from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Compass,
  RefreshCw,
  Route,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  AiDisclaimerBanner,
  SourceTrustBadge,
} from '@/components/careers/career-badges';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/states';
import { useAuth } from '@/providers/auth-provider';
import { careersService } from '@/services/careers.service';

export function CareerRecommendationsPanel({
  onSelectRoadmapCareer,
}: {
  onSelectRoadmapCareer?: (slug: string, title: string) => void;
}) {
  const { isAuthenticated, user } = useAuth();
  const queryClient = useQueryClient();
  const isStudent = isAuthenticated && user?.role?.toUpperCase() === 'STUDENT';

  const recoQuery = useQuery({
    queryKey: ['student-career-recommendations'],
    queryFn: () => careersService.getRecommendations(),
    enabled: isStudent,
  });

  const generateMutation = useMutation({
    mutationFn: (force: boolean) => careersService.generateRecommendations(force),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({
        queryKey: ['student-career-recommendations'],
      });
      if (res.aiMeta.aiStatus === 'FALLBACK') {
        toast.info(res.aiMeta.fallbackReason ?? 'Shown fallback guidance.');
      } else {
        toast.success('Personalised career recommendations updated.');
      }
    },
    onError: (err) => {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Failed to generate recommendations.',
      );
    },
  });

  const saveMutation = useMutation({
    mutationFn: (item: {
      careerSlug: string;
      careerTitle: string;
      categoryName: string;
    }) => careersService.saveCareer(item),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['student-saved-careers'],
      });
      toast.success('Career saved to your profile.');
    },
    onError: () => toast.error('Could not save career.'),
  });

  if (!isStudent) {
    return (
      <Card className="p-6 text-center space-y-3">
        <Sparkles className="h-8 w-8 text-indigo-600 mx-auto" />
        <h3 className="text-base font-bold text-[var(--color-text)]">
          Personalised Career Recommendations
        </h3>
        <p className="text-xs text-[var(--color-text-secondary)] max-w-md mx-auto">
          Sign in as a student to generate career recommendations tailored to
          your academic history, examination records, and preferences.
        </p>
        <Link href="/login">
          <Button size="sm">Sign In to Continue</Button>
        </Link>
      </Card>
    );
  }

  if (recoQuery.isLoading) {
    return <Skeleton className="h-64 w-full rounded-2xl" />;
  }

  const data = recoQuery.data;
  const reco = data?.recommendation?.recommendationJson;
  const completionPct = data?.profileCompletionPercentage ?? 0;

  return (
    <div className="space-y-4">
      <Card className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-[var(--color-text)]">
                Profile-Based Personalised Recommendations
              </h3>
              <SourceTrustBadge isVerifiedRecord={false} />
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
              Generated from your student profile ({completionPct}% complete),
              academic history, exams, and stream preferences.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {completionPct < 100 && (
              <Link href="/student/profile">
                <Button variant="outline" size="sm">
                  Complete Profile
                </Button>
              </Link>
            )}
            <Button
              size="sm"
              loading={generateMutation.isPending}
              onClick={() => generateMutation.mutate(Boolean(reco))}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {reco ? 'Regenerate' : 'Generate Recommendations'}
            </Button>
          </div>
        </div>

        {data?.isStale && reco && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              Your student profile was updated after these recommendations were
              generated.
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => generateMutation.mutate(true)}
            >
              Refresh Now
            </Button>
          </div>
        )}

        {!reco ? (
          <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg)] p-6 text-center space-y-3">
            <Compass className="h-8 w-8 text-indigo-500 mx-auto" />
            <p className="text-sm font-semibold text-[var(--color-text)]">
              No personalised recommendations generated yet
            </p>
            <p className="text-xs text-[var(--color-text-secondary)] max-w-lg mx-auto">
              Click &ldquo;Generate Recommendations&rdquo; to analyse your
              academic profile and discover suitable Indian career pathways,
              programmes, and entrance exams.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-text)] leading-relaxed bg-[var(--color-bg)] p-3.5 rounded-xl border border-[var(--color-border)]">
              {reco.summary}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reco.recommendations.map((item) => (
                <div
                  key={item.careerSlug}
                  className="rounded-xl border border-[var(--color-border)] bg-white p-4 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600">
                          {item.streamName}
                        </span>
                        <h4 className="text-sm font-bold text-[var(--color-text)]">
                          {item.careerTitle}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          saveMutation.mutate({
                            careerSlug: item.careerSlug,
                            careerTitle: item.careerTitle,
                            categoryName: item.streamName,
                          })
                        }
                        title="Save career"
                        className="p-1.5 rounded-lg border border-[var(--color-border)] text-slate-500 hover:text-indigo-600 hover:border-indigo-300"
                      >
                        <Bookmark className="h-4 w-4" />
                      </button>
                    </div>

                    <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                      {item.whySuitable}
                    </p>

                    <div className="text-xs space-y-1">
                      <p>
                        <span className="font-semibold text-slate-800">
                          Education:
                        </span>{' '}
                        <span className="text-slate-600">
                          {item.educationRequirements}
                        </span>
                      </p>
                      <p>
                        <span className="font-semibold text-slate-800">
                          Eligibility Note:
                        </span>{' '}
                        <span className="text-slate-600">
                          {item.eligibilityConsiderations}
                        </span>
                      </p>
                    </div>

                    {item.skillsToDevelop.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {item.skillsToDevelop.slice(0, 4).map((sk) => (
                          <span
                            key={sk}
                            className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px]"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--color-border)]">
                    <Link
                      href={`/careers/${encodeURIComponent(item.careerSlug)}?title=${encodeURIComponent(item.careerTitle)}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      View Career Profile
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    {onSelectRoadmapCareer && (
                      <button
                        type="button"
                        onClick={() =>
                          onSelectRoadmapCareer(
                            item.careerSlug,
                            item.careerTitle,
                          )
                        }
                        className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                      >
                        <Route className="h-3.5 w-3.5" />
                        Generate Roadmap
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <AiDisclaimerBanner text={reco.disclaimer} />
          </div>
        )}
      </Card>
    </div>
  );
}
