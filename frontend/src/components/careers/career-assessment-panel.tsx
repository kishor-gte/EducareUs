'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  AiDisclaimerBanner,
  SourceTrustBadge,
} from '@/components/careers/career-badges';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/providers/auth-provider';
import { careersService } from '@/services/careers.service';

const INTEREST_OPTIONS = [
  'Technology & Coding',
  'Healthcare & Medicine',
  'Business & Finance',
  'Law & Public Policy',
  'Design & Creative Arts',
  'Science & Research',
  'Teaching & Mentoring',
  'Engineering & Mechanics',
  'Defence & Civil Services',
  'Environment & Agriculture',
];

const SUBJECT_OPTIONS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'Accountancy & Commerce',
  'Economics',
  'History & Political Science',
  'Languages & Literature',
  'Visual Arts & Design',
];

const STRENGTH_OPTIONS = [
  'Analytical Problem Solving',
  'Communication & Writing',
  'Visual Creativity',
  'Hands-on Technical Building',
  'Leadership & Organisation',
  'Empathy & Helping People',
  'Research & Data Analysis',
  'Attention to Detail',
];

const ACTIVITY_OPTIONS = [
  'Building software or digital projects',
  'Helping patients or community welfare',
  'Analysing markets, budgets or businesses',
  'Debating, writing or legal reasoning',
  'Designing interfaces, products or media',
  'Conducting lab experiments',
];

