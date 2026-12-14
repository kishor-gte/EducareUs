'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Database, Globe, Play, Plus, Search, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { adminService } from '@/services/admin.service';

type ResourceKey = 'batches' | 'sources';

export default function AdminImportsPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<ResourceKey>('batches');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);

  const [batchForm, setBatchForm] = useState({
    dataSourceId: '',
    academicSessionId: '',
    batchCode: '',
    totalRows: '',
  });
  const [sourceForm, setSourceForm] = useState({
    code: '',
    name: '',
    shortName: '',
    organisationName: '',
    sourceCategory: 'COUNSELLING_AUTHORITY',
    officialDomain: '',
    officialUrl: '',
    jurisdictionScope: 'NATIONAL',
    stateId: '',
  });

  const { data: lookups } = useQuery({
    queryKey: ['admin-import-lookups'],
    queryFn: () => adminService.getImportLookups(),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-imports', tab, { search, statusFilter, page }],
    queryFn: () =>
      adminService.listImportItems(tab, {
        search: search || undefined,
        status: tab === 'batches' && statusFilter ? statusFilter : undefined,
        page,
        limit: 15,
      }),
  });

  const createMutation = useMutation({
    mutationFn: () => {
      if (tab === 'batches') {
        return adminService.createImportItem('batches', {
          dataSourceId: batchForm.dataSourceId,
          academicSessionId: batchForm.academicSessionId || undefined,
          batchCode: batchForm.batchCode || undefined,
          totalRows: batchForm.totalRows ? Number(batchForm.totalRows) : 0,
        });
      }
      return adminService.createImportItem('sources', {
        code: sourceForm.code,
        name: sourceForm.name,
        shortName: sourceForm.shortName || undefined,
        organisationName: sourceForm.organisationName,
        sourceCategory: sourceForm.sourceCategory,
        officialDomain: sourceForm.officialDomain || undefined,
        officialUrl: sourceForm.officialUrl || undefined,
        jurisdictionScope: sourceForm.jurisdictionScope,
        stateId: sourceForm.stateId || undefined,
      });
    },
    onSuccess: () => {
      toast.success(tab === 'batches' ? 'Import batch created' : 'Data source registered');
      setCreateOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-imports'] });
      qc.invalidateQueries({ queryKey: ['admin-import-lookups'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to save'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      adminService.updateImportItem(tab, id, payload),
    onSuccess: () => {
      toast.success('Updated successfully');
      qc.invalidateQueries({ queryKey: ['admin-imports'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Update failed'),
  });

  const items = Array.isArray(data?.data) ? data.data : [];
  const meta = data?.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text)]">Official Data Imports</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Manage official data sources (MCC, NTA, NMC, AISHE, NIRF) and controlled import batches.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4 mr-1.5" />
          {tab === 'batches' ? 'New Import Batch' : 'Register Source'}
        </Button>
      </div>

      <div className="flex gap-2 border-b border-[var(--color-border)] pb-2">
        {[
          { key: 'batches' as ResourceKey, label: 'Import Batches', icon: Database },
          { key: 'sources' as ResourceKey, label: 'Official Data Sources', icon: Globe },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => { setTab(t.key); setPage(1); }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className={`relative ${tab === 'batches' ? 'md:col-span-2' : 'md:col-span-3'}`}>
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <Input
              className="pl-9"
              placeholder={`Search ${tab}...`}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          {tab === 'batches' && (
            <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="">All Statuses</option>
              <option value="QUEUED">QUEUED</option>
              <option value="PROCESSING">PROCESSING</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="PARTIAL_FAILURE">PARTIAL_FAILURE</option>
              <option value="FAILED">FAILED</option>
            </Select>
          )}
        </div>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 w-full rounded-xl bg-[var(--color-surface-secondary)] animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="font-medium text-[var(--color-text)]">No {tab} found</p>
          <p className="text-sm text-[var(--color-text-secondary)] mt-1">
            Register an official data source or start a new import batch.
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] text-left">
                <tr>
                  {tab === 'batches' ? (
                    <>
                      <th className="px-4 py-3 font-medium">Batch Code / Source</th>
                      <th className="px-4 py-3 font-medium">Rows (Succeeded / Total)</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </>
                  ) : (
                    <>
                      <th className="px-4 py-3 font-medium">Source / Code</th>
                      <th className="px-4 py-3 font-medium">Organisation &amp; Scope</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {items.map((item) => {
                  const id = String(item.id);
                  if (tab === 'batches') {
                    const src = item.dataSource as { shortName?: string; name?: string } | null;
                    const sess = item.academicSession as { name?: string } | null;
                    const status = String(item.status ?? 'QUEUED');
                    return (
                      <tr key={id} className="hover:bg-[var(--color-surface-secondary)]/50">
                        <td className="px-4 py-3">
                          <div className="font-medium text-[var(--color-text)]">{String(item.batchCode)}</div>
                          <div className="text-xs text-[var(--color-text-muted)]">
                            {src?.shortName ?? src?.name ?? '—'} {sess?.name ? `· ${sess.name}` : ''}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                          {String(item.succeededRows ?? 0)} / {String(item.totalRows ?? 0)}
                          {Number(item.failedRows ?? 0) > 0 && (
                            <span className="ml-2 text-xs text-rose-600">({String(item.failedRows)} failed)</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            status === 'COMPLETED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : status === 'FAILED'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}>
                            {status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-2">
                          {status === 'QUEUED' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateMutation.mutate({ id, payload: { status: 'PROCESSING' } })}
                            >
                              <Play className="w-3.5 h-3.5 mr-1" />
                              Start
                            </Button>
                          )}
                          {(status === 'QUEUED' || status === 'PROCESSING') && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  updateMutation.mutate({
                                    id,
                                    payload: {
                                      status: 'COMPLETED',
                                      processedRows: Number(item.totalRows ?? 0),
                                      succeededRows: Number(item.totalRows ?? 0),
                                    },
                                  })
                                }
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                                Complete
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateMutation.mutate({ id, payload: { status: 'FAILED' } })}
                              >
                                <XCircle className="w-3.5 h-3.5 mr-1" />
                                Fail
                              </Button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  }

                  const isActive = Boolean(item.isActive ?? true);
                  return (
                    <tr key={id} className="hover:bg-[var(--color-surface-secondary)]/50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-[var(--color-text)]">{String(item.name)}</div>
                        <div className="text-xs text-[var(--color-text-muted)]">{String(item.code)}</div>
                      </td>
                      <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                        <div>{String(item.organisationName ?? '—')}</div>
                        <div className="text-xs text-[var(--color-text-muted)]">{String(item.jurisdictionScope ?? 'NATIONAL')}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {isActive ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateMutation.mutate({ id, payload: { isActive: !isActive } })}
                        >
                          {isActive ? 'Deactivate' : 'Activate'}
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

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={tab === 'batches' ? 'Create Import Batch' : 'Register Official Data Source'}
      >
        {tab === 'batches' ? (
          <div className="space-y-3">
            <Select value={batchForm.dataSourceId} onChange={(e) => setBatchForm({ ...batchForm, dataSourceId: e.target.value })}>
              <option value="">Select Official Data Source *</option>
              {lookups?.dataSources?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <Select value={batchForm.academicSessionId} onChange={(e) => setBatchForm({ ...batchForm, academicSessionId: e.target.value })}>
              <option value="">Select Academic Session (optional)</option>
              {lookups?.academicSessions?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <Input placeholder="Batch Code (auto-generated if blank)" value={batchForm.batchCode} onChange={(e) => setBatchForm({ ...batchForm, batchCode: e.target.value })} />
            <Input type="number" placeholder="Expected Total Rows" value={batchForm.totalRows} onChange={(e) => setBatchForm({ ...batchForm, totalRows: e.target.value })} />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button disabled={!batchForm.dataSourceId || createMutation.isPending} onClick={() => createMutation.mutate()}>
                Create Batch
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <Input placeholder="Code * (e.g., MCC_UG)" value={sourceForm.code} onChange={(e) => setSourceForm({ ...sourceForm, code: e.target.value })} />
            <Input placeholder="Source Name *" value={sourceForm.name} onChange={(e) => setSourceForm({ ...sourceForm, name: e.target.value })} />
            <Input placeholder="Organisation Name *" value={sourceForm.organisationName} onChange={(e) => setSourceForm({ ...sourceForm, organisationName: e.target.value })} />
            <Select value={sourceForm.sourceCategory} onChange={(e) => setSourceForm({ ...sourceForm, sourceCategory: e.target.value })}>
              <option value="COUNSELLING_AUTHORITY">Counselling Authority</option>
              <option value="EXAM_AUTHORITY">Examination Authority</option>
              <option value="REGULATOR">Regulator (NMC/DCI/PCI/INC)</option>
              <option value="GOVERNMENT_PORTAL">Government Portal (AISHE/NIRF)</option>
            </Select>
            <Select value={sourceForm.jurisdictionScope} onChange={(e) => setSourceForm({ ...sourceForm, jurisdictionScope: e.target.value })}>
              <option value="NATIONAL">National</option>
              <option value="STATE">State</option>
            </Select>
            <Input placeholder="Official URL (e.g., https://mcc.nic.in)" value={sourceForm.officialUrl} onChange={(e) => setSourceForm({ ...sourceForm, officialUrl: e.target.value })} />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button
                disabled={!sourceForm.code || !sourceForm.name || !sourceForm.organisationName || createMutation.isPending}
                onClick={() => createMutation.mutate()}
              >
                Register Source
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
