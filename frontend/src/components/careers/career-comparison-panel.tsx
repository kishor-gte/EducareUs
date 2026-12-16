'use client';

import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { GitCompare, Plus, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  AiDisclaimerBanner,
  SourceTrustBadge,
} from '@/components/careers/career-badges';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  careersService,
  type CareerComparisonResponse,
} from '@/services/careers.service';

export function CareerComparisonPanel({
  initialCareers = ['Software Engineer', 'Data Scientist'],
}: {
  initialCareers?: string[];
}) {
  const [careerInputs, setCareerInputs] = useState<string[]>(initialCareers);
  const [newCareer, setNewCareer] = useState('');
  const [result, setResult] = useState<CareerComparisonResponse | null>(null);

  const compareMutation = useMutation({
    mutationFn: () => {
      const cleaned = careerInputs.map((c) => c.trim()).filter(Boolean);
      return careersService.compareCareers({
        careerSlugs: cleaned.map((c) =>
          c
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, ''),
        ),
        careerTitles: cleaned,
      });
    },
    onSuccess: (res) => {
      setResult(res);
      if (res.aiMeta.aiStatus === 'FALLBACK') {
        toast.info(res.aiMeta.fallbackReason ?? 'Fallback comparison shown.');
      }
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : 'Unable to compare careers.',
      );
    },
  });

  const addCareer = () => {
    const t = newCareer.trim();
    if (!t || careerInputs.length >= 3) return;
    if (careerInputs.some((c) => c.toLowerCase() === t.toLowerCase())) return;
    setCareerInputs((prev) => [...prev, t]);
    setNewCareer('');
  };

  const removeCareer = (idx: number) => {
    setCareerInputs((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <Card className="p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base font-bold text-[var(--color-text)] flex items-center gap-2">
              <GitCompare className="h-4 w-4 text-indigo-600" />
              AI Career Pathway Comparison
            </h3>
            <SourceTrustBadge isVerifiedRecord={false} />
          </div>
          <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
            Compare up to 3 Indian career pathways across educational
            requirements, exams, skills, and progression.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {careerInputs.map((c, idx) => (
          <span
            key={`${c}-${idx}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-semibold"
          >
            {c}
            <button
              type="button"
              onClick={() => removeCareer(idx)}
              aria-label={`Remove ${c}`}
              className="hover:text-red-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        ))}
        {careerInputs.length < 3 && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addCareer();
            }}
            className="inline-flex items-center gap-1.5"
          >
            <input
              type="text"
              value={newCareer}
              onChange={(e) => setNewCareer(e.target.value)}
              placeholder="Add career (max 3)..."
              className="h-8 rounded-full border border-[var(--color-border)] bg-white px-3 text-xs"
            />
            <Button type="submit" size="sm" variant="outline">
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </form>
        )}
        <Button
          size="sm"
          disabled={careerInputs.length < 2 || compareMutation.isPending}
          loading={compareMutation.isPending}
          onClick={() => compareMutation.mutate()}
          className="ml-auto"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Compare Pathways
        </Button>
      </div>

      {result && (
        <div className="space-y-4 pt-3 border-t border-[var(--color-border)]">
          <p className="text-xs sm:text-sm text-[var(--color-text)] bg-[var(--color-bg)] p-3.5 rounded-xl border border-[var(--color-border)]">
            {result.comparison.summary}
          </p>

          {/* Desktop Comparison Table */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-[var(--color-border)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--color-bg)] border-b border-[var(--color-border)]">
                <tr>
                  <th className="p-3 font-semibold text-slate-600 w-44">
                    Dimension
                  </th>
                  {result.comparison.careers.map((c) => (
                    <th
                      key={c.careerSlug}
                      className="p-3 font-bold text-slate-900"
                    >
                      {c.careerTitle}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {[
                  {
                    label: 'Education Requirements',
                    render: (c: (typeof result.comparison.careers)[0]) =>
                      c.educationalRequirements,
                  },
                  {
                    label: 'Relevant Courses',
                    render: (c: (typeof result.comparison.careers)[0]) =>
                      c.relevantCourses.join(', ') || '—',
                  },
                  {
                    label: 'Entrance Exams',
                    render: (c: (typeof result.comparison.careers)[0]) =>
                      c.entranceExaminations.join(', ') || '—',
                  },
                  {
                    label: 'Required Skills',
                    render: (c: (typeof result.comparison.careers)[0]) =>
                      c.requiredSkills.join(', ') || '—',
                  },
                  {
                    label: 'Employment Sectors',
                    render: (c: (typeof result.comparison.careers)[0]) =>
                      c.employmentSectors.join(', ') || '—',
                  },
                  {
                    label: 'Higher Education',
                    render: (c: (typeof result.comparison.careers)[0]) =>
                      c.higherEducationOptions.join(', ') || '—',
                  },
                  {
                    label: 'Progression',
                    render: (c: (typeof result.comparison.careers)[0]) =>
                      c.progression,
                  },
                ].map((row) => (
                  <tr key={row.label}>
                    <td className="p-3 font-semibold text-slate-700 align-top">
                      {row.label}
                    </td>
                    {result.comparison.careers.map((c) => (
                      <td
                        key={c.careerSlug}
                        className="p-3 text-slate-600 align-top"
                      >
                        {row.render(c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Comparison Cards */}
          <div className="md:hidden space-y-3">
            {result.comparison.careers.map((c) => (
              <div
                key={c.careerSlug}
                className="rounded-xl border border-[var(--color-border)] p-4 space-y-2 text-xs"
              >
                <h4 className="text-sm font-bold text-slate-900">
                  {c.careerTitle}
                </h4>
                <p>
                  <span className="font-semibold">Education: </span>
                  {c.educationalRequirements}
                </p>
                <p>
                  <span className="font-semibold">Exams: </span>
                  {c.entranceExaminations.join(', ') || '—'}
                </p>
                <p>
                  <span className="font-semibold">Skills: </span>
                  {c.requiredSkills.join(', ') || '—'}
                </p>
                <p>
                  <span className="font-semibold">Progression: </span>
                  {c.progression}
                </p>
              </div>
            ))}
          </div>

          {result.comparison.alignmentNotes && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5 text-xs text-indigo-950">
              <span className="font-semibold">Profile Alignment Note: </span>
              {result.comparison.alignmentNotes}
            </div>
          )}

          <AiDisclaimerBanner text={result.comparison.disclaimer} />
        </div>
      )}
    </Card>
  );
}
