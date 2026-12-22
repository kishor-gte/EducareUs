'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  Edit2,
  ExternalLink,
  FileCheck2,
  Info,
  Landmark,
  Plus,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { adminService } from '@/services/admin.service';
import {
  BulkDeleteToolbar,
  RowDeleteButton,
  useRowSelection,
} from '@/components/admin/bulk-delete-bar';
import { ExaminationAiPanel } from '@/components/admin/examination-ai-panel';

type TabKey = 'examinations' | 'authorities';

const EMPTY_EXAM_FORM = {
  code: '',
  name: '',
  shortName: '',
  categoryId: '',
  authorityId: '',
  examPurpose: 'ADMISSION_ENTRANCE',
  scopeLevel: 'NATIONAL',
  countryId: '',
  stateId: '',
  officialUrl: '',
  description: '',
};

const EMPTY_AUTH_FORM = {
  code: '',
  name: '',
  shortName: '',
  scope: 'NATIONAL',
  countryId: '',
  stateId: '',
  websiteUrl: '',
};

export default function AdminExaminationsPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<TabKey>('examinations');
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [editingAuthId, setEditingAuthId] = useState<string | null>(null);
  const [scheduleExam, setScheduleExam] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const [examForm, setExamForm] = useState(EMPTY_EXAM_FORM);
  const [authForm, setAuthForm] = useState(EMPTY_AUTH_FORM);

  const [schedForm, setSchedForm] = useState({
    academicSessionId: '',
    eventType: 'REGISTRATION',
    eventName: '',
    startDate: '',
    endDate: '',
    isTentative: false,
    notes: '',
  });

  const { data: lookups } = useQuery({
    queryKey: ['admin-exam-lookups'],
    queryFn: () => adminService.getExaminationLookups(),
  });

  const defaultCountryId = lookups?.countries?.[0]?.id ?? '';

  const { data: examData, isLoading: examLoading } = useQuery({
    queryKey: ['admin-examinations', { search, categoryId, page }],
    queryFn: () =>
      adminService.listExaminations({ search, categoryId, page, limit: 15 }),
    enabled: tab === 'examinations',
  });

  const { data: authData, isLoading: authLoading } = useQuery({
    queryKey: ['admin-exam-authorities', { search, page }],
    queryFn: () => adminService.listExamAuthorities({ search, page, limit: 15 }),
    enabled: tab === 'authorities',
  });

  const { data: scheduleSessions } = useQuery({
    queryKey: ['admin-exam-schedules', scheduleExam?.id],
    queryFn: () => adminService.listExamSchedules(scheduleExam!.id),
    enabled: Boolean(scheduleExam?.id),
  });

  const openCreateModal = () => {
    setEditingExamId(null);
    setEditingAuthId(null);
    setExamForm({ ...EMPTY_EXAM_FORM, countryId: defaultCountryId });
    setAuthForm({ ...EMPTY_AUTH_FORM, countryId: defaultCountryId });
    setModalOpen(true);
  };

  const openEditExam = (item: Record<string, unknown>) => {
    setEditingExamId(String(item.id));
    setEditingAuthId(null);
    setExamForm({
      code: String(item.code ?? ''),
      name: String(item.name ?? ''),
      shortName: String(item.shortName ?? ''),
      categoryId: String(
        item.categoryId ??
          (item.category as { id?: string } | undefined)?.id ??
          '',
      ),
      authorityId: String(
        item.authorityId ??
          (item.authority as { id?: string } | undefined)?.id ??
          '',
      ),
      examPurpose: String(item.examPurpose ?? 'ADMISSION_ENTRANCE'),
      scopeLevel: String(item.scopeLevel ?? 'NATIONAL'),
      countryId: String(item.countryId ?? defaultCountryId),
      stateId: String(
        item.stateId ?? (item.state as { id?: string } | undefined)?.id ?? '',
      ),
      officialUrl: String(item.officialUrl ?? ''),
      description: String(item.description ?? ''),
    });
    setModalOpen(true);
  };

  const openEditAuth = (item: Record<string, unknown>) => {
    setEditingAuthId(String(item.id));
    setEditingExamId(null);
    setAuthForm({
      code: String(item.code ?? ''),
      name: String(item.name ?? ''),
      shortName: String(item.shortName ?? ''),
      scope: String(item.scope ?? 'NATIONAL'),
      countryId: String(item.countryId ?? defaultCountryId),
      stateId: String(item.stateId ?? ''),
      websiteUrl: String(item.websiteUrl ?? ''),
    });
    setModalOpen(true);
  };

  const saveExamMutation = useMutation({
    mutationFn: () => {
      if (editingExamId) {
        return adminService.updateExamination(editingExamId, {
          name: examForm.name.trim(),
          shortName: examForm.shortName.trim() || undefined,
          examPurpose: examForm.examPurpose,
          scopeLevel: examForm.scopeLevel,
          countryId: examForm.countryId || defaultCountryId || undefined,
          stateId: examForm.stateId || null,
          officialUrl: examForm.officialUrl.trim() || undefined,
          description: examForm.description.trim() || undefined,
        });
      }
      return adminService.createExamination({
        code: examForm.code,
        name: examForm.name,
        shortName: examForm.shortName || undefined,
        categoryId: examForm.categoryId,
        authorityId: examForm.authorityId,
        examPurpose: examForm.examPurpose,
        scopeLevel: examForm.scopeLevel,
        countryId: examForm.countryId || defaultCountryId,
        stateId: examForm.stateId || undefined,
        officialUrl: examForm.officialUrl || undefined,
        description: examForm.description || undefined,
      });
    },
    onSuccess: () => {
      toast.success(
        editingExamId ? 'Examination updated' : 'Examination created',
      );
      setModalOpen(false);
      setEditingExamId(null);
      setExamForm(EMPTY_EXAM_FORM);
      void qc.invalidateQueries({ queryKey: ['admin-examinations'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Save failed'),
  });

  const updateExamMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Record<string, unknown>;
    }) => adminService.updateExamination(id, payload),
    onSuccess: () => {
      toast.success('Examination updated');
      void qc.invalidateQueries({ queryKey: ['admin-examinations'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Update failed'),
  });

  const saveAuthMutation = useMutation({
    mutationFn: () => {
      if (editingAuthId) {
        return adminService.updateExamAuthority(editingAuthId, {
          name: authForm.name.trim(),
          shortName: authForm.shortName.trim() || undefined,
          scope: authForm.scope,
          countryId: authForm.countryId || defaultCountryId || undefined,
          stateId: authForm.stateId || null,
          websiteUrl: authForm.websiteUrl.trim() || undefined,
        });
      }
      return adminService.createExamAuthority({
        code: authForm.code,
        name: authForm.name,
        shortName: authForm.shortName || undefined,
        scope: authForm.scope,
        countryId: authForm.countryId || defaultCountryId,
        stateId: authForm.stateId || undefined,
        websiteUrl: authForm.websiteUrl || undefined,
      });
    },
    onSuccess: () => {
      toast.success(
        editingAuthId ? 'Authority updated' : 'Authority created',
      );
      setModalOpen(false);
      setEditingAuthId(null);
      setAuthForm(EMPTY_AUTH_FORM);
      void qc.invalidateQueries({ queryKey: ['admin-exam-authorities'] });
      void qc.invalidateQueries({ queryKey: ['admin-exam-lookups'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Save failed'),
  });

  const updateAuthMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Record<string, unknown>;
    }) => adminService.updateExamAuthority(id, payload),
    onSuccess: () => {
      toast.success('Authority updated');
      void qc.invalidateQueries({ queryKey: ['admin-exam-authorities'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Update failed'),
  });

  const addScheduleMutation = useMutation({
    mutationFn: () =>
      adminService.addExamSchedule(scheduleExam!.id, {
        academicSessionId: schedForm.academicSessionId,
        eventType: schedForm.eventType,
        eventName: schedForm.eventName,
        startDate: schedForm.startDate || undefined,
        endDate: schedForm.endDate || undefined,
        isTentative: schedForm.isTentative,
        notes: schedForm.notes.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success('Schedule event added');
      setSchedForm({
        academicSessionId: '',
        eventType: 'REGISTRATION',
        eventName: '',
        startDate: '',
        endDate: '',
        isTentative: false,
        notes: '',
      });
      void qc.invalidateQueries({
        queryKey: ['admin-exam-schedules', scheduleExam?.id],
      });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to add schedule'),
  });

  const activeData = tab === 'examinations' ? examData : authData;
  const isLoading = tab === 'examinations' ? examLoading : authLoading;
  const items = Array.isArray(activeData?.data) ? activeData.data : [];
  const meta = activeData?.meta;

  const deleteBasePath =
    tab === 'examinations'
      ? '/admin/examinations'
      : '/admin/examinations/authorities';
  const visibleIds = items.map((item) => String(item.id));
  const selection = useRowSelection(visibleIds);

  const deleteOneMutation = useMutation({
    mutationFn: (id: string) =>
      adminService.deleteEducationItem(deleteBasePath, id),
    onSuccess: () => {
      toast.success('Deleted successfully');
      selection.clearSelection();
      void qc.invalidateQueries({ queryKey: ['admin-examinations'] });
      void qc.invalidateQueries({ queryKey: ['admin-exam-authorities'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Delete failed'),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) =>
      adminService.bulkDeleteEducationItems(deleteBasePath, ids),
    onSuccess: (res) => {
      toast.success(`Deleted ${res.deletedCount} record(s)`);
      selection.clearSelection();
      void qc.invalidateQueries({ queryKey: ['admin-examinations'] });
      void qc.invalidateQueries({ queryKey: ['admin-exam-authorities'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Bulk delete failed'),
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
            Examinations &amp; Schedules
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Manage national, state, and university entrance examinations,
            authorities, and official schedules.
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="w-4 h-4 mr-1.5" />
          Add {tab === 'examinations' ? 'Examination' : 'Authority'}
        </Button>
      </div>

      {/* BUG-048: Clear public visibility rule guidance */}
      {tab === 'examinations' && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-3 text-xs text-indigo-900 flex items-start gap-2.5">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-indigo-600" />
          <span>
            <strong>Public visibility rule:</strong> An examination (and its
            calendar events/updates) appears publicly on <code>/exams</code>,{' '}
            <code>/exam-calendar</code>, and <code>/updates</code> only when it
            is <strong>Active</strong>, <strong>Verified</strong>, and{' '}
            <strong>Published</strong>. Newly created exams start as{' '}
            <code>UNVERIFIED</code> + <code>DRAFT</code>.
          </span>
        </div>
      )}

      <ExaminationAiPanel />

      <div className="flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-2">
        {[
          {
            key: 'examinations' as TabKey,
            label: 'Examinations',
            icon: FileCheck2,
          },
          {
            key: 'authorities' as TabKey,
            label: 'Exam Authorities',
            icon: Landmark,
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
            className={`relative ${tab === 'examinations' ? 'md:col-span-2' : 'md:col-span-3'}`}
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
          {tab === 'examinations' && (
            <Select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Categories</option>
              {lookups?.categories?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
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
                    <th className="px-4 py-3 font-medium">Name / Code</th>
                    <th className="px-4 py-3 font-medium">
                      {tab === 'examinations'
                        ? 'Authority & Category'
                        : 'Scope'}
                    </th>
                    <th className="px-4 py-3 font-medium">
                      Status &amp; Visibility
                    </th>
                    <th className="px-4 py-3 font-medium text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {items.map((item) => {
                    const id = String(item.id);
                    const name = String(item.name ?? '');
                    const code = String(item.code ?? '');
                    const verStatus = item.verificationStatus
                      ? String(item.verificationStatus)
                      : null;
                    const pubStatus = item.publicationStatus
                      ? String(item.publicationStatus)
                      : null;
                    const isActive = Boolean(item.isActive ?? true);
                    const authObj = item.authority as {
                      shortName?: string;
                      name?: string;
                    } | null;
                    const catObj = item.category as { name?: string } | null;

                    const missingSteps: string[] = [];
                    if (tab === 'examinations') {
                      if (!isActive) missingSteps.push('Activate');
                      if (verStatus !== 'VERIFIED') missingSteps.push('Verify');
                      if (pubStatus !== 'PUBLISHED')
                        missingSteps.push('Publish');
                    }

                    return (
                      <tr
                        key={id}
                        className="hover:bg-[var(--color-surface-secondary)]/50"
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label={`Select ${name}`}
                            checked={selection.selectedSet.has(id)}
                            onChange={() => selection.toggleOne(id)}
                            className="h-4 w-4 rounded border-slate-300"
                          />
                        </td>
                        <td className="px-4 py-3">
                          {tab === 'examinations' ? (
                            <Link
                              href={`/admin/examinations/${id}`}
                              className="font-medium text-[var(--color-primary)] hover:underline inline-flex items-center gap-1"
                            >
                              {name}
                              <ExternalLink className="w-3 h-3 opacity-60" />
                            </Link>
                          ) : (
                            <div className="font-medium text-[var(--color-text)]">
                              {name}
                            </div>
                          )}
                          <div className="text-xs text-[var(--color-text-muted)]">
                            {code}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                          {tab === 'examinations' ? (
                            <>
                              <div>
                                {authObj?.shortName ?? authObj?.name ?? '—'}
                              </div>
                              <div className="text-xs text-[var(--color-text-muted)]">
                                {catObj?.name ?? '—'}
                              </div>
                            </>
                          ) : (
                            <span>{String(item.scope ?? 'NATIONAL')}</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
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
                            {!verStatus && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                  isActive
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {isActive ? 'ACTIVE' : 'INACTIVE'}
                              </span>
                            )}
                          </div>
                          {tab === 'examinations' && (
                            <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                              {missingSteps.length === 0
                                ? 'Live publicly'
                                : `Hidden — needs: ${missingSteps.join(', ')}`}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                          {tab === 'examinations' ? (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openEditExam(item)}
                              >
                                <Edit2 className="w-3.5 h-3.5 mr-1" />
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setScheduleExam({ id, name })}
                              >
                                <Calendar className="w-3.5 h-3.5 mr-1" />
                                Schedules
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  updateExamMutation.mutate({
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
                                  updateExamMutation.mutate({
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
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openEditAuth(item)}
                              >
                                <Edit2 className="w-3.5 h-3.5 mr-1" />
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  updateAuthMutation.mutate({
                                    id,
                                    payload: { isActive: !isActive },
                                  })
                                }
                              >
                                {isActive ? 'Deactivate' : 'Activate'}
                              </Button>
                            </>
                          )}
                          <RowDeleteButton
                            itemName={name || code || 'record'}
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

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingExamId(null);
          setEditingAuthId(null);
        }}
        title={`${editingExamId || editingAuthId ? 'Edit' : 'Add'} ${tab === 'examinations' ? 'Examination' : 'Exam Authority'}`}
      >
        {tab === 'examinations' ? (
          <div className="space-y-3">
            {!editingExamId && (
              <Input
                label="Code *"
                placeholder="e.g., NEET_UG"
                value={examForm.code}
                onChange={(e) =>
                  setExamForm({ ...examForm, code: e.target.value })
                }
              />
            )}
            <Input
              label="Examination Name *"
              placeholder="Examination Name *"
              value={examForm.name}
              onChange={(e) =>
                setExamForm({ ...examForm, name: e.target.value })
              }
            />
            <Input
              label="Short Name"
              placeholder="e.g., NEET UG"
              value={examForm.shortName}
              onChange={(e) =>
                setExamForm({ ...examForm, shortName: e.target.value })
              }
            />
            {!editingExamId && (
              <>
                <Select
                  label="Category *"
                  value={examForm.categoryId}
                  onChange={(e) =>
                    setExamForm({ ...examForm, categoryId: e.target.value })
                  }
                >
                  <option value="">Select Category *</option>
                  {lookups?.categories?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <Select
                  label="Authority *"
                  value={examForm.authorityId}
                  onChange={(e) =>
                    setExamForm({ ...examForm, authorityId: e.target.value })
                  }
                >
                  <option value="">Select Authority *</option>
                  {lookups?.authorities?.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </Select>
              </>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Exam Purpose *"
                value={examForm.examPurpose}
                onChange={(e) =>
                  setExamForm({ ...examForm, examPurpose: e.target.value })
                }
              >
                <option value="ADMISSION_ENTRANCE">Admission Entrance</option>
                <option value="GOVERNMENT_COMPETITIVE">
                  Government Competitive
                </option>
                <option value="COMPETITIVE">Competitive</option>
                <option value="RECRUITMENT">Recruitment</option>
                <option value="ELIGIBILITY">Eligibility / Certification</option>
                <option value="SCHOLARSHIP">Scholarship / Fellowship</option>
              </Select>
              <Select
                label="Scope Level *"
                value={examForm.scopeLevel}
                onChange={(e) =>
                  setExamForm({ ...examForm, scopeLevel: e.target.value })
                }
              >
                <option value="NATIONAL">National</option>
                <option value="STATE">State</option>
                <option value="UNIVERSITY">University</option>
              </Select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Country *"
                value={examForm.countryId || defaultCountryId}
                onChange={(e) =>
                  setExamForm({ ...examForm, countryId: e.target.value })
                }
              >
                <option value="">Select Country *</option>
                {lookups?.countries?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <Select
                label="State (optional)"
                value={examForm.stateId}
                onChange={(e) =>
                  setExamForm({ ...examForm, stateId: e.target.value })
                }
              >
                <option value="">All India / None</option>
                {lookups?.states?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
            <Input
              label="Official Website URL"
              placeholder="https://..."
              value={examForm.officialUrl}
              onChange={(e) =>
                setExamForm({ ...examForm, officialUrl: e.target.value })
              }
            />
            <div>
              <label className="block text-[13px] font-medium text-[var(--color-text)] mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={examForm.description}
                onChange={(e) =>
                  setExamForm({ ...examForm, description: e.target.value })
                }
                placeholder="Brief overview of the examination..."
                className="w-full rounded-md border border-[var(--color-border-strong)] bg-white px-3 py-2 text-sm focus:border-[var(--color-primary)] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button
                disabled={
                  (!editingExamId &&
                    (!examForm.code ||
                      !examForm.categoryId ||
                      !examForm.authorityId)) ||
                  !examForm.name ||
                  saveExamMutation.isPending
                }
                onClick={() => saveExamMutation.mutate()}
              >
                {editingExamId ? 'Save Changes' : 'Create'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {!editingAuthId && (
              <Input
                label="Code *"
                placeholder="e.g., NTA"
                value={authForm.code}
                onChange={(e) =>
                  setAuthForm({ ...authForm, code: e.target.value })
                }
              />
            )}
            <Input
              label="Authority Name *"
              placeholder="Authority Name *"
              value={authForm.name}
              onChange={(e) =>
                setAuthForm({ ...authForm, name: e.target.value })
              }
            />
            <Input
              label="Short Name"
              placeholder="Short Name"
              value={authForm.shortName}
              onChange={(e) =>
                setAuthForm({ ...authForm, shortName: e.target.value })
              }
            />
            <Select
              label="Scope *"
              value={authForm.scope}
              onChange={(e) =>
                setAuthForm({ ...authForm, scope: e.target.value })
              }
            >
              <option value="NATIONAL">National</option>
              <option value="STATE">State</option>
            </Select>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Country *"
                value={authForm.countryId || defaultCountryId}
                onChange={(e) =>
                  setAuthForm({ ...authForm, countryId: e.target.value })
                }
              >
                <option value="">Select Country *</option>
                {lookups?.countries?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <Select
                label="State (optional)"
                value={authForm.stateId}
                onChange={(e) =>
                  setAuthForm({ ...authForm, stateId: e.target.value })
                }
              >
                <option value="">All India / None</option>
                {lookups?.states?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
            <Input
              label="Website URL"
              placeholder="https://..."
              value={authForm.websiteUrl}
              onChange={(e) =>
                setAuthForm({ ...authForm, websiteUrl: e.target.value })
              }
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button
                disabled={
                  (!editingAuthId && !authForm.code) ||
                  !authForm.name ||
                  saveAuthMutation.isPending
                }
                onClick={() => saveAuthMutation.mutate()}
              >
                {editingAuthId ? 'Save Changes' : 'Create'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(scheduleExam)}
        onClose={() => setScheduleExam(null)}
        title={`Schedules — ${scheduleExam?.name ?? ''}`}
      >
        <div className="space-y-4">
          <div className="max-h-48 overflow-y-auto space-y-2 border border-[var(--color-border)] rounded-lg p-3">
            {!scheduleSessions || scheduleSessions.length === 0 ? (
              <p className="text-xs text-[var(--color-text-muted)]">
                No schedule events recorded yet.
              </p>
            ) : (
              scheduleSessions.map((sess) => {
                const schedules = Array.isArray(sess.schedules)
                  ? sess.schedules
                  : [];
                return (
                  <div key={String(sess.id)} className="space-y-1">
                    <div className="text-xs font-semibold text-[var(--color-text)]">
                      {String(sess.sessionLabel)}
                    </div>
                    {schedules.map((ev: Record<string, unknown>) => (
                      <div
                        key={String(ev.id)}
                        className="text-xs flex justify-between gap-2 text-[var(--color-text-secondary)] pl-2 border-l-2 border-[var(--color-primary)]"
                      >
                        <span>
                          {String(ev.eventName)} ({String(ev.eventType)})
                          {ev.isTentative ? ' · Tentative' : ''}
                          {ev.notes ? ` — ${String(ev.notes)}` : ''}
                        </span>
                        <span className="shrink-0">
                          {ev.startDate
                            ? new Date(
                                String(ev.startDate),
                              ).toLocaleDateString()
                            : 'TBD'}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })
            )}
          </div>

          <div className="space-y-2.5 border-t border-[var(--color-border)] pt-3">
            <div className="text-xs font-semibold uppercase text-[var(--color-text-muted)]">
              Add Schedule Event
            </div>
            <Select
              value={schedForm.academicSessionId}
              onChange={(e) =>
                setSchedForm({
                  ...schedForm,
                  academicSessionId: e.target.value,
                })
              }
            >
              <option value="">Select Academic Session *</option>
              {lookups?.academicSessions?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Select
              value={schedForm.eventType}
              onChange={(e) =>
                setSchedForm({ ...schedForm, eventType: e.target.value })
              }
            >
              <option value="REGISTRATION">Registration</option>
              <option value="APPLICATION_DEADLINE">Application Deadline</option>
              <option value="ADMIT_CARD">Admit Card</option>
              <option value="EXAMINATION">Examination</option>
              <option value="RESULT">Result</option>
              <option value="COUNSELLING">Counselling</option>
            </Select>
            <Input
              placeholder="Event Name * (e.g., NEET UG 2026 Exam)"
              value={schedForm.eventName}
              onChange={(e) =>
                setSchedForm({ ...schedForm, eventName: e.target.value })
              }
            />
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="date"
                value={schedForm.startDate}
                onChange={(e) =>
                  setSchedForm({ ...schedForm, startDate: e.target.value })
                }
              />
              <Input
                type="date"
                value={schedForm.endDate}
                onChange={(e) =>
                  setSchedForm({ ...schedForm, endDate: e.target.value })
                }
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[var(--color-text)]">
              <input
                type="checkbox"
                checked={schedForm.isTentative}
                onChange={(e) =>
                  setSchedForm({ ...schedForm, isTentative: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300"
              />
              Tentative date (subject to official confirmation)
            </label>
            <textarea
              rows={2}
              value={schedForm.notes}
              onChange={(e) =>
                setSchedForm({ ...schedForm, notes: e.target.value })
              }
              placeholder="Optional notes (shifts, instructions, links)..."
              className="w-full rounded-md border border-[var(--color-border-strong)] bg-white px-3 py-2 text-xs focus:border-[var(--color-primary)] focus:outline-none"
            />
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" onClick={() => setScheduleExam(null)}>
                Close
              </Button>
              <Button
                disabled={
                  !schedForm.academicSessionId ||
                  !schedForm.eventName ||
                  addScheduleMutation.isPending
                }
                onClick={() => addScheduleMutation.mutate()}
              >
                Add Event
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