export function CareerAssessmentPanel() {
  const { isAuthenticated, user } = useAuth();
  const queryClient = useQueryClient();
  const isStudent = isAuthenticated && user?.role?.toUpperCase() === 'STUDENT';

  const latestQuery = useQuery({
    queryKey: ['student-career-assessment'],
    queryFn: () => careersService.getLatestAssessment(),
    enabled: isStudent,
  });

  const [retakeMode, setRetakeMode] = useState(false);
  const [interests, setInterests] = useState<string[]>([]);
  const [preferredSubjects, setPreferredSubjects] = useState<string[]>([]);
  const [strengths, setStrengths] = useState<string[]>([]);
  const [preferredActivities, setPreferredActivities] = useState<string[]>([]);
  const [workStyle, setWorkStyle] = useState('Collaborative team environment');
  const [educationGoal, setEducationGoal] = useState(
    'Undergraduate degree + professional growth',
  );
  const [additionalNotes, setAdditionalNotes] = useState('');

  const submitMutation = useMutation({
    mutationFn: () =>
      careersService.submitAssessment({
        interests,
        preferredSubjects,
        strengths,
        preferredActivities,
        workStyle,
        educationGoal,
        additionalNotes: additionalNotes.trim() || undefined,
      }),
    onSuccess: (res) => {
      setRetakeMode(false);
      void queryClient.invalidateQueries({
        queryKey: ['student-career-assessment'],
      });
      if (res.aiMeta.aiStatus === 'FALLBACK') {
        toast.info(res.aiMeta.fallbackReason ?? 'Fallback assessment shown.');
      } else {
        toast.success('Exploratory career assessment completed.');
      }
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : 'Failed to submit assessment.',
      );
    },
  });

  const saveMutation = useMutation({
    mutationFn: (payload: {
      careerSlug: string;
      careerTitle: string;
      categoryName: string;
    }) => careersService.saveCareer(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['student-saved-careers'],
      });
      toast.success('Career saved!');
    },
  });

  const toggleItem = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    item: string,
  ) => {
    setList((prev) =>
      prev.includes(item)
        ? prev.filter((x) => x !== item)
        : prev.length < 5
          ? [...prev, item]
          : prev,
    );
  };

  if (!isStudent) {
    return (
      <Card className="p-6 text-center space-y-3">
        <ClipboardCheck className="h-8 w-8 text-teal-600 mx-auto" />
        <h3 className="text-base font-bold text-[var(--color-text)]">
          Exploratory Career Assessment
        </h3>
        <p className="text-xs text-[var(--color-text-secondary)] max-w-md mx-auto">
          Sign in as a student to take a short interest &amp; strength assessment
          and persist your results.
        </p>
        <Link href="/login">
          <Button size="sm">Sign In to Start Assessment</Button>
        </Link>
      </Card>
    );
  }

  const existingResult = latestQuery.data?.assessment?.resultJson;
  const showResults = Boolean(existingResult) && !retakeMode;

  const canSubmit =
    interests.length > 0 &&
    preferredSubjects.length > 0 &&
    strengths.length > 0 &&
    preferredActivities.length > 0;

  return (
    <Card className="p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--color-border)] pb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base font-bold text-[var(--color-text)]">
              AI-Powered Exploratory Career Assessment
            </h3>
            <SourceTrustBadge isVerifiedRecord={false} />
          </div>
          <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
            Short exploratory questionnaire to help identify suitable Indian
            career directions. Not a psychological or aptitude diagnosis.
          </p>
        </div>
        {showResults && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRetakeMode(true)}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retake Assessment
          </Button>
        )}
      </div>

      {showResults && existingResult ? (
        <div className="space-y-4">
          <p className="text-sm text-[var(--color-text)] bg-[var(--color-bg)] p-3.5 rounded-xl border border-[var(--color-border)]">
            {existingResult.summary}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {existingResult.careerAreas.map((area) => (
              <div
                key={area.careerSlug}
                className="rounded-xl border border-[var(--color-border)] p-4 space-y-2.5 bg-white"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold text-teal-700 uppercase">
                      {area.streamName}
                    </span>
                    <h4 className="text-sm font-bold text-[var(--color-text)]">
                      {area.careerTitle}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      saveMutation.mutate({
                        careerSlug: area.careerSlug,
                        careerTitle: area.careerTitle,
                        categoryName: area.streamName,
                      })
                    }
                    className="p-1.5 rounded-lg border border-[var(--color-border)] text-slate-500 hover:text-indigo-600"
                    title="Save career"
                  >
                    <Bookmark className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                  {area.explanation}
                </p>
                {area.suitablePathways.length > 0 && (
                  <ul className="list-disc pl-4 text-xs text-slate-700 space-y-0.5">
                    {area.suitablePathways.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                )}
                <Link
                  href={`/careers/${encodeURIComponent(area.careerSlug)}?title=${encodeURIComponent(area.careerTitle)}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline pt-1"
                >
                  Explore Career &amp; Roadmap
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl border border-[var(--color-border)] p-4 space-y-1.5">
              <p className="font-semibold text-slate-900">
                Strengths to Develop
              </p>
              <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
                {existingResult.strengthsToDevelop.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-[var(--color-border)] p-4 space-y-1.5">
              <p className="font-semibold text-slate-900">
                Recommended Next Steps
              </p>
              <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
                {existingResult.nextSteps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>

          <AiDisclaimerBanner text={existingResult.disclaimer} />
        </div>
      ) : (
        <div className="space-y-5">
          {[
            {
              label: '1. Select up to 5 areas of interest',
              options: INTEREST_OPTIONS,
              selected: interests,
              setter: setInterests,
            },
            {
              label: '2. Preferred academic subjects (up to 5)',
              options: SUBJECT_OPTIONS,
              selected: preferredSubjects,
              setter: setPreferredSubjects,
            },
            {
              label: '3. Key strengths (up to 5)',
              options: STRENGTH_OPTIONS,
              selected: strengths,
              setter: setStrengths,
            },
            {
              label: '4. Activities you enjoy (up to 5)',
              options: ACTIVITY_OPTIONS,
              selected: preferredActivities,
              setter: setPreferredActivities,
            },
          ].map((group) => (
            <div key={group.label} className="space-y-2">
              <p className="text-xs font-semibold text-[var(--color-text)]">
                {group.label}
              </p>
              <div className="flex flex-wrap gap-2">
                {group.options.map((opt) => {
                  const active = group.selected.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleItem(group.selected, group.setter, opt)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-700 border-[var(--color-border)] hover:border-indigo-300'
                      }`}
                    >
                      {active && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text)] mb-1">
                5. Preferred Work Style
              </label>
              <select
                value={workStyle}
                onChange={(e) => setWorkStyle(e.target.value)}
                className="w-full h-10 rounded-lg border border-[var(--color-border)] bg-white px-3 text-xs"
              >
                <option value="Collaborative team environment">
                  Collaborative team environment
                </option>
                <option value="Independent research or deep focus">
                  Independent research or deep focus
                </option>
                <option value="Fieldwork, clinical or hands-on practice">
                  Fieldwork, clinical or hands-on practice
                </option>
                <option value="Public service, leadership & policy">
                  Public service, leadership &amp; policy
                </option>
                <option value="Entrepreneurial & flexible">
                  Entrepreneurial &amp; flexible
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text)] mb-1">
                6. Educational Goal
              </label>
              <select
                value={educationGoal}
                onChange={(e) => setEducationGoal(e.target.value)}
                className="w-full h-10 rounded-lg border border-[var(--color-border)] bg-white px-3 text-xs"
              >
                <option value="Undergraduate degree + professional growth">
                  Undergraduate degree + professional growth
                </option>
                <option value="Skill-based ITI / Polytechnic diploma for early employment">
                  Skill-based ITI / Polytechnic diploma for early employment
                </option>
                <option value="Postgraduate / Doctoral research specialisation">
                  Postgraduate / Doctoral research specialisation
                </option>
                <option value="Competitive government / civil service exams">
                  Competitive government / civil service exams
                </option>
                <option value="Professional qualification (CA / CS / Medical / Law)">
                  Professional qualification (CA / CS / Medical / Law)
                </option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--color-text)] mb-1">
              Additional Context (optional)
            </label>
            <textarea
              rows={2}
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              placeholder="Any specific constraints, subjects you want to avoid, or career ideas..."
              className="w-full rounded-lg border border-[var(--color-border)] bg-white p-2.5 text-xs"
              maxLength={500}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-[var(--color-text-secondary)]">
              Select at least 1 option in each of steps 1–4 to continue.
            </span>
            <Button
              disabled={!canSubmit || submitMutation.isPending}
              loading={submitMutation.isPending}
              onClick={() => submitMutation.mutate()}
            >
              Analyse Responses with Gemini
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
