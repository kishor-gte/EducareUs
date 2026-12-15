'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Sparkles,
  Search,
  Layers,
  AlertTriangle,
  Copy,
  Calendar,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { adminService } from '@/services/admin.service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function ExaminationAiPanel() {
  const [mode, setMode] = useState<
    'none' | 'discover' | 'bulk' | 'calendar' | 'quality' | 'duplicates'
  >('none');
  const [examName, setExamName] = useState('');
  const [country, setCountry] = useState('India');
  const [state, setState] = useState('');
  const [academicYear, setAcademicYear] = useState('2027');

  const statsQuery = useQuery({
    queryKey: ['admin-examination-ai-stats'],
    queryFn: () => adminService.getExaminationAiStats(),
    retry: 1,
  });

  const discoverMutation = useMutation({
    mutationFn: () =>
      adminService.discoverExaminationAi({
        examinationName: examName.trim(),
        country: country.trim() || 'India',
        state: state.trim() || undefined,
        academicYear: academicYear.trim() || undefined,
      }),
  });

  const bulkMutation = useMutation({
    mutationFn: () =>
      adminService.bulkDiscoverExaminationsAi({
        country: country.trim() || 'India',
        state: state.trim() || undefined,
        academicYear: academicYear.trim() || undefined,
        maxCount: 10,
      }),
  });

  const calendarQuery = useQuery({
    queryKey: ['admin-examination-calendar'],
    queryFn: () => adminService.getExaminationCalendar(),
    enabled: mode === 'calendar',
  });

  const qualityQuery = useQuery({
    queryKey: ['admin-examination-data-quality'],
    queryFn: () => adminService.getExaminationDataQuality(),
    enabled: mode === 'quality',
  });

  const duplicatesMutation = useMutation({
    mutationFn: () => adminService.scanExaminationDuplicates(),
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
              Examination Intelligence & Monitoring
            </h2>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Discover examinations, monitor official schedules, and audit data quality.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={mode === 'discover' ? 'primary' : 'outline'}
            onClick={() => setMode(mode === 'discover' ? 'none' : 'discover')}
          >
            <Search className="w-3.5 h-3.5 mr-1.5" />
            Discover with AI
          </Button>
          <Button
            size="sm"
            variant={mode === 'bulk' ? 'primary' : 'outline'}
            onClick={() => setMode(mode === 'bulk' ? 'none' : 'bulk')}
          >
            <Layers className="w-3.5 h-3.5 mr-1.5" />
            Bulk Discover
          </Button>
          <Button
            size="sm"
            variant={mode === 'calendar' ? 'primary' : 'outline'}
            onClick={() => setMode(mode === 'calendar' ? 'none' : 'calendar')}
          >
            <Calendar className="w-3.5 h-3.5 mr-1.5" />
            Exam Calendar
          </Button>
          <Button
            size="sm"
            variant={mode === 'quality' ? 'primary' : 'outline'}
            onClick={() => setMode(mode === 'quality' ? 'none' : 'quality')}
          >
            <AlertTriangle className="w-3.5 h-3.5 mr-1.5" />
            Data Quality
          </Button>
          <Button
            size="sm"
            variant={mode === 'duplicates' ? 'primary' : 'outline'}
            onClick={() => {
              const next = mode === 'duplicates' ? 'none' : 'duplicates';
              setMode(next);
              if (next === 'duplicates') duplicatesMutation.mutate();
            }}
          >
            <Copy className="w-3.5 h-3.5 mr-1.5" />
            Duplicate Scan
          </Button>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
          <div className="rounded-lg border border-[var(--color-border)] p-2.5 bg-[var(--color-background)]">
            <p className="text-[11px] text-[var(--color-text-secondary)]">Total / Active</p>
            <p className="text-lg font-bold text-[var(--color-text)]">
              {stats.totalExaminations} / {stats.activeExaminations}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--color-border)] p-2.5 bg-[var(--color-background)]">
            <p className="text-[11px] text-[var(--color-text-secondary)]">Published</p>
            <p className="text-lg font-bold text-emerald-600">{stats.publishedExaminations}</p>
          </div>
          <div className="rounded-lg border border-[var(--color-border)] p-2.5 bg-[var(--color-background)]">
            <p className="text-[11px] text-[var(--color-text-secondary)]">Sessions</p>
            <p className="text-lg font-bold text-[var(--color-text)]">{stats.sessionsCount}</p>
          </div>
          <div className="rounded-lg border border-[var(--color-border)] p-2.5 bg-[var(--color-background)]">
            <p className="text-[11px] text-[var(--color-text-secondary)]">Schedule Events</p>
            <p className="text-lg font-bold text-indigo-600">{stats.schedulesCount}</p>
          </div>
          <div className="rounded-lg border border-[var(--color-border)] p-2.5 bg-[var(--color-background)]">
            <p className="text-[11px] text-[var(--color-text-secondary)]">Unverified</p>
            <p className="text-lg font-bold text-amber-600">{stats.unverifiedCount}</p>
          </div>
        </div>
      )}

      {mode === 'discover' && (
        <div className="border-t border-[var(--color-border)] pt-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <Input
              label="Examination Name"
              placeholder="e.g. KCET"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
            />
            <Input label="Country" value={country} onChange={(e) => setCountry(e.target.value)} />
            <Input
              label="State (Optional)"
              placeholder="e.g. Karnataka"
              value={state}
              onChange={(e) => setState(e.target.value)}
            />
            <Input
              label="Academic Year"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
            />
          </div>
          <Button
            size="sm"
            disabled={!examName.trim() || discoverMutation.isPending}
            onClick={() => discoverMutation.mutate()}
          >
            {discoverMutation.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
            Run AI Discovery
          </Button>
          {discoverMutation.data && (
            <pre className="rounded-lg bg-[var(--color-background)] border border-[var(--color-border)] p-3 overflow-x-auto text-[11px] text-[var(--color-text-secondary)]">
              {JSON.stringify(discoverMutation.data, null, 2)}
            </pre>
          )}
        </div>
      )}

      {mode === 'bulk' && (
        <div className="border-t border-[var(--color-border)] pt-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input label="Country" value={country} onChange={(e) => setCountry(e.target.value)} />
            <Input
              label="State (Optional)"
              placeholder="e.g. Karnataka"
              value={state}
              onChange={(e) => setState(e.target.value)}
            />
            <Input
              label="Academic Year"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
            />
          </div>
          <Button
            size="sm"
            disabled={bulkMutation.isPending}
            onClick={() => bulkMutation.mutate()}
          >
            {bulkMutation.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
            Bulk Discover Examinations
          </Button>
          {bulkMutation.data && (
            <pre className="rounded-lg bg-[var(--color-background)] border border-[var(--color-border)] p-3 overflow-x-auto text-[11px] text-[var(--color-text-secondary)]">
              {JSON.stringify(bulkMutation.data, null, 2)}
            </pre>
          )}
        </div>
      )}

      {mode === 'calendar' && (
        <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
          {calendarQuery.isLoading ? (
            <p className="text-xs text-[var(--color-text-secondary)]">Loading calendar events...</p>
          ) : (calendarQuery.data?.length ?? 0) === 0 ? (
            <p className="text-xs text-[var(--color-text-secondary)]">No scheduled examination events found.</p>
          ) : (
            <div className="space-y-2">
              {calendarQuery.data?.slice(0, 10).map((ev) => (
                <div
                  key={String(ev.id)}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)] text-xs"
                >
                  <span className="font-medium">{String(ev.title ?? ev.eventType ?? 'Event')}</span>
                  <span className="text-[var(--color-text-secondary)]">
                    {ev.startAt ? new Date(String(ev.startAt)).toLocaleDateString() : 'TBD'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {mode === 'quality' && (
        <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
          {qualityQuery.isLoading ? (
            <p className="text-xs text-[var(--color-text-secondary)]">Auditing examination data quality...</p>
          ) : qualityQuery.data ? (
            <div className="space-y-2">
              <p className="text-xs font-medium">
                Checked {qualityQuery.data.totalChecked} examinations — {qualityQuery.data.issues.length} with missing metadata
              </p>
              {qualityQuery.data.issues.slice(0, 5).map((issue) => (
                <div
                  key={issue.examinationId}
                  className="flex items-center justify-between p-2 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)] text-xs"
                >
                  <span className="font-medium">{issue.name} ({issue.code})</span>
                  <span className="text-amber-700">{issue.missingFields.join(', ')}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      )}

      {mode === 'duplicates' && (
        <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
          {duplicatesMutation.isPending ? (
            <p className="text-xs text-[var(--color-text-secondary)]">Scanning for duplicate examinations...</p>
          ) : duplicatesMutation.data ? (
            duplicatesMutation.data.groups.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                No duplicate examination groups detected.
              </div>
            ) : (
              <div className="space-y-2">
                {duplicatesMutation.data.groups.map((g) => (
                  <div key={g.normalizedName} className="p-2.5 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)] text-xs">
                    <p className="font-semibold">{g.normalizedName}</p>
                    <p className="text-[var(--color-text-secondary)]">
                      {g.examinations.map((e) => `${e.name} (${e.code})`).join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            )
          ) : null}
        </div>
      )}
    </div>
  );
}
