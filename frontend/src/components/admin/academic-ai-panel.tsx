'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  Sparkles,
  Search,
  AlertTriangle,
  Copy,
  CheckCircle2,
  Loader2,
  Layers,
} from 'lucide-react';
import { adminService } from '@/services/admin.service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function AcademicAiPanel() {
  const [aiMode, setAiMode] = useState<'none' | 'discover' | 'bulk' | 'quality' | 'duplicates'>('none');
  const [programmeName, setProgrammeName] = useState('');
  const [country, setCountry] = useState('India');
  const [officialUrl, setOfficialUrl] = useState('');
  const [bulkLevel, setBulkLevel] = useState('Undergraduate');
  const [bulkStream, setBulkStream] = useState('Engineering & Technology');

  const statsQuery = useQuery({
    queryKey: ['admin-academic-ai-stats'],
    queryFn: () => adminService.getAcademicAiStats(),
    retry: 1,
  });

  const discoverMutation = useMutation({
    mutationFn: () =>
      adminService.discoverProgrammeAi({
        programmeName: programmeName.trim(),
        country: country.trim() || 'India',
        officialUrl: officialUrl.trim() || undefined,
      }),
  });

  const bulkMutation = useMutation({
    mutationFn: () =>
      adminService.bulkDiscoverProgrammesAi({
        educationLevelName: bulkLevel.trim(),
        streamName: bulkStream.trim(),
        country: 'India',
        maxCount: 10,
      }),
  });

  const qualityQuery = useQuery({
    queryKey: ['admin-academic-ai-quality'],
    queryFn: () => adminService.getAcademicDataQuality(),
    enabled: aiMode === 'quality',
  });

  const duplicatesMutation = useMutation({
    mutationFn: () => adminService.scanAcademicDuplicates(),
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
              AI Academic Taxonomy & Programme Intelligence
            </h2>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Discover programmes, audit data quality, and detect duplicates with Gemini AI.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={aiMode === 'discover' ? 'primary' : 'outline'}
            onClick={() => setAiMode(aiMode === 'discover' ? 'none' : 'discover')}
          >
            <Search className="w-3.5 h-3.5 mr-1.5" />
            Discover with AI
          </Button>
          <Button
            size="sm"
            variant={aiMode === 'bulk' ? 'primary' : 'outline'}
            onClick={() => setAiMode(aiMode === 'bulk' ? 'none' : 'bulk')}
          >
            <Layers className="w-3.5 h-3.5 mr-1.5" />
            Bulk Discover
          </Button>
          <Button
            size="sm"
            variant={aiMode === 'quality' ? 'primary' : 'outline'}
            onClick={() => setAiMode(aiMode === 'quality' ? 'none' : 'quality')}
          >
            <AlertTriangle className="w-3.5 h-3.5 mr-1.5" />
            Data Quality
          </Button>
          <Button
            size="sm"
            variant={aiMode === 'duplicates' ? 'primary' : 'outline'}
            onClick={() => {
              const next = aiMode === 'duplicates' ? 'none' : 'duplicates';
              setAiMode(next);
              if (next === 'duplicates') duplicatesMutation.mutate();
            }}
          >
            <Copy className="w-3.5 h-3.5 mr-1.5" />
            Duplicate Scan
          </Button>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 pt-1">
          <div className="rounded-lg border border-[var(--color-border)] p-2.5 bg-[var(--color-background)]">
            <p className="text-[11px] text-[var(--color-text-secondary)]">Active Programmes</p>
            <p className="text-lg font-bold text-[var(--color-text)]">{stats.publishedProgrammes}</p>
          </div>
          <div className="rounded-lg border border-[var(--color-border)] p-2.5 bg-[var(--color-background)]">
            <p className="text-[11px] text-[var(--color-text-secondary)]">Levels & Streams</p>
            <p className="text-lg font-bold text-[var(--color-text)]">
              {stats.educationLevels} / {stats.streams}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--color-border)] p-2.5 bg-[var(--color-background)]">
            <p className="text-[11px] text-[var(--color-text-secondary)]">Disciplines</p>
            <p className="text-lg font-bold text-[var(--color-text)]">{stats.disciplines}</p>
          </div>
          <div className="rounded-lg border border-[var(--color-border)] p-2.5 bg-[var(--color-background)]">
            <p className="text-[11px] text-[var(--color-text-secondary)]">Pending AI Review</p>
            <p className="text-lg font-bold text-amber-600">{stats.pendingAiReview}</p>
          </div>
          <div className="rounded-lg border border-[var(--color-border)] p-2.5 bg-[var(--color-background)]">
            <p className="text-[11px] text-[var(--color-text-secondary)]">Active Offerings</p>
            <p className="text-lg font-bold text-indigo-600">{stats.unmappedOfferings}</p>
          </div>
        </div>
      )}

      {aiMode === 'discover' && (
        <div className="border-t border-[var(--color-border)] pt-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input
              label="Programme Name"
              placeholder="e.g. B.Tech Computer Science"
              value={programmeName}
              onChange={(e) => setProgrammeName(e.target.value)}
            />
            <Input
              label="Country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
            />
            <Input
              label="Official URL (Optional)"
              placeholder="https://..."
              value={officialUrl}
              onChange={(e) => setOfficialUrl(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-3">
            <Button
              size="sm"
              disabled={!programmeName.trim() || discoverMutation.isPending}
              onClick={() => discoverMutation.mutate()}
            >
              {discoverMutation.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
              Run AI Discovery
            </Button>
          </div>
          {discoverMutation.data && (
            <div className="rounded-lg bg-[var(--color-background)] border border-[var(--color-border)] p-3 text-xs space-y-1.5">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    discoverMutation.data.providerStatus === 'OK'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {String(discoverMutation.data.providerStatus ?? 'OK')}
                </span>
                {discoverMutation.data.providerMessage ? (
                  <span className="text-amber-700">{String(discoverMutation.data.providerMessage)}</span>
                ) : null}
              </div>
              <pre className="overflow-x-auto text-[11px] text-[var(--color-text-secondary)]">
                {JSON.stringify(discoverMutation.data, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}

      {aiMode === 'bulk' && (
        <div className="border-t border-[var(--color-border)] pt-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Input
              label="Education Level"
              value={bulkLevel}
              onChange={(e) => setBulkLevel(e.target.value)}
            />
            <Input
              label="Stream"
              value={bulkStream}
              onChange={(e) => setBulkStream(e.target.value)}
            />
          </div>
          <Button
            size="sm"
            disabled={!bulkLevel.trim() || !bulkStream.trim() || bulkMutation.isPending}
            onClick={() => bulkMutation.mutate()}
          >
            {bulkMutation.isPending && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
            Bulk Discover Programmes
          </Button>
          {bulkMutation.data && (
            <pre className="rounded-lg bg-[var(--color-background)] border border-[var(--color-border)] p-3 overflow-x-auto text-[11px] text-[var(--color-text-secondary)]">
              {JSON.stringify(bulkMutation.data, null, 2)}
            </pre>
          )}
        </div>
      )}

      {aiMode === 'quality' && (
        <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
          {qualityQuery.isLoading ? (
            <p className="text-xs text-[var(--color-text-secondary)]">Scanning programme data quality...</p>
          ) : qualityQuery.data ? (
            <div className="space-y-2">
              <p className="text-xs font-medium text-[var(--color-text)]">
                Checked {qualityQuery.data.totalChecked} programmes — {qualityQuery.data.issues.length} with missing metadata
              </p>
              {qualityQuery.data.issues.slice(0, 5).map((issue) => (
                <div
                  key={issue.programmeId}
                  className="flex items-center justify-between text-xs p-2 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)]"
                >
                  <span className="font-medium">{issue.name} ({issue.code})</span>
                  <div className="flex gap-1">
                    {issue.missingFields.map((f) => (
                      <span
                        key={f}
                        className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      )}

      {aiMode === 'duplicates' && (
        <div className="border-t border-[var(--color-border)] pt-4 space-y-2">
          {duplicatesMutation.isPending ? (
            <p className="text-xs text-[var(--color-text-secondary)]">Scanning for duplicate programmes...</p>
          ) : duplicatesMutation.data ? (
            duplicatesMutation.data.groups.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                No duplicate programme groups detected.
              </div>
            ) : (
              <div className="space-y-2">
                {duplicatesMutation.data.groups.map((g) => (
                  <div
                    key={g.normalizedName}
                    className="p-2.5 rounded-lg bg-[var(--color-background)] border border-[var(--color-border)] text-xs"
                  >
                    <p className="font-semibold mb-1">{g.normalizedName}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {g.programmes.map((p) => (
                        <span
                          key={p.id}
                          className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {p.name} ({p.code})
                        </span>
                      ))}
                    </div>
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
