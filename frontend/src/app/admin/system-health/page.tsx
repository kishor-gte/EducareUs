'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, CheckCircle2, Cpu, Database, RefreshCw, Server, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { adminService } from '@/services/admin.service';

export default function AdminSystemHealthPage() {
  const {
    data: health,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['admin-system-health'],
    queryFn: () => adminService.getSystemHealth(),
    refetchInterval: 30000,
  });

  const { data: aiStatus } = useQuery({
    queryKey: ['admin-system-health-ai'],
    queryFn: () => adminService.getAiStatus(),
    refetchInterval: 30000,
  });

  const overallStatus = String(health?.status ?? (isError ? 'degraded' : 'unknown'));
  const isHealthy = overallStatus.toLowerCase() === 'ok' || overallStatus.toLowerCase() === 'up' || overallStatus.toLowerCase() === 'healthy';
  const checks = (health?.checks ?? health?.dependencies ?? {}) as Record<string, unknown>;
  const checkEntries = Object.entries(checks);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">System Health</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Live backend API, PostgreSQL database, and Redis dependency health status.
          </p>
        </div>
        <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`w-4 h-4 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-[var(--color-surface-secondary)] animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <Card className="p-6 border-rose-200 bg-rose-50/50">
          <div className="flex items-center gap-3 text-rose-700">
            <XCircle className="w-6 h-6 shrink-0" />
            <div>
              <h2 className="font-semibold">Backend Health Check Failed</h2>
              <p className="text-sm mt-0.5">
                {error instanceof Error ? error.message : 'Unable to reach /api/v1/health'}
              </p>
            </div>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--color-text-secondary)]">Overall Status</span>
                <Activity className={`w-5 h-5 ${isHealthy ? 'text-emerald-600' : 'text-amber-600'}`} />
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                  isHealthy ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {overallStatus}
                </span>
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--color-text-secondary)]">Service</span>
                <Server className="w-5 h-5 text-[var(--color-primary)]" />
              </div>
              <div className="mt-2 text-lg font-semibold text-[var(--color-text)]">
                {String(health?.service ?? 'EducareUs API')}
              </div>
              <div className="text-xs text-[var(--color-text-muted)]">
                Env: {String(health?.environment ?? health?.env ?? 'development')}
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--color-text-secondary)]">Last Checked</span>
                <Database className="w-5 h-5 text-[var(--color-primary)]" />
              </div>
              <div className="mt-2 text-sm font-medium text-[var(--color-text)]">
                {health?.timestamp
                  ? new Date(String(health.timestamp)).toLocaleString()
                  : new Date().toLocaleString()}
              </div>
              {health?.uptimeSeconds !== undefined && (
                <div className="text-xs text-[var(--color-text-muted)] mt-0.5">
                  Uptime: {Math.floor(Number(health.uptimeSeconds))}s
                </div>
              )}
            </Card>
          </div>

          <Card className="p-5">
            <h2 className="text-base font-semibold text-[var(--color-text)] mb-4">
              Dependency Checks
            </h2>
            {checkEntries.length === 0 ? (
              <p className="text-sm text-[var(--color-text-secondary)]">
                Health endpoint responded with status: <strong>{overallStatus}</strong>.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {checkEntries.map(([name, val]) => {
                  const obj = (typeof val === 'object' && val !== null ? val : { status: val }) as Record<string, unknown>;
                  const statusStr = String(obj.status ?? 'unknown').toLowerCase();
                  const ok = statusStr === 'up' || statusStr === 'ok' || statusStr === 'healthy' || statusStr === 'connected';
                  return (
                    <div
                      key={name}
                      className="flex items-center justify-between p-3.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40"
                    >
                      <div className="flex items-center gap-2.5">
                        {ok ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <XCircle className="w-5 h-5 text-rose-600" />
                        )}
                        <div>
                          <div className="font-medium capitalize text-[var(--color-text)]">{name}</div>
                          {obj.latencyMs !== undefined && (
                            <div className="text-xs text-[var(--color-text-muted)]">
                              Latency: {String(obj.latencyMs)} ms
                            </div>
                          )}
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium uppercase ${
                        ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {statusStr}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-[var(--color-primary)]" />
                <h2 className="text-base font-semibold text-[var(--color-text)]">
                  AI Data Engine &amp; Queue Health
                </h2>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                aiStatus?.geminiEnabled && aiStatus?.apiKeyConfigured
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}>
                {aiStatus?.geminiEnabled && aiStatus?.apiKeyConfigured ? 'GEMINI READY' : 'GEMINI DISABLED / UNCONFIGURED'}
              </span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <div className="p-3 rounded-lg bg-[var(--color-surface-secondary)]/50">
                <div className="text-xs text-[var(--color-text-muted)]">Discovery Model</div>
                <div className="font-medium text-[var(--color-text)]">{String(aiStatus?.discoveryModel ?? '—')}</div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--color-surface-secondary)]/50">
                <div className="text-xs text-[var(--color-text-muted)]">Pending AI Jobs</div>
                <div className="font-medium text-[var(--color-text)]">
                  {String(((aiStatus?.jobs as Record<string, unknown>) ?? {}).queued ?? 0)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--color-surface-secondary)]/50">
                <div className="text-xs text-[var(--color-text-muted)]">Running / Failed Jobs</div>
                <div className="font-medium text-[var(--color-text)]">
                  {String(((aiStatus?.jobs as Record<string, unknown>) ?? {}).running ?? 0)} /{' '}
                  {String(((aiStatus?.jobs as Record<string, unknown>) ?? {}).failed ?? 0)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[var(--color-surface-secondary)]/50">
                <div className="text-xs text-[var(--color-text-muted)]">Worker Queue</div>
                <div className="font-medium text-[var(--color-text)]">
                  {((aiStatus?.queue as Record<string, unknown>) ?? {}).connected ? 'Connected' : 'Unavailable'}
                </div>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
