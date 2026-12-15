'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Database,
  Loader2,
} from 'lucide-react';
import { adminService } from '@/services/admin.service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function AdmissionAiPanel() {
  const [mode, setMode] = useState<'none' | 'import' | 'analytics' | 'quality'>(
    'none',
  );
  const [examName, setExamName] = useState('KCET');
  const [academicYear, setAcademicYear] = useState('2026');
  const [importType, setImportType] = useState('Historical Cutoffs');

  const statsQuery = useQuery({
    queryKey: ['admin-admission-ai-stats'],
    queryFn: () => adminService.getAdmissionAiStats(),
    retry: 1,
  });

  const discoverMutation = useMutation({
    mutationFn: () =>
      adminService.discoverAdmissionAi({
        examinationName: examName.trim(),
        academicYear: academicYear.trim(),
        importType,
      }),
  });

  const trendsQuery = useQuery({
    queryKey: ['admin-admission-trends'],
    queryFn: () => adminService.getAdmissionCutoffTrends(),
    enabled: mode === 'analytics',
  });

  const qualityQuery = useQuery({
    queryKey: ['admin-admission-quality'],
    queryFn: () => adminService.getAdmissionDataQuality(),
    enabled: mode === 'quality',
  });

  const stats = statsQuery.data;

  return (
    <div className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[var(--color-text)]">
              Admissions & Cutoff Intelligence
            </h2>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Import historical cutoffs, seat matrices, and analyze verified admission trends.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={mode === 'import' ? 'primary' : 'outline'}
            onClick={() => setMode(mode === 'import' ? 'none' : 'import')}
          >
            <Database className="w-3.5 h-3.5 mr-1.5" />
            Import with AI
          </Button>
          <Button
            size="sm"
            variant={mode === 'analytics' ? 'primary' : 'outline'}
            onClick={() => setMode(mode === 'analytics' ? 'none' : 'analytics')}
          >
            <TrendingUp className="w-3.5 h-3.5 mr-1.5" />
            Cutoff Analytics
          </Button>
          <Button
            size="sm"
            variant={mode === 'quality' ? 'primary' : 'outline'}
            onClick={() => setMode(mode === 'quality' ? 'none' : 'quality')}
          >
            <AlertTriangle className="w-3.5 h-3.5 mr-1.5" />
            Data Quality
          </Button>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          <div className="rounded-lg border border-[var(--color-border)] p-2.5 bg-[var(--color-background)]">
            <p className="text-[11px] text-[var(--color-text-secondary)]">Cutoffs</p>
            <p className="text-lg font-bold text-[var(--color-text)]">{stats.totalCutoffs}</p>
          </div>
          <div className="rounded-lg border border-[var(--color-border)] p-2.5 bg-[var(--color-background)]">
            <p className="text-[11px] text-[var(--color-text-secondary)]">Seat Matrices</p>
            <p className="text-lg font-bold text-[var(--color-text)]">{stats.totalSeatMatrices}</p>
          </div>
          <div className="rounded-lg border border-[var(--color-border)] p-2.5 bg-[var(--color-background)]">
            <p className="text-[11px] text-[var(--color-text-secondary)]">Authorities</p>
            <p className="text-lg font-bold text-[var(--color-text)]">{stats.admissionAuthorities}</p>
          </div>
          <div className="rounded-lg border border-[var(--color-border)] p-2.5 bg-[var(--color-background)]">
            <p className="text-[11px] text-[var(--color-text-secondary)]">Active Cycles</p>
            <p className="text-lg font-bold text-indigo-600">{stats.activeCycles}</p>
          </div>
          <div className="rounded-lg border border-[var(--color-border)] p-2.5 bg-[var(--color-background)]">
            <p className="text-[11px] text-[var(--color-text-secondary)]">Rounds</p>
            <p className="text-lg font-bold text-[var(--color-text)]">{stats.counsellingRounds}</p>
          </div>
          <div className="rounded-lg border border-[var(--color-border)] p-2.5 bg-[var(--color-background)]">
            <p className="text-[11px] text-[var(--color-text-secondary)]">Pending Review</p>
            <p className="text-lg font-bold text-amber-600">{stats.pendingReviewRows}</p>
          </div>
        </div>
      )}

      {mode === 'import' && (
        <div className="border-t border-[var(--color-border)] pt-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input
              label="Examination"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
            />
            <Input
              label="Academic Year"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
            />
            <Input
              label="Import Type"
              value={importType}
              onChange={(e) => setImportType(e.target.value)}
            />
          </div>
          <Button
            size="sm"
            disabled={!examName.trim() || discoverMutation.isPending}
            onClick={() => discoverMutation.mutate()}
          >
            {discoverMutation.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
            Run Admission Discovery
          </Button>
          {discoverMutation.data && (
            <pre className="rounded-lg bg-[var(--color-background)] border border-[var(--color-border)] p-3 overflow-x-auto text-[11px] text-[var(--color-text-secondary)]">
              {JSON.stringify(discoverMutation.data, null, 2)}
            </pre>
          )}
        </div>
      )}

      {mode === 'analytics' && (
        <div className="border-t border-[var(--color-border)] pt-4">
          {trendsQuery.isLoading ? (
            <p className="text-xs text-[var(--color-text-secondary)]">Computing deterministic cutoff trends...</p>
          ) : trendsQuery.data ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-2.5 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)]">
                <p className="text-[var(--color-text-secondary)]">Observations</p>
                <p className="text-base font-bold">{trendsQuery.data.observations}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)]">
                <p className="text-[var(--color-text-secondary)]">Min Closing Rank</p>
                <p className="text-base font-bold">{trendsQuery.data.minClosingRank ?? '—'}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)]">
                <p className="text-[var(--color-text-secondary)]">Median Closing Rank</p>
                <p className="text-base font-bold">{trendsQuery.data.medianClosingRank ?? '—'}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)]">
                <p className="text-[var(--color-text-secondary)]">Max Closing Rank</p>
                <p className="text-base font-bold">{trendsQuery.data.maxClosingRank ?? '—'}</p>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {mode === 'quality' && (
        <div className="border-t border-[var(--color-border)] pt-4 text-xs">
          {qualityQuery.isLoading ? (
            <p className="text-[var(--color-text-secondary)]">Auditing admission data quality...</p>
          ) : qualityQuery.data ? (
            <div className="flex flex-wrap gap-4">
              <span>Cutoffs missing source URL: <strong>{qualityQuery.data.missingSourceCutoffs}</strong></span>
              <span>Seat matrices with 0 seats: <strong>{qualityQuery.data.zeroSeatMatrices}</strong></span>
              <span>Total issues: <strong>{qualityQuery.data.totalIssues}</strong></span>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
