'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, BookOpen, CheckCircle2, Eye, Layers, Plus, Search, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { AcademicAiPanel } from '@/components/admin/academic-ai-panel';
import {
  BulkDeleteToolbar,
  RowDeleteButton,
  useRowSelection,
} from '@/components/admin/bulk-delete-bar';
import { Select } from '@/components/ui/select';
import { adminService } from '@/services/admin.service';

type ResourceKey = 'programmes' | 'qualifications' | 'levels' | 'streams' | 'disciplines';

export default function AdminAcademicsPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<ResourceKey>('programmes');
  const [search, setSearch] = useState('');
  const [educationLevelId, setEducationLevelId] = useState('');
  const [streamId, setStreamId] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [formLevelId, setFormLevelId] = useState('');
  const [formQualId, setFormQualId] = useState('');
  const [formQualCatId, setFormQualCatId] = useState('');
  const [formStreamId, setFormStreamId] = useState('');
  const [formDisciplineId, setFormDisciplineId] = useState('');

  const { data: lookups } = useQuery({
    queryKey: ['admin-academic-lookups'],
    queryFn: () => adminService.getAcademicLookups(),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-academics', tab, { search, educationLevelId, streamId, page }],
    queryFn: () =>
      adminService.listAcademicItems(tab, {
        search,
        educationLevelId: tab === 'programmes' ? educationLevelId : undefined,
        streamId: tab === 'programmes' ? streamId : undefined,
        page,
        limit: 15,
      }),
  });

  const createMutation = useMutation({
    mutationFn: () => {
      if (tab === 'programmes') {
        return adminService.createAcademicItem('programmes', {
          code,
          name,
          shortName: shortName || undefined,
          educationLevelId: formLevelId,
          qualificationId: formQualId,
          streamId: formStreamId || undefined,
          disciplineId: formDisciplineId || undefined,
        });
      }
      if (tab === 'qualifications') {
        return adminService.createAcademicItem('qualifications', {
          code,
          name,
          shortName: shortName || undefined,
          qualificationCategoryId: formQualCatId,
          educationLevelId: formLevelId,
        });
      }
      return adminService.createAcademicItem(tab, { code, name });
    },
    onSuccess: () => {
      toast.success('Created successfully');
      setCreateOpen(false);
      setCode('');
      setName('');
      setShortName('');
      qc.invalidateQueries({ queryKey: ['admin-academics'] });
      qc.invalidateQueries({ queryKey: ['admin-academic-lookups'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Creation failed'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      adminService.updateAcademicItem(tab, id, payload),
    onSuccess: () => {
      toast.success('Updated successfully');
      qc.invalidateQueries({ queryKey: ['admin-academics'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Update failed'),
  });

  const items = Array.isArray(data?.data) ? data.data : [];
  const meta = data?.meta;

  const deleteBasePath = `/admin/academics/${tab}`;
  const visibleIds = items.map((item) => String(item.id));
  const selection = useRowSelection(visibleIds);

  const deleteOneMutation = useMutation({
    mutationFn: (id: string) =>
      adminService.deleteEducationItem(deleteBasePath, id),
    onSuccess: () => {
      toast.success('Deleted successfully');
      selection.clearSelection();
      qc.invalidateQueries({ queryKey: ['admin-academics'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Delete failed'),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) =>
      adminService.bulkDeleteEducationItems(deleteBasePath, ids),
    onSuccess: (res) => {
      toast.success(`Deleted ${res.deletedCount} record(s)`);
      selection.clearSelection();
      qc.invalidateQueries({ queryKey: ['admin-academics'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Bulk delete failed'),
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">Academic Taxonomy</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Manage programmes, education levels, streams, and disciplines across all Indian pathways.
          </p>
        </div>
        {tab === 'programmes' ? (
          <Link href="/admin/academics/programmes/new">
            <Button>
              <Plus className="w-4 h-4 mr-1.5" />
              Add Programme
            </Button>
          </Link>
        ) : (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4 mr-1.5" />
            Add {tab === 'qualifications' ? 'Qualification' : tab === 'levels' ? 'Level' : tab === 'streams' ? 'Stream' : 'Discipline'}
          </Button>
        )}
      </div>

      <AcademicAiPanel />

      <div className="flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-2">
        {[
          { key: 'programmes' as ResourceKey, label: 'Programmes', icon: BookOpen },
          { key: 'qualifications' as ResourceKey, label: 'Qualifications', icon: Award },
          { key: 'levels' as ResourceKey, label: 'Education Levels', icon: Layers },
          { key: 'streams' as ResourceKey, label: 'Streams', icon: Sparkles },
          { key: 'disciplines' as ResourceKey, label: 'Disciplines', icon: BookOpen },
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
          <div className={`relative ${tab === 'programmes' ? '' : 'md:col-span-3'}`}>
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <Input
              className="pl-9"
              placeholder={`Search ${tab}...`}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          {tab === 'programmes' && (
            <>
              <Select
                value={educationLevelId}
                onChange={(e) => { setEducationLevelId(e.target.value); setPage(1); }}
              >
                <option value="">All Education Levels</option>
                {lookups?.educationLevels?.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </Select>
              <Select
                value={streamId}
                onChange={(e) => { setStreamId(e.target.value); setPage(1); }}
              >
                <option value="">All Streams</option>
                {lookups?.streams?.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
            </>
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
            Try adjusting your filters or add a new record.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          <BulkDeleteToolbar
            selectedCount={selection.selectedIds.length}
            totalCount={visibleIds.length}
            entityLabel={tab}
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
              <table className="w-full text-sm">
                <thead className="bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] text-left">
                  <tr>
                    <th className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label="Select all"
                        checked={selection.allSelected}
                        onChange={selection.toggleAll}
                        className="h-4 w-4 rounded border-slate-300"
                      />
                    </th>
                    <th className="px-4 py-3 font-medium">Code / Name</th>
                  {tab === 'programmes' && <th className="px-4 py-3 font-medium">Level &amp; Stream</th>}
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {items.map((item) => {
                  const id = String(item.id);
                  const itemCode = String(item.code ?? '');
                  const itemName = String(item.name ?? '');
                  const isActive = Boolean(item.isActive ?? true);
                  const verStatus = item.verificationStatus ? String(item.verificationStatus) : null;
                  const pubStatus = item.publicationStatus ? String(item.publicationStatus) : null;
                  const levelObj = item.educationLevel as { name?: string } | null;
                  const streamObj = item.stream as { name?: string } | null;

                  return (
                    <tr key={id} className="hover:bg-[var(--color-surface-secondary)]/50">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${itemName}`}
                          checked={selection.selectedSet.has(id)}
                          onChange={() => selection.toggleOne(id)}
                          className="h-4 w-4 rounded border-slate-300"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[var(--color-text)]">{itemName}</div>
                        <div className="text-xs text-[var(--color-text-muted)]">{itemCode}</div>
                      </td>
                      {tab === 'programmes' && (
                        <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                          <div>{levelObj?.name ?? '—'}</div>
                          <div className="text-xs text-[var(--color-text-muted)]">{streamObj?.name ?? 'General'}</div>
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {isActive ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                          {verStatus && (
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              verStatus === 'VERIFIED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {verStatus}
                            </span>
                          )}
                          {pubStatus && (
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              pubStatus === 'PUBLISHED' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-700'
                            }`}>
                              {pubStatus}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        {tab === 'programmes' && (
                          <>
                            <Link href={`/admin/academics/programmes/${id}`}>
                              <Button size="sm" variant="outline">
                                <Eye className="w-3.5 h-3.5 mr-1" />
                                View
                              </Button>
                            </Link>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                updateMutation.mutate({
                                  id,
                                  payload: { verificationStatus: verStatus === 'VERIFIED' ? 'UNVERIFIED' : 'VERIFIED' },
                                })
                              }
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                              {verStatus === 'VERIFIED' ? 'Unverify' : 'Verify'}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                updateMutation.mutate({
                                  id,
                                  payload: { publicationStatus: pubStatus === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' },
                                })
                              }
                            >
                              {pubStatus === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                            </Button>
                          </>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateMutation.mutate({ id, payload: { isActive: !isActive } })}
                        >
                          {isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                        <RowDeleteButton
                          itemName={itemName || itemCode || 'record'}
                          loading={deleteOneMutation.isPending}
                          onConfirm={() =>
                            deleteOneMutation.mutateAsync(id).then(() => {})
                          }
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
        </div>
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
        title={`Add ${tab === 'programmes' ? 'Programme' : tab === 'qualifications' ? 'Qualification' : tab === 'levels' ? 'Education Level' : tab === 'streams' ? 'Stream' : 'Discipline'}`}
      >
        <div className="space-y-3">
          <Input placeholder="Code * (e.g., MBBS)" value={code} onChange={(e) => setCode(e.target.value)} />
          <Input placeholder="Name *" value={name} onChange={(e) => setName(e.target.value)} />
          {tab === 'qualifications' && (
            <>
              <Input placeholder="Short Name (e.g., MBBS)" value={shortName} onChange={(e) => setShortName(e.target.value)} />
              <Select value={formQualCatId} onChange={(e) => setFormQualCatId(e.target.value)}>
                <option value="">Select Qualification Category *</option>
                {lookups?.qualificationCategories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
              <Select value={formLevelId} onChange={(e) => setFormLevelId(e.target.value)}>
                <option value="">Select Education Level *</option>
                {lookups?.educationLevels?.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </Select>
            </>
          )}
          {tab === 'programmes' && (
            <>
              <Input placeholder="Short Name" value={shortName} onChange={(e) => setShortName(e.target.value)} />
              <Select value={formLevelId} onChange={(e) => setFormLevelId(e.target.value)}>
                <option value="">Select Education Level *</option>
                {lookups?.educationLevels?.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </Select>
              <Select value={formQualId} onChange={(e) => setFormQualId(e.target.value)}>
                <option value="">Select Qualification *</option>
                {lookups?.qualifications?.map((q) => <option key={q.id} value={q.id}>{q.name}</option>)}
              </Select>
              {(!lookups?.qualifications || lookups.qualifications.length === 0) && (
                <p className="text-xs text-amber-700">
                  No qualifications found yet.{' '}
                  <button
                    type="button"
                    className="underline font-medium"
                    onClick={() => { setCreateOpen(false); setTab('qualifications'); }}
                  >
                    Add a Qualification first
                  </button>
                  .
                </p>
              )}
              <Select value={formStreamId} onChange={(e) => setFormStreamId(e.target.value)}>
                <option value="">Select Stream (optional)</option>
                {lookups?.streams?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
              <Select value={formDisciplineId} onChange={(e) => setFormDisciplineId(e.target.value)}>
                <option value="">Select Discipline (optional)</option>
                {lookups?.disciplines?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button
              disabled={
                !code ||
                !name ||
                (tab === 'programmes' && (!formLevelId || !formQualId)) ||
                (tab === 'qualifications' && (!formLevelId || !formQualCatId)) ||
                createMutation.isPending
              }
              onClick={() => createMutation.mutate()}
            >
              Create
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
