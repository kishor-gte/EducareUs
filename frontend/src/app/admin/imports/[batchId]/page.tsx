'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  GitMerge,
  RefreshCw,
  Rocket,
  Search,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { adminService } from '@/services/admin.service';

export default function AdminImportBatchReviewPage() {
  const { batchId } = useParams<{ batchId: string }>();
  const qc = useQueryClient();

  const [search, setSearch] = useState('');
  const [validationFilter, setValidationFilter] = useState('');
  const [reviewFilter, setReviewFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [detailRecord, setDetailRecord] = useState<Record<string, unknown> | null>(null);
  const [editJsonText, setEditJsonText] = useState('');
  const [mappingModalOpen, setMappingModalOpen] = useState(false);
  const [mappingEntityType, setMappingEntityType] = useState<'INSTITUTION' | 'PROGRAMME'>('INSTITUTION');
  const [mappingAliasText, setMappingAliasText] = useState('');
  const [mappingTargetId, setMappingTargetId] = useState('');
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);

  const {
    data: batchDetail,
    isLoading: batchLoading,
    error: batchError,
  } = useQuery({
    queryKey: ['admin-ai-batch-detail', batchId],
    queryFn: () => adminService.getAiBatchDetail(batchId),
    refetchInterval: (query) => {
      const st = String(query.state.data?.status ?? '');
      const stage = String(query.state.data?.currentStage ?? '');
      return st === 'QUEUED' || (st === 'PROCESSING' && stage !== 'READY_FOR_REVIEW' && stage !== 'PARTIALLY_PUBLISHED')
        ? 2500
        : false;
    },
  });

  const { data: recordsData, isLoading: recordsLoading } = useQuery({
    queryKey: ['admin-ai-batch-records', batchId, { search, validationFilter, reviewFilter, page }],
    queryFn: () =>
      adminService.getAiBatchRecords(batchId, {
        search: search || undefined,
        validationStatus: validationFilter || undefined,
        reviewStatus: reviewFilter || undefined,
        page,
        limit: 20,
      }),
  });

  const { data: lookups } = useQuery({
    queryKey: ['admin-ai-import-lookups'],
    queryFn: () => adminService.getAiImportLookups(),
    enabled: mappingModalOpen,
    staleTime: 5 * 60 * 1000,
  });

  const invalidateBatch = () => {
    qc.invalidateQueries({ queryKey: ['admin-ai-batch-detail', batchId] });
    qc.invalidateQueries({ queryKey: ['admin-ai-batch-records', batchId] });
    qc.invalidateQueries({ queryKey: ['admin-import-summary'] });
  };

  const approveMutation = useMutation({
    mutationFn: (payload: { recordIds?: string[]; approveAllValid?: boolean }) =>
      adminService.approveAiRecords(batchId, payload),
    onSuccess: (res) => {
      if (res.approvedCount === 0) {
        toast.info(
          '0 records approved. Ensure records are VALID and MAPPED (use Resolve Mappings first if any are UNMAPPED).',
        );
      } else {
        toast.success(`Approved ${res.approvedCount} record(s) for publishing`);
      }
      setSelectedIds([]);
      invalidateBatch();
    },
    onError: (e: Error) => toast.error(e.message || 'Approval failed'),
  });

  const rejectMutation = useMutation({
    mutationFn: (recordIds: string[]) =>
      adminService.rejectAiRecords(batchId, { recordIds, reason: 'Rejected by admin during review' }),
    onSuccess: (res) => {
      toast.success(`Rejected ${res.rejectedCount} record(s)`);
      setSelectedIds([]);
      invalidateBatch();
    },
    onError: (e: Error) => toast.error(e.message || 'Rejection failed'),
  });

  const saveEditMutation = useMutation({
    mutationFn: () => {
      const parsed = JSON.parse(editJsonText) as Record<string, unknown>;
      return adminService.updateAiStagingRecord(batchId, String(detailRecord!.id), parsed);
    },
    onSuccess: () => {
      toast.success('Record updated & re-validated');
      setDetailRecord(null);
      invalidateBatch();
    },
    onError: (e: Error) => toast.error(e.message || 'Invalid JSON or update failed'),
  });

  const resolveMappingMutation = useMutation({
    mutationFn: () =>
      adminService.resolveAiMapping(batchId, {
        entityType: mappingEntityType,
        aliasText: mappingAliasText,
        targetId: mappingTargetId,
        saveAlias: true,
      }),
    onSuccess: () => {
      toast.success('Reference mapping resolved & batch re-validated');
      setMappingModalOpen(false);
      setMappingAliasText('');
      setMappingTargetId('');
      invalidateBatch();
    },
    onError: (e: Error) => toast.error(e.message || 'Mapping failed'),
  });

  const publishMutation = useMutation({
    mutationFn: () => adminService.publishAiBatch(batchId),
    onSuccess: (res) => {
      toast.success(`Published ${res.publishedCount} record(s) to production`);
      setPublishConfirmOpen(false);
      invalidateBatch();
    },
    onError: (e: Error) => toast.error(e.message || 'Publication failed'),
  });

  const retryMutation = useMutation({
    mutationFn: () => adminService.retryAiBatch(batchId),
    onSuccess: () => {
      toast.success('Batch re-queued');
      invalidateBatch();
    },
    onError: (e: Error) => toast.error(e.message || 'Retry failed'),
  });

  const records = Array.isArray(recordsData?.data) ? recordsData.data : [];
  const meta = recordsData?.meta;
  const metrics = (batchDetail?.metrics ?? {}) as Record<string, number>;
  const docs = Array.isArray(batchDetail?.aiSourceDocuments)
    ? (batchDetail.aiSourceDocuments as Array<Record<string, unknown>>)
    : [];

  const exportCsv = () => {
    if (records.length === 0) {
      toast.info('No records available to export on the current view.');
      return;
    }
    const headers = ['rowIndex', 'validationStatus', 'reviewStatus', 'mappingStatus', 'normalizedPayload'];
    const lines = [
      headers.join(','),
      ...records.map((r) =>
        [
          r.rowIndex,
          r.validationStatus,
          r.reviewStatus,
          r.mappingStatus,
          `"${JSON.stringify(r.normalizedPayload).replace(/"/g, '""')}"`,
        ].join(','),
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${String(batchDetail?.batchCode ?? 'batch')}-records.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${records.length} record(s) to CSV`);
  };

  if (batchLoading) {
    return <div className="h-48 rounded-xl bg-[var(--color-surface-secondary)] animate-pulse" />;
  }

  if (batchError || !batchDetail) {
    return (
      <Card className="p-8 text-center space-y-3">
        <XCircle className="w-8 h-8 text-[var(--color-error)] mx-auto" />
        <h1 className="text-lg font-bold text-[var(--color-text)]">
          Import Batch Not Found
        </h1>
        <p className="text-xs text-[var(--color-text-secondary)]">
          This import batch does not exist or has been removed.
        </p>
        <div>
          <Link href="/admin/imports">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Back to Official Data Imports
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Link
            href="/admin/imports"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Official Data Imports
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
            {String(batchDetail?.batchCode ?? 'Import Batch')}
          </h1>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Type: {String(batchDetail?.importType ?? 'MANUAL')} · Stage: {String(batchDetail?.currentStage ?? batchDetail?.status ?? '—')} · Progress: {String(batchDetail?.progressPercent ?? 0)}%
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setMappingModalOpen(true)}>
            <GitMerge className="w-4 h-4 mr-1.5" />
            Resolve Mappings
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => approveMutation.mutate({ approveAllValid: true })}
            disabled={approveMutation.isPending}
          >
            <CheckCircle2 className="w-4 h-4 mr-1.5" />
            Approve All Valid
          </Button>
          <Button
            size="sm"
            disabled={(metrics.approved ?? 0) === 0 || publishMutation.isPending}
            onClick={() => setPublishConfirmOpen(true)}
          >
            <Rocket className="w-4 h-4 mr-1.5" />
            Publish Approved ({metrics.approved ?? 0})
          </Button>
          {batchDetail?.status === 'FAILED' && (
            <Button variant="outline" size="sm" onClick={() => retryMutation.mutate()}>
              <RefreshCw className="w-4 h-4 mr-1.5" /> Retry
            </Button>
          )}
        </div>
      </div>

      {/* Live Progress Bar */}
      <Card className="p-3.5">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-medium text-[var(--color-text)]">
            Processing Stage: {String(batchDetail?.currentStage ?? '—')}
          </span>
          <span className="text-[var(--color-text-secondary)]">
            {String(batchDetail?.progressPercent ?? 0)}%
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
          <div
            className="h-full bg-[var(--color-primary)] transition-all"
            style={{ width: `${Number(batchDetail?.progressPercent ?? 0)}%` }}
          />
        </div>
      </Card>

      {/* Compact Staging Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {[
          { label: 'Total', val: metrics.total ?? 0, cls: 'text-[var(--color-text)]' },
          { label: 'Valid', val: metrics.valid ?? 0, cls: 'text-emerald-700' },
          { label: 'Invalid', val: metrics.invalid ?? 0, cls: 'text-rose-700' },
          { label: 'Duplicates', val: metrics.duplicate ?? 0, cls: 'text-amber-700' },
          { label: 'Unmapped', val: metrics.unmapped ?? 0, cls: 'text-orange-700' },
          { label: 'Conflicts', val: metrics.conflicting ?? 0, cls: 'text-purple-700' },
          { label: 'Approved', val: metrics.approved ?? 0, cls: 'text-indigo-700' },
          { label: 'Published', val: metrics.published ?? 0, cls: 'text-emerald-800' },
        ].map((m) => (
          <Card key={m.label} className="p-2.5">
            <div className="text-[11px] text-[var(--color-text-muted)]">{m.label}</div>
            <div className={`text-lg font-bold ${m.cls}`}>{m.val}</div>
          </Card>
        ))}
      </div>

      {/* Source Documents */}
      {docs.length > 0 && (
        <Card className="p-3.5">
          <div className="text-xs font-semibold text-[var(--color-text)] mb-2">Selected Official Sources</div>
          <div className="flex flex-wrap gap-2">
            {docs.map((d) => (
              <div key={String(d.id)} className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-[var(--color-border)] text-xs">
                <span>{String(d.title)}</span>
                <span className="text-[var(--color-text-muted)]">({String(d.retrievalStatus)})</span>
                {d.sourceUrl ? (
                  <a href={String(d.sourceUrl)} target="_blank" rel="noreferrer" className="text-[var(--color-primary)]">
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : null}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Filters & Bulk Actions */}
      <Card className="p-3.5 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <Input
              className="pl-9"
              placeholder="Search institution or programme..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <Select value={validationFilter} onChange={(e) => { setValidationFilter(e.target.value); setPage(1); }}>
            <option value="">All Validation Statuses</option>
            <option value="VALID">VALID</option>
            <option value="INVALID">INVALID</option>
            <option value="UNMAPPED">UNMAPPED</option>
            <option value="DUPLICATE">DUPLICATE</option>
            <option value="CONFLICTING">CONFLICTING</option>
          </Select>
          <Select value={reviewFilter} onChange={(e) => { setReviewFilter(e.target.value); setPage(1); }}>
            <option value="">All Review Statuses</option>
            <option value="PENDING">PENDING</option>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="PUBLISHED">PUBLISHED</option>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--color-border)]">
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={selectedIds.length === 0 || approveMutation.isPending}
              onClick={() => approveMutation.mutate({ recordIds: selectedIds })}
            >
              <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
              Approve Selected ({selectedIds.length})
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={selectedIds.length === 0 || rejectMutation.isPending}
              onClick={() => rejectMutation.mutate(selectedIds)}
            >
              <XCircle className="w-3.5 h-3.5 mr-1" />
              Reject Selected ({selectedIds.length})
            </Button>
          </div>
          <Button size="sm" variant="outline" onClick={exportCsv} disabled={records.length === 0}>
            <Download className="w-3.5 h-3.5 mr-1" /> Export CSV
          </Button>
        </div>
      </Card>

      {/* Records Table */}
      {recordsLoading ? (
        <div className="h-40 rounded-lg bg-[var(--color-surface-secondary)] animate-pulse" />
      ) : records.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[var(--color-text-secondary)]">
          No extracted records found for the current filters.
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] text-left">
                <tr>
                  <th className="px-3 py-2.5 w-8">
                    <input
                      type="checkbox"
                      checked={records.length > 0 && selectedIds.length === records.length}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? records.map((r) => String(r.id)) : [])
                      }
                    />
                  </th>
                  <th className="px-3 py-2.5">#</th>
                  <th className="px-3 py-2.5">Record Summary</th>
                  <th className="px-3 py-2.5">Validation</th>
                  <th className="px-3 py-2.5">Mapping</th>
                  <th className="px-3 py-2.5">Review</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {records.map((rec) => {
                  const id = String(rec.id);
                  const norm = (rec.normalizedPayload ?? {}) as Record<string, unknown>;
                  const valStatus = String(rec.validationStatus ?? 'PENDING');
                  const revStatus = String(rec.reviewStatus ?? 'PENDING');
                  const mapStatus = String(rec.mappingStatus ?? 'UNMAPPED');

                  return (
                    <tr key={id} className="hover:bg-[var(--color-surface-secondary)]/40">
                      <td className="px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked ? [...prev, id] : prev.filter((x) => x !== id),
                            )
                          }
                        />
                      </td>
                      <td className="px-3 py-2.5 text-xs text-[var(--color-text-muted)]">
                        {String(rec.rowIndex)}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-[var(--color-text)]">
                          {String(norm.institutionName ?? norm.eventName ?? '—')}
                        </div>
                        <div className="text-xs text-[var(--color-text-secondary)]">
                          {rec.importType === 'HISTORICAL_CUTOFFS' &&
                            `${String(norm.programmeName ?? '—')} · ${String(norm.quota ?? '')} / ${String(norm.category ?? '')} · Rank: ${String(norm.openingRank ?? '—')} – ${String(norm.closingRank ?? '—')}`}
                          {rec.importType === 'SEAT_MATRICES' &&
                            `${String(norm.programmeName ?? '—')} · Sanctioned: ${String(norm.totalSanctionedSeats ?? '—')}`}
                          {rec.importType === 'EXAMINATION_SCHEDULES' &&
                            `${String(norm.eventType ?? '')} · ${String(norm.startDate ?? 'TBD')}`}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          valStatus === 'VALID'
                            ? 'bg-emerald-100 text-emerald-800'
                            : valStatus === 'INVALID'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                        }`}>
                          {valStatus}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-xs">{mapStatus}</td>
                      <td className="px-3 py-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          revStatus === 'PUBLISHED' || revStatus === 'APPROVED'
                            ? 'bg-indigo-100 text-indigo-800'
                            : revStatus === 'REJECTED'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-slate-100 text-slate-700'
                        }`}>
                          {revStatus}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setDetailRecord(rec);
                            setEditJsonText(JSON.stringify(norm, null, 2));
                          }}
                        >
                          View / Edit
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-[var(--color-text-secondary)]">
            Page {meta.page} of {meta.totalPages} ({meta.total} total)
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button size="sm" variant="outline" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Record Detail & Edit Modal */}
      <Modal
        open={Boolean(detailRecord)}
        onClose={() => setDetailRecord(null)}
        title={`Staging Record #${String(detailRecord?.rowIndex ?? '')}`}
      >
        <div className="space-y-3">
          {Array.isArray(detailRecord?.validationErrors) &&
            (detailRecord.validationErrors as Array<{ field: string; message: string }>).length > 0 && (
              <div className="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1">
                {(detailRecord.validationErrors as Array<{ field: string; message: string }>).map((er, i) => (
                  <div key={i}>
                    <strong>{er.field}:</strong> {er.message}
                  </div>
                ))}
              </div>
            )}
          <div className="text-xs text-[var(--color-text-secondary)]">
            Extraction Method: {String(detailRecord?.extractionMethod ?? '—')} · Page: {String(detailRecord?.sourcePage ?? '—')}
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--color-text)] mb-1">
              Normalized Payload (JSON)
            </label>
            <textarea
              className="w-full h-48 p-2.5 text-xs font-mono border border-[var(--color-border)] rounded-md"
              value={editJsonText}
              onChange={(e) => setEditJsonText(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDetailRecord(null)}>Close</Button>
            <Button disabled={saveEditMutation.isPending} onClick={() => saveEditMutation.mutate()}>
              Save &amp; Re-validate
            </Button>
          </div>
        </div>
      </Modal>

      {/* Resolve Unmapped Records Modal */}
      <Modal
        open={mappingModalOpen}
        onClose={() => setMappingModalOpen(false)}
        title="Resolve Unmapped Reference & Save Alias"
      >
        <div className="space-y-3">
          <Select
            value={mappingEntityType}
            onChange={(e) => {
              setMappingEntityType(e.target.value as 'INSTITUTION' | 'PROGRAMME');
              setMappingTargetId('');
            }}
          >
            <option value="INSTITUTION">Institution</option>
            <option value="PROGRAMME">Programme</option>
          </Select>
          <Input
            placeholder="Exact extracted name / alias from document *"
            value={mappingAliasText}
            onChange={(e) => setMappingAliasText(e.target.value)}
          />
          <Select value={mappingTargetId} onChange={(e) => setMappingTargetId(e.target.value)}>
            <option value="">Select Target Database Record *</option>
            {mappingEntityType === 'INSTITUTION'
              ? lookups?.institutions?.map((i) => (
                  <option key={i.id} value={i.id}>{i.canonicalName}</option>
                ))
              : lookups?.programmes?.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                ))}
          </Select>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setMappingModalOpen(false)}>Cancel</Button>
            <Button
              disabled={!mappingAliasText.trim() || !mappingTargetId || resolveMappingMutation.isPending}
              onClick={() => resolveMappingMutation.mutate()}
            >
              Resolve &amp; Re-validate
            </Button>
          </div>
        </div>
      </Modal>

      {/* Publish Confirmation Modal */}
      <Modal
        open={publishConfirmOpen}
        onClose={() => setPublishConfirmOpen(false)}
        title="Confirm Publication"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--color-text)]">
            You are about to publish <strong>{metrics.approved ?? 0}</strong> validated{' '}
            <strong>{String(batchDetail?.importType ?? '')}</strong> record(s). These records will become available in the corresponding production modules.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPublishConfirmOpen(false)}>Cancel</Button>
            <Button disabled={publishMutation.isPending} onClick={() => publishMutation.mutate()}>
              {publishMutation.isPending ? 'Publishing...' : 'Confirm & Publish'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
