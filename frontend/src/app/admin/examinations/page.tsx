'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, CheckCircle2, FileCheck2, Landmark, Plus, Search } from 'lucide-react';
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

export default function AdminExaminationsPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<TabKey>('examinations');
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [scheduleExam, setScheduleExam] = useState<{ id: string; name: string } | null>(null);

  const [examForm, setExamForm] = useState({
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
  });

  const [authForm, setAuthForm] = useState({
    code: '',
    name: '',
    shortName: '',
    scope: 'NATIONAL',
    countryId: '',
    stateId: '',
    websiteUrl: '',
  });

  const [schedForm, setSchedForm] = useState({
    academicSessionId: '',
    eventType: 'REGISTRATION',
    eventName: '',
    startDate: '',
    endDate: '',
    isTentative: false,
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

  const createExamMutation = useMutation({
    mutationFn: () =>
      adminService.createExamination({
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
      }),
    onSuccess: () => {
      toast.success('Examination created');
      setCreateOpen(false);
      setExamForm({ code: '', name: '', shortName: '', categoryId: '', authorityId: '', examPurpose: 'ADMISSION_ENTRANCE', scopeLevel: 'NATIONAL', countryId: '', stateId: '', officialUrl: '' });
      qc.invalidateQueries({ queryKey: ['admin-examinations'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to create examination'),
  });

  const updateExamMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      adminService.updateExamination(id, payload),
    onSuccess: () => {
      toast.success('Examination updated');
      qc.invalidateQueries({ queryKey: ['admin-examinations'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Update failed'),
  });

  const createAuthMutation = useMutation({
    mutationFn: () =>
      adminService.createExamAuthority({
        code: authForm.code,
        name: authForm.name,
        shortName: authForm.shortName || undefined,
        scope: authForm.scope,
        countryId: authForm.countryId || defaultCountryId,
        stateId: authForm.stateId || undefined,
        websiteUrl: authForm.websiteUrl || undefined,
      }),
    onSuccess: () => {
      toast.success('Authority created');
      setCreateOpen(false);
      setAuthForm({ code: '', name: '', shortName: '', scope: 'NATIONAL', countryId: '', stateId: '', websiteUrl: '' });
      qc.invalidateQueries({ queryKey: ['admin-exam-authorities'] });
      qc.invalidateQueries({ queryKey: ['admin-exam-lookups'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to create authority'),
  });

  const updateAuthMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      adminService.updateExamAuthority(id, payload),
    onSuccess: () => {
      toast.success('Authority updated');
      qc.invalidateQueries({ queryKey: ['admin-exam-authorities'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Update failed'),
  });

  const addScheduleMutation = useMutation({
    mutationFn: () =>
      adminService.addExamSchedule(scheduleExam!.id, {
        academicSessionId: schedForm.academicSessionId,
        eventType: schedForm.eventType,
        eventName: schedForm.eventName,
        startDate: schedForm.startDate ? new Date(schedForm.startDate).toISOString() : undefined,
        endDate: schedForm.endDate ? new Date(schedForm.endDate).toISOString() : undefined,
        isTentative: schedForm.isTentative,
      }),
    onSuccess: () => {
      toast.success('Schedule event added');
      setSchedForm({ academicSessionId: schedForm.academicSessionId, eventType: 'REGISTRATION', eventName: '', startDate: '', endDate: '', isTentative: false });
      qc.invalidateQueries({ queryKey: ['admin-exam-schedules', scheduleExam?.id] });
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
      qc.invalidateQueries({ queryKey: ['admin-examinations'] });
      qc.invalidateQueries({ queryKey: ['admin-exam-authorities'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Delete failed'),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) =>
      adminService.bulkDeleteEducationItems(deleteBasePath, ids),
    onSuccess: (res) => {
      toast.success(`Deleted ${res.deletedCount} record(s)`);
      selection.clearSelection();
      qc.invalidateQueries({ queryKey: ['admin-examinations'] });
      qc.invalidateQueries({ queryKey: ['admin-exam-authorities'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Bulk delete failed'),
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">Examinations &amp; Schedules</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Manage entrance exams, conducting authorities, official URLs, and verified exam schedules.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4 mr-1.5" />
          Add {tab === 'examinations' ? 'Examination' : 'Authority'}
        </Button>
      </div>

      <ExaminationAiPanel />

      <div className="flex gap-2 border-b border-[var(--color-border)] pb-2">
        {[
          { key: 'examinations' as TabKey, label: 'Examinations', icon: FileCheck2 },
          { key: 'authorities' as TabKey, label: 'Exam Authorities', icon: Landmark },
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
          <div className={`relative ${tab === 'examinations' ? 'md:col-span-2' : 'md:col-span-3'}`}>
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <Input
              className="pl-9"
              placeholder={`Search ${tab}...`}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          {tab === 'examinations' && (
            <Select value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPage(1); }}>
              <option value="">All Categories</option>
              {lookups?.categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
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
            Try adjusting your filters or add a new record.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          <BulkDeleteToolbar
            selectedCount={selection.selectedIds.length}
            totalCount={visibleIds.length}
            entityLabel={tab === 'examinations' ? 'examinations' : 'authorities'}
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
                    <th className="px-4 py-3 font-medium">Name / Code</th>
                  <th className="px-4 py-3 font-medium">{tab === 'examinations' ? 'Authority & Category' : 'Scope'}</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {items.map((item) => {
                  const id = String(item.id);
                  const name = String(item.name ?? '');
                  const code = String(item.code ?? '');
                  const verStatus = item.verificationStatus ? String(item.verificationStatus) : null;
                  const pubStatus = item.publicationStatus ? String(item.publicationStatus) : null;
                  const isActive = Boolean(item.isActive ?? true);
                  const authObj = item.authority as { shortName?: string; name?: string } | null;
                  const catObj = item.category as { name?: string } | null;

                  return (
                    <tr key={id} className="hover:bg-[var(--color-surface-secondary)]/50">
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
                        <div className="font-medium text-[var(--color-text)]">{name}</div>
                        <div className="text-xs text-[var(--color-text-muted)]">{code}</div>
                      </td>
                      <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                        {tab === 'examinations' ? (
                          <>
                            <div>{authObj?.shortName ?? authObj?.name ?? '—'}</div>
                            <div className="text-xs text-[var(--color-text-muted)]">{catObj?.name ?? '—'}</div>
                          </>
                        ) : (
                          <span>{String(item.scope ?? 'NATIONAL')}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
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
                          {!verStatus && (
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                            }`}>
                              {isActive ? 'ACTIVE' : 'INACTIVE'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        {tab === 'examinations' ? (
                          <>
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
                                updateExamMutation.mutate({
                                  id,
                                  payload: { publicationStatus: pubStatus === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' },
                                })
                              }
                            >
                              {pubStatus === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                            </Button>
                          </>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateAuthMutation.mutate({ id, payload: { isActive: !isActive } })}
                          >
                            {isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        )}
                        <RowDeleteButton
                          itemName={name || code || 'record'}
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
        title={`Add ${tab === 'examinations' ? 'Examination' : 'Exam Authority'}`}
      >
        {tab === 'examinations' ? (
          <div className="space-y-3">
            <Input placeholder="Code * (e.g., NEET_UG)" value={examForm.code} onChange={(e) => setExamForm({ ...examForm, code: e.target.value })} />
            <Input placeholder="Examination Name *" value={examForm.name} onChange={(e) => setExamForm({ ...examForm, name: e.target.value })} />
            <Input placeholder="Short Name (e.g., NEET UG)" value={examForm.shortName} onChange={(e) => setExamForm({ ...examForm, shortName: e.target.value })} />
            <Select value={examForm.categoryId} onChange={(e) => setExamForm({ ...examForm, categoryId: e.target.value })}>
              <option value="">Select Category *</option>
              {lookups?.categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <Select value={examForm.authorityId} onChange={(e) => setExamForm({ ...examForm, authorityId: e.target.value })}>
              <option value="">Select Authority *</option>
              {lookups?.authorities?.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </Select>
            <Select value={examForm.scopeLevel} onChange={(e) => setExamForm({ ...examForm, scopeLevel: e.target.value })}>
              <option value="NATIONAL">National</option>
              <option value="STATE">State</option>
              <option value="UNIVERSITY">University</option>
            </Select>
            <Input placeholder="Official Website URL" value={examForm.officialUrl} onChange={(e) => setExamForm({ ...examForm, officialUrl: e.target.value })} />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button
                disabled={!examForm.code || !examForm.name || !examForm.categoryId || !examForm.authorityId || createExamMutation.isPending}
                onClick={() => createExamMutation.mutate()}
              >
                Create
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <Input placeholder="Code * (e.g., NTA)" value={authForm.code} onChange={(e) => setAuthForm({ ...authForm, code: e.target.value })} />
            <Input placeholder="Authority Name *" value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} />
            <Input placeholder="Short Name" value={authForm.shortName} onChange={(e) => setAuthForm({ ...authForm, shortName: e.target.value })} />
            <Select value={authForm.scope} onChange={(e) => setAuthForm({ ...authForm, scope: e.target.value })}>
              <option value="NATIONAL">National</option>
              <option value="STATE">State</option>
            </Select>
            <Input placeholder="Website URL" value={authForm.websiteUrl} onChange={(e) => setAuthForm({ ...authForm, websiteUrl: e.target.value })} />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button
                disabled={!authForm.code || !authForm.name || createAuthMutation.isPending}
                onClick={() => createAuthMutation.mutate()}
              >
                Create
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
              <p className="text-xs text-[var(--color-text-muted)]">No schedule events recorded yet.</p>
            ) : (
              scheduleSessions.map((sess) => {
                const schedules = Array.isArray(sess.schedules) ? sess.schedules : [];
                return (
                  <div key={String(sess.id)} className="space-y-1">
                    <div className="text-xs font-semibold text-[var(--color-text)]">
                      {String(sess.sessionLabel)}
                    </div>
                    {schedules.map((ev: Record<string, unknown>) => (
                      <div key={String(ev.id)} className="text-xs flex justify-between text-[var(--color-text-secondary)] pl-2 border-l-2 border-[var(--color-primary)]">
                        <span>{String(ev.eventName)} ({String(ev.eventType)})</span>
                        <span>{ev.startDate ? new Date(String(ev.startDate)).toLocaleDateString() : 'TBD'}</span>
                      </div>
                    ))}
                  </div>
                );
              })
            )}
          </div>

          <div className="space-y-2.5 border-t border-[var(--color-border)] pt-3">
            <div className="text-xs font-semibold uppercase text-[var(--color-text-muted)]">Add Schedule Event</div>
            <Select value={schedForm.academicSessionId} onChange={(e) => setSchedForm({ ...schedForm, academicSessionId: e.target.value })}>
              <option value="">Select Academic Session *</option>
              {lookups?.academicSessions?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <Select value={schedForm.eventType} onChange={(e) => setSchedForm({ ...schedForm, eventType: e.target.value })}>
              <option value="REGISTRATION">Registration</option>
              <option value="APPLICATION_DEADLINE">Application Deadline</option>
              <option value="ADMIT_CARD">Admit Card</option>
              <option value="EXAM_DATE">Exam Date</option>
              <option value="RESULT">Result</option>
            </Select>
            <Input placeholder="Event Name * (e.g., NEET UG 2026 Exam)" value={schedForm.eventName} onChange={(e) => setSchedForm({ ...schedForm, eventName: e.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <Input type="date" value={schedForm.startDate} onChange={(e) => setSchedForm({ ...schedForm, startDate: e.target.value })} />
              <Input type="date" value={schedForm.endDate} onChange={(e) => setSchedForm({ ...schedForm, endDate: e.target.value })} />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" onClick={() => setScheduleExam(null)}>Close</Button>
              <Button
                disabled={!schedForm.academicSessionId || !schedForm.eventName || addScheduleMutation.isPending}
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
