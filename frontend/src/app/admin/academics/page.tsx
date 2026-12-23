'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Edit2,
  ExternalLink,
  Layers,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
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

type ResourceKey =
  | 'programmes'
  | 'qualifications'
  | 'levels'
  | 'streams'
  | 'disciplines';

interface TaxonomyFormState {
  code: string;
  name: string;
  shortName: string;
  description: string;
  hierarchyOrder: string;
  isPostClass10: boolean;
  sortOrder: string;
  isInterdisciplinary: boolean;
  qualificationCategoryId: string;
  educationLevelId: string;
}

const EMPTY_FORM: TaxonomyFormState = {
  code: '',
  name: '',
  shortName: '',
  description: '',
  hierarchyOrder: '0',
  isPostClass10: true,
  sortOrder: '0',
  isInterdisciplinary: false,
  qualificationCategoryId: '',
  educationLevelId: '',
};

export default function AdminAcademicsPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<ResourceKey>('programmes');
  const [search, setSearch] = useState('');
  const [educationLevelId, setEducationLevelId] = useState('');
  const [streamId, setStreamId] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TaxonomyFormState>(EMPTY_FORM);

  const { data: lookups } = useQuery({
    queryKey: ['admin-academic-lookups'],
    queryFn: () => adminService.getAcademicLookups(),
  });

  const { data, isLoading } = useQuery({
    queryKey: [
      'admin-academics',
      tab,
      { search, educationLevelId, streamId, page },
    ],
    queryFn: () =>
      adminService.listAcademicItems(tab, {
        search,
        educationLevelId: tab === 'programmes' ? educationLevelId : undefined,
        streamId: tab === 'programmes' ? streamId : undefined,
        page,
        limit: 15,
      }),
  });

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (item: Record<string, unknown>) => {
    setEditingId(String(item.id));
    setForm({
      code: String(item.code ?? ''),
      name: String(item.name ?? ''),
      shortName: String(item.shortName ?? ''),
      description: String(item.description ?? ''),
      hierarchyOrder: String(item.hierarchyOrder ?? 0),
      isPostClass10: Boolean(item.isPostClass10 ?? true),
      sortOrder: String(item.sortOrder ?? 0),
      isInterdisciplinary: Boolean(item.isInterdisciplinary ?? false),
      qualificationCategoryId: String(
        item.qualificationCategoryId ??
          (item.category as { id?: string } | undefined)?.id ??
          '',
      ),
      educationLevelId: String(
        item.educationLevelId ??
          (item.educationLevel as { id?: string } | undefined)?.id ??
          '',
      ),
    });
    setModalOpen(true);
  };

  const buildPayload = (isEdit: boolean): Record<string, unknown> => {
    if (tab === 'levels') {
      return {
        ...(!isEdit ? { code: form.code.trim() } : {}),
        name: form.name.trim(),
        hierarchyOrder: Number(form.hierarchyOrder) || 0,
        isPostClass10: form.isPostClass10,
        description: form.description.trim() || undefined,
      };
    }
    if (tab === 'streams') {
      return {
        ...(!isEdit ? { code: form.code.trim() } : {}),
        name: form.name.trim(),
        sortOrder: Number(form.sortOrder) || 0,
        description: form.description.trim() || undefined,
      };
    }
    if (tab === 'disciplines') {
      return {
        ...(!isEdit ? { code: form.code.trim() } : {}),
        name: form.name.trim(),
        isInterdisciplinary: form.isInterdisciplinary,
        description: form.description.trim() || undefined,
      };
    }
    // qualifications
    return {
      ...(!isEdit ? { code: form.code.trim() } : {}),
      name: form.name.trim(),
      shortName: form.shortName.trim() || undefined,
      qualificationCategoryId: form.qualificationCategoryId,
      educationLevelId: form.educationLevelId,
      description: form.description.trim() || undefined,
    };
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      if (editingId) {
        return adminService.updateAcademicItem(
          tab,
          editingId,
          buildPayload(true),
        );
      }
      return adminService.createAcademicItem(tab, buildPayload(false));
    },
    onSuccess: () => {
      toast.success(
        editingId ? 'Updated successfully' : 'Created successfully',
      );
      setModalOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      void qc.invalidateQueries({ queryKey: ['admin-academics'] });
      void qc.invalidateQueries({ queryKey: ['admin-academic-lookups'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Save failed'),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Record<string, unknown>;
    }) => adminService.updateAcademicItem(tab, id, payload),
    onSuccess: () => {
      toast.success('Updated successfully');
      void qc.invalidateQueries({ queryKey: ['admin-academics'] });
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
      void qc.invalidateQueries({ queryKey: ['admin-academics'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Delete failed'),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) =>
      adminService.bulkDeleteEducationItems(deleteBasePath, ids),
    onSuccess: (res) => {
      toast.success(`Deleted ${res.deletedCount} record(s)`);
      selection.clearSelection();
      void qc.invalidateQueries({ queryKey: ['admin-academics'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Bulk delete failed'),
  });

  const entityLabel =
    tab === 'qualifications'
      ? 'Qualification'
      : tab === 'levels'
        ? 'Education Level'
        : tab === 'streams'
          ? 'Stream'
          : 'Discipline';

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
            Courses &amp; Streams
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Manage courses, qualifications, education levels, streams, and disciplines across
            all Indian pathways.
          </p>
        </div>
        {tab === 'programmes' ? (
          <Link href="/admin/academics/programmes/new">
            <Button>
              <Plus className="w-4 h-4 mr-1.5" />
              Add Course
            </Button>
          </Link>
        ) : (
          <Button onClick={openCreateModal}>
            <Plus className="w-4 h-4 mr-1.5" />
            Add {entityLabel}
          </Button>
        )}
      </div>

      <AcademicAiPanel />

      <div className="flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-2">
        {[
          {
            key: 'programmes' as ResourceKey,
            label: 'Courses',
            icon: BookOpen,
          },
          {
            key: 'qualifications' as ResourceKey,
            label: 'Qualifications',
            icon: Award,
          },
          {
            key: 'levels' as ResourceKey,
            label: 'Education Levels',
            icon: Layers,
          },
          { key: 'streams' as ResourceKey, label: 'Streams', icon: Sparkles },
          {
            key: 'disciplines' as ResourceKey,
            label: 'Disciplines',
            icon: BookOpen,
          },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => {
                setTab(t.key);
                setPage(1);
              }}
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
          <div
            className={`relative ${tab === 'programmes' ? '' : 'md:col-span-3'}`}
          >
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <Input
              className="pl-9"
              placeholder={`Search ${tab}...`}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          {tab === 'programmes' && (
            <>
              <Select
                value={educationLevelId}
                onChange={(e) => {
                  setEducationLevelId(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Education Levels</option>
                {lookups?.educationLevels?.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </Select>
              <Select
                value={streamId}
                onChange={(e) => {
                  setStreamId(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Streams</option>
                {lookups?.streams?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </>
          )}
        </div>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-16 w-full rounded-xl bg-[var(--color-surface-secondary)] animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="font-medium text-[var(--color-text)]">
            No {tab} found
          </p>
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
              bulkDeleteMutation
                .mutateAsync(selection.selectedIds)
                .then(() => {})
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
                    {tab === 'programmes' && (
                      <th className="px-4 py-3 font-medium">
                        Level &amp; Stream
                      </th>
                    )}
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {items.map((item) => {
                    const id = String(item.id);
                    const itemCode = String(item.code ?? '');
                    const itemName = String(item.name ?? '');
                    const isActive = Boolean(item.isActive ?? true);
                    const verStatus = item.verificationStatus
                      ? String(item.verificationStatus)
                      : null;
                    const pubStatus = item.publicationStatus
                      ? String(item.publicationStatus)
                      : null;
                    const levelObj = item.educationLevel as {
                      name?: string;
                    } | null;
                    const streamObj = item.stream as { name?: string } | null;

                    return (
                      <tr
                        key={id}
                        className="hover:bg-[var(--color-surface-secondary)]/50"
                      >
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
                          {tab === 'programmes' ? (
                            <Link
                              href={`/admin/academics/programmes/${id}`}
                              className="font-medium text-[var(--color-primary)] hover:underline inline-flex items-center gap-1"
                            >
                              {itemName}
                              <ExternalLink className="w-3 h-3 opacity-60" />
                            </Link>
                          ) : (
                            <div className="font-medium text-[var(--color-text)]">
                              {itemName}
                            </div>
                          )}
                          <div className="text-xs text-[var(--color-text-muted)]">
                            {itemCode}
                          </div>
                        </td>
                        {tab === 'programmes' && (
                          <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                            <div>{levelObj?.name ?? '—'}</div>
                            <div className="text-xs text-[var(--color-text-muted)]">
                              {streamObj?.name ?? 'General'}
                            </div>
                          </td>
                        )}
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                isActive
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {isActive ? 'ACTIVE' : 'INACTIVE'}
                            </span>
                            {verStatus && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                  verStatus === 'VERIFIED'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {verStatus}
                              </span>
                            )}
                            {pubStatus && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                  pubStatus === 'PUBLISHED'
                                    ? 'bg-indigo-100 text-indigo-800'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {pubStatus}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                          {tab === 'programmes' ? (
                            <>
                              <Link href={`/admin/academics/programmes/${id}`}>
                                <Button size="sm" variant="outline">
                                  <Edit2 className="w-3.5 h-3.5 mr-1" />
                                  Edit
                                </Button>
                              </Link>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  updateMutation.mutate({
                                    id,
                                    payload: {
                                      verificationStatus:
                                        verStatus === 'VERIFIED'
                                          ? 'UNVERIFIED'
                                          : 'VERIFIED',
                                    },
                                  })
                                }
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                                {verStatus === 'VERIFIED'
                                  ? 'Unverify'
                                  : 'Verify'}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  updateMutation.mutate({
                                    id,
                                    payload: {
                                      publicationStatus:
                                        pubStatus === 'PUBLISHED'
                                          ? 'DRAFT'
                                          : 'PUBLISHED',
                                    },
                                  })
                                }
                              >
                                {pubStatus === 'PUBLISHED'
                                  ? 'Unpublish'
                                  : 'Publish'}
                              </Button>
                            </>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditModal(item)}
                            >
                              <Edit2 className="w-3.5 h-3.5 mr-1" />
                              Edit
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              updateMutation.mutate({
                                id,
                                payload: { isActive: !isActive },
                              })
                            }
                          >
                            {isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                          <RowDeleteButton
                            itemName={itemName || itemCode || 'record'}
                            loading={deleteOneMutation.isPending}
                            onConfirm={() =>
                              deleteOneMutation
                                .mutateAsync(id)
                                .then(() => {})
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
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {tab !== 'programmes' && (
        <Modal
          open={modalOpen}
          onClose={() => {
            setModalOpen(false);
            setEditingId(null);
          }}
          title={`${editingId ? 'Edit' : 'Add'} ${entityLabel}`}
        >
          <div className="space-y-3">
            {!editingId && (
              <Input
                label="Code *"
                placeholder="e.g., UG_MEDICAL"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
              />
            )}
            <Input
              label="Name *"
              placeholder={`Enter ${entityLabel.toLowerCase()} name`}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />

            {tab === 'qualifications' && (
              <>
                <Input
                  label="Short Name"
                  placeholder="e.g., MBBS"
                  value={form.shortName}
                  onChange={(e) =>
                    setForm({ ...form, shortName: e.target.value })
                  }
                />
                <Select
                  label="Qualification Category *"
                  value={form.qualificationCategoryId}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      qualificationCategoryId: e.target.value,
                    })
                  }
                >
                  <option value="">Select Qualification Category *</option>
                  {lookups?.qualificationCategories?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <Select
                  label="Education Level *"
                  value={form.educationLevelId}
                  onChange={(e) =>
                    setForm({ ...form, educationLevelId: e.target.value })
                  }
                >
                  <option value="">Select Education Level *</option>
                  {lookups?.educationLevels?.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </Select>
              </>
            )}

            {tab === 'levels' && (
              <>
                <Input
                  label="Hierarchy Order"
                  type="number"
                  min={0}
                  value={form.hierarchyOrder}
                  onChange={(e) =>
                    setForm({ ...form, hierarchyOrder: e.target.value })
                  }
                />
                <label className="flex items-center gap-2 text-sm text-[var(--color-text)]">
                  <input
                    type="checkbox"
                    checked={form.isPostClass10}
                    onChange={(e) =>
                      setForm({ ...form, isPostClass10: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Post-Class 10 pathway
                </label>
              </>
            )}

            {tab === 'streams' && (
              <Input
                label="Sort Order"
                type="number"
                min={0}
                value={form.sortOrder}
                onChange={(e) =>
                  setForm({ ...form, sortOrder: e.target.value })
                }
              />
            )}

            {tab === 'disciplines' && (
              <label className="flex items-center gap-2 text-sm text-[var(--color-text)]">
                <input
                  type="checkbox"
                  checked={form.isInterdisciplinary}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      isInterdisciplinary: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-slate-300"
                />
                Interdisciplinary
              </label>
            )}

            <div>
              <label className="block text-[13px] font-medium text-[var(--color-text)] mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder={`Optional description for this ${entityLabel.toLowerCase()}...`}
                className="w-full rounded-md border border-[var(--color-border-strong)] bg-white px-3 py-2 text-sm focus:border-[var(--color-primary)] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setModalOpen(false);
                  setEditingId(null);
                }}
              >
                Cancel
              </Button>
              <Button
                disabled={
                  (!editingId && !form.code.trim()) ||
                  !form.name.trim() ||
                  (tab === 'qualifications' &&
                    (!form.educationLevelId ||
                      !form.qualificationCategoryId)) ||
                  saveMutation.isPending
                }
                onClick={() => saveMutation.mutate()}
              >
                {editingId ? 'Save Changes' : 'Create'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
