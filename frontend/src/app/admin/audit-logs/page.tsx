'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  BulkDeleteToolbar,
  RowDeleteButton,
  useRowSelection,
} from '@/components/admin/bulk-delete-bar';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { adminService } from '@/services/admin.service';

function AuditLogsContent() {
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get('tab') === 'security' ? 'security' : 'audit';

  const [tab, setTab] = useState<'audit' | 'security'>(initialTab);
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);

  const auditQuery = useQuery({
    queryKey: ['admin-audit-logs', page, actionFilter],
    queryFn: () =>
      adminService.listAuditLogs({
        page,
        limit: 20,
        action: actionFilter.trim() || undefined,
      }),
    enabled: tab === 'audit',
  });

  const securityQuery = useQuery({
    queryKey: ['admin-security-events', page, actionFilter],
    queryFn: () =>
      adminService.listSecurityEvents({
        page,
        limit: 20,
        eventType: actionFilter.trim() || undefined,
      }),
    enabled: tab === 'security',
  });

  const queryClient = useQueryClient();
  const activeQuery = tab === 'audit' ? auditQuery : securityQuery;
  const rows = activeQuery.data?.data ?? [];
  const meta = activeQuery.data?.meta;

  const deleteBasePath =
    tab === 'audit' ? '/admin/audit-logs' : '/admin/security-events';
  const visibleIds = rows.map((r) => String(r.id ?? '')).filter(Boolean);
  const selection = useRowSelection(visibleIds);

  const deleteOneMutation = useMutation({
    mutationFn: (id: string) =>
      adminService.deleteEducationItem(deleteBasePath, id),
    onSuccess: () => {
      toast.success('Log entry deleted');
      selection.clearSelection();
      void queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      void queryClient.invalidateQueries({
        queryKey: ['admin-security-events'],
      });
    },
    onError: (e: Error) => toast.error(e.message || 'Delete failed'),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) =>
      adminService.bulkDeleteEducationItems(deleteBasePath, ids),
    onSuccess: (res) => {
      toast.success(`Deleted ${res.deletedCount} log entry(ies)`);
      selection.clearSelection();
      void queryClient.invalidateQueries({ queryKey: ['admin-audit-logs'] });
      void queryClient.invalidateQueries({
        queryKey: ['admin-security-events'],
      });
    },
    onError: (e: Error) => toast.error(e.message || 'Bulk delete failed'),
  });

  return (
    <div className="max-w-7xl space-y-4">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('audit');
              setPage(1);
            }}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              tab === 'audit'
                ? 'bg-[var(--color-primary)] text-white shadow-xs'
                : 'bg-white border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-indigo-200'
            }`}
          >
            Audit Logs
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('security');
              setPage(1);
            }}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              tab === 'security'
                ? 'bg-[var(--color-primary)] text-white shadow-xs'
                : 'bg-white border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-indigo-200'
            }`}
          >
            Security Events
          </button>
        </div>

        <Input
          placeholder={
            tab === 'audit' ? 'Filter by action...' : 'Filter by eventType...'
          }
          value={actionFilter}
          onChange={(e) => {
            setActionFilter(e.target.value);
            setPage(1);
          }}
          className="sm:w-64"
        />
      </div>

      {activeQuery.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : activeQuery.isError ? (
        <ErrorState
          message="Unable to load logs."
          onRetry={() => void activeQuery.refetch()}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No log entries found"
          description="Try clearing your filter or performing an action."
        />
      ) : (
        <div className="space-y-3">
          <BulkDeleteToolbar
            selectedCount={selection.selectedIds.length}
            totalCount={visibleIds.length}
            entityLabel={tab === 'audit' ? 'audit logs' : 'security events'}
            onDeleteSelected={() =>
              bulkDeleteMutation.mutateAsync(selection.selectedIds).then(() => {})
            }
            onDeleteAll={() =>
              bulkDeleteMutation.mutateAsync(visibleIds).then(() => {})
            }
            onClearSelection={selection.clearSelection}
            loading={bulkDeleteMutation.isPending}
          />
          <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--color-surface-secondary)] border-b border-[var(--color-border)] text-[var(--color-text-secondary)]">
                  <th className="w-10 py-2.5 px-3">
                    <input
                      type="checkbox"
                      aria-label="Select all logs"
                      checked={selection.allSelected}
                      onChange={selection.toggleAll}
                      className="h-3.5 w-3.5 rounded border-slate-300"
                    />
                  </th>
                  <th className="py-2.5 px-3 font-medium">
                    {tab === 'audit' ? 'Action' : 'Event Type'}
                  </th>
                  <th className="py-2.5 px-3 font-medium">
                    {tab === 'audit' ? 'Outcome' : 'Severity'}
                  </th>
                  <th className="py-2.5 px-3 font-medium">Details</th>
                  <th className="py-2.5 px-3 font-medium">Timestamp</th>
                  <th className="py-2.5 px-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {rows.map((r, i) => {
                  const id = String(r.id ?? '');
                  const label = String(r.action ?? r.eventType ?? 'log entry');
                  return (
                  <tr key={id || i}>
                    <td className="py-2.5 px-3">
                      {id && (
                        <input
                          type="checkbox"
                          aria-label={`Select ${label}`}
                          checked={selection.selectedSet.has(id)}
                          onChange={() => selection.toggleOne(id)}
                          className="h-3.5 w-3.5 rounded border-slate-300"
                        />
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-[var(--color-text)]">
                      {label}
                    </td>
                    <td className="py-2.5 px-3">
                      <Badge variant="neutral">
                        {String(r.outcome ?? r.severity ?? 'INFO')}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-3 text-[var(--color-text-secondary)]">
                      {String(
                        r.description ??
                          `${r.targetEntity ?? ''} ${r.targetRecordId ?? ''}`,
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-[var(--color-text-secondary)] whitespace-nowrap">
                      {r.createdAt
                        ? new Date(String(r.createdAt)).toLocaleString()
                        : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {id && (
                        <RowDeleteButton
                          itemName={label}
                          loading={deleteOneMutation.isPending}
                          onConfirm={() =>
                            deleteOneMutation.mutateAsync(id).then(() => {})
                          }
                        />
                      )}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="px-4 py-2.5 border-t border-[var(--color-border)] flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
              <span>
                Page {meta.page} of {meta.totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
        </div>
      )}
    </div>
  );
}

export default function AdminAuditLogsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <AuditLogsContent />
    </Suspense>
  );
}
