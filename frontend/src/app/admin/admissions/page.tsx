'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Building, IndianRupee, Layers, Pencil, Plus, Search, Table2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { adminService } from '@/services/admin.service';
import { AdmissionAiPanel } from '@/components/admin/admission-ai-panel';
import {
  BulkDeleteToolbar,
  RowDeleteButton,
  useRowSelection,
} from '@/components/admin/bulk-delete-bar';

type ResourceKey = 'cutoffs' | 'seat-matrices' | 'fee-structures' | 'cycles' | 'authorities';

export default function AdminAdmissionsPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<ResourceKey>('cutoffs');
  const [search, setSearch] = useState('');
  const [academicSessionId, setAcademicSessionId] = useState('');
  const [quotaId, setQuotaId] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<{
    resource: 'cutoffs' | 'seat-matrices' | 'fee-structures' | 'cycles' | 'authorities';
    id: string;
    offeringId?: string;
    examinationId?: string;
    counsellingRoundId?: string;
    quotaId?: string;
    reservationCategoryId?: string;
    cutoffType?: string;
    openingRank?: string;
    closingRank?: string;
    openingScore?: string;
    closingScore?: string;
    cutoffPercentage?: string;
    sourceUrl?: string;
    totalApprovedSeats?: string;
    intakeNotes?: string;
    totalAnnualAmount?: string;
    totalProgrammeAmount?: string;
    notes?: string;
    cycleName?: string;
    academicSessionId?: string;
    authorityId?: string;
    stateId?: string;
    name?: string;
    shortName?: string;
    authorityScope?: string;
    countryId?: string;
    websiteUrl?: string;
  } | null>(null);

  const [cutoffForm, setCutoffForm] = useState({
    offeringId: '',
    academicSessionId: '',
    examinationId: '',
    counsellingRoundId: '',
    quotaId: '',
    reservationCategoryId: '',
    cutoffType: 'ALL_INDIA_RANK',
    openingRank: '',
    closingRank: '',
    openingScore: '',
    closingScore: '',
    cutoffPercentage: '',
    sourceUrl: '',
  });
  const [seatForm, setSeatForm] = useState({
    admissionCycleId: '',
    offeringId: '',
    academicSessionId: '',
    totalApprovedSeats: '',
    intakeNotes: '',
  });
  const [feeForm, setFeeForm] = useState({
    offeringId: '',
    academicSessionId: '',
    quotaId: '',
    reservationCategoryId: '',
    totalAnnualAmount: '',
    totalProgrammeAmount: '',
    notes: '',
  });
  const [cycleForm, setCycleForm] = useState({
    academicSessionId: '',
    authorityId: '',
    stateId: '',
    cycleCode: '',
    cycleName: '',
  });
  const [authForm, setAuthForm] = useState({
    code: '',
    name: '',
    shortName: '',
    authorityScope: 'CENTRAL',
    countryId: '',
    stateId: '',
    websiteUrl: '',
  });

  const { data: lookups } = useQuery({
    queryKey: ['admin-admission-lookups'],
    queryFn: () => adminService.getAdmissionLookups(),
  });

  const defaultCountryId = lookups?.countries?.[0]?.id ?? '';

  const { data, isLoading } = useQuery({
    queryKey: ['admin-admissions', tab, { search, academicSessionId, quotaId, page }],
    queryFn: () =>
      adminService.listAdmissionItems(tab, {
        search: search || undefined,
        academicSessionId: academicSessionId || undefined,
        quotaId: tab === 'cutoffs' && quotaId ? quotaId : undefined,
        page,
        limit: 15,
      }),
  });

  const createMutation = useMutation({
    mutationFn: () => {
      if (tab === 'cutoffs') {
        const isRank =
          cutoffForm.cutoffType === 'ALL_INDIA_RANK' ||
          cutoffForm.cutoffType === 'STATE_RANK';
        const isScore = cutoffForm.cutoffType === 'SCORE';
        const isPct = cutoffForm.cutoffType === 'PERCENTAGE';
        return adminService.createAdmissionItem('cutoffs', {
          offeringId: cutoffForm.offeringId,
          academicSessionId: cutoffForm.academicSessionId,
          examinationId: cutoffForm.examinationId || undefined,
          counsellingRoundId: cutoffForm.counsellingRoundId || undefined,
          quotaId: cutoffForm.quotaId,
          reservationCategoryId: cutoffForm.reservationCategoryId,
          cutoffType: cutoffForm.cutoffType,
          openingRank:
            isRank && cutoffForm.openingRank
              ? Number(cutoffForm.openingRank)
              : undefined,
          closingRank:
            isRank && cutoffForm.closingRank
              ? Number(cutoffForm.closingRank)
              : undefined,
          openingScore:
            isScore && cutoffForm.openingScore
              ? Number(cutoffForm.openingScore)
              : undefined,
          closingScore:
            isScore && cutoffForm.closingScore
              ? Number(cutoffForm.closingScore)
              : undefined,
          cutoffPercentage:
            isPct && cutoffForm.cutoffPercentage
              ? Number(cutoffForm.cutoffPercentage)
              : undefined,
          sourceUrl: cutoffForm.sourceUrl || undefined,
        });
      }
      if (tab === 'seat-matrices') {
        return adminService.createAdmissionItem('seat-matrices', {
          admissionCycleId: seatForm.admissionCycleId,
          offeringId: seatForm.offeringId,
          academicSessionId: seatForm.academicSessionId,
          totalApprovedSeats: Number(seatForm.totalApprovedSeats),
          intakeNotes: seatForm.intakeNotes || undefined,
        });
      }
      if (tab === 'fee-structures') {
        return adminService.createAdmissionItem('fee-structures', {
          offeringId: feeForm.offeringId,
          academicSessionId: feeForm.academicSessionId,
          quotaId: feeForm.quotaId || undefined,
          reservationCategoryId: feeForm.reservationCategoryId || undefined,
          totalAnnualAmount: Number(feeForm.totalAnnualAmount),
          totalProgrammeAmount: feeForm.totalProgrammeAmount
            ? Number(feeForm.totalProgrammeAmount)
            : undefined,
          notes: feeForm.notes || undefined,
        });
      }
      if (tab === 'cycles') {
        return adminService.createAdmissionItem('cycles', {
          academicSessionId: cycleForm.academicSessionId,
          authorityId: cycleForm.authorityId,
          stateId: cycleForm.stateId || undefined,
          cycleCode: cycleForm.cycleCode,
          cycleName: cycleForm.cycleName,
        });
      }
      return adminService.createAdmissionItem('authorities', {
        code: authForm.code,
        name: authForm.name,
        shortName: authForm.shortName || undefined,
        authorityScope: authForm.authorityScope,
        countryId: authForm.countryId || defaultCountryId,
        stateId: authForm.stateId || undefined,
        websiteUrl: authForm.websiteUrl || undefined,
      });
    },
    onSuccess: () => {
      toast.success('Record saved successfully');
      setCreateOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-admissions'] });
      qc.invalidateQueries({ queryKey: ['admin-admission-lookups'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to save record'),
  });

  const updateMutation = useMutation({
    mutationFn: () => {
      if (!editTarget) return Promise.resolve({});
      if (editTarget.resource === 'cutoffs') {
        const ct = editTarget.cutoffType || 'ALL_INDIA_RANK';
        const isRank = ct === 'ALL_INDIA_RANK' || ct === 'STATE_RANK';
        const isScore = ct === 'SCORE';
        const isPct = ct === 'PERCENTAGE';
        return adminService.updateAdmissionItem('cutoffs', editTarget.id, {
          offeringId: editTarget.offeringId || undefined,
          academicSessionId: editTarget.academicSessionId || undefined,
          examinationId: editTarget.examinationId || null,
          counsellingRoundId: editTarget.counsellingRoundId || null,
          quotaId: editTarget.quotaId || undefined,
          reservationCategoryId: editTarget.reservationCategoryId || undefined,
          cutoffType: ct,
          openingRank: isRank && editTarget.openingRank ? Number(editTarget.openingRank) : null,
          closingRank: isRank && editTarget.closingRank ? Number(editTarget.closingRank) : null,
          openingScore: isScore && editTarget.openingScore ? Number(editTarget.openingScore) : null,
          closingScore: isScore && editTarget.closingScore ? Number(editTarget.closingScore) : null,
          cutoffPercentage:
            isPct && editTarget.cutoffPercentage
              ? Number(editTarget.cutoffPercentage)
              : null,
          sourceUrl: editTarget.sourceUrl || null,
        });
      }
      if (editTarget.resource === 'cycles') {
        return adminService.updateAdmissionItem('cycles', editTarget.id, {
          cycleName: editTarget.cycleName?.trim() || undefined,
          academicSessionId: editTarget.academicSessionId || undefined,
          authorityId: editTarget.authorityId || undefined,
          stateId: editTarget.stateId || null,
        });
      }
      if (editTarget.resource === 'authorities') {
        return adminService.updateAdmissionItem('authorities', editTarget.id, {
          name: editTarget.name?.trim() || undefined,
          shortName: editTarget.shortName?.trim() || null,
          authorityScope: editTarget.authorityScope || undefined,
          countryId: editTarget.countryId || defaultCountryId || undefined,
          stateId: editTarget.stateId || null,
          websiteUrl: editTarget.websiteUrl?.trim() || null,
        });
      }
      if (editTarget.resource === 'seat-matrices') {
        return adminService.updateAdmissionItem('seat-matrices', editTarget.id, {
          totalApprovedSeats: editTarget.totalApprovedSeats
            ? Number(editTarget.totalApprovedSeats)
            : undefined,
          intakeNotes: editTarget.intakeNotes || undefined,
        });
      }
      return adminService.updateAdmissionItem('fee-structures', editTarget.id, {
        totalAnnualAmount: editTarget.totalAnnualAmount
          ? Number(editTarget.totalAnnualAmount)
          : undefined,
        totalProgrammeAmount: editTarget.totalProgrammeAmount
          ? Number(editTarget.totalProgrammeAmount)
          : undefined,
        notes: editTarget.notes || undefined,
      });
    },
    onSuccess: () => {
      toast.success('Record updated successfully');
      setEditTarget(null);
      qc.invalidateQueries({ queryKey: ['admin-admissions'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Update failed'),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminService.updateAdmissionItem(
        tab === 'cycles' ? 'cycles' : 'authorities',
        id,
        { isActive },
      ),
    onSuccess: () => {
      toast.success('Status updated');
      qc.invalidateQueries({ queryKey: ['admin-admissions'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Update failed'),
  });

  const items = Array.isArray(data?.data) ? data.data : [];
  const meta = data?.meta;

  const deleteBasePath = `/admin/admissions/${tab}`;
  const visibleIds = items.map((item) => String(item.id));
  const selection = useRowSelection(visibleIds);

  const deleteOneMutation = useMutation({
    mutationFn: (id: string) =>
      adminService.deleteEducationItem(deleteBasePath, id),
    onSuccess: () => {
      toast.success('Deleted successfully');
      selection.clearSelection();
      qc.invalidateQueries({ queryKey: ['admin-admissions'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Delete failed'),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) =>
      adminService.bulkDeleteEducationItems(deleteBasePath, ids),
    onSuccess: (res) => {
      toast.success(`Deleted ${res.deletedCount} record(s)`);
      selection.clearSelection();
      qc.invalidateQueries({ queryKey: ['admin-admissions'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Bulk delete failed'),
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">Admissions &amp; Cutoffs</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Maintain academic-year historical cutoffs, seat matrices, counselling cycles, and admission authorities.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4 mr-1.5" />
          Add {tab === 'cutoffs' ? 'Cutoff' : tab === 'seat-matrices' ? 'Seat Matrix' : tab === 'fee-structures' ? 'Fee Structure' : tab === 'cycles' ? 'Cycle' : 'Authority'}
        </Button>
      </div>

      <AdmissionAiPanel />

      <div className="flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-2">
        {[
          { key: 'cutoffs' as ResourceKey, label: 'Historical Cutoffs', icon: Award },
          { key: 'seat-matrices' as ResourceKey, label: 'Seat Matrices', icon: Table2 },
          { key: 'fee-structures' as ResourceKey, label: 'Fee Structures', icon: IndianRupee },
          { key: 'cycles' as ResourceKey, label: 'Admission Cycles', icon: Layers },
          { key: 'authorities' as ResourceKey, label: 'Authorities', icon: Building },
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
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <Input
              className="pl-9"
              placeholder={`Search ${tab}...`}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          {tab !== 'authorities' && (
            <Select value={academicSessionId} onChange={(e) => { setAcademicSessionId(e.target.value); setPage(1); }}>
              <option value="">All Academic Sessions</option>
              {lookups?.academicSessions?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          )}
          {tab === 'cutoffs' && (
            <Select value={quotaId} onChange={(e) => { setQuotaId(e.target.value); setPage(1); }}>
              <option value="">All Quotas</option>
              {lookups?.quotas?.map((q) => <option key={q.id} value={q.id}>{q.name}</option>)}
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
          <p className="font-medium text-[var(--color-text)]">No {tab} records found</p>
          <p className="text-sm text-[var(--color-text-secondary)] mt-1">
            Add a new record or import official data to populate this view.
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
                    {tab === 'cutoffs' && (
                    <>
                      <th className="px-4 py-3 font-medium">Institution / Programme</th>
                      <th className="px-4 py-3 font-medium">Session / Quota / Category</th>
                      <th className="px-4 py-3 font-medium">Opening – Closing Rank</th>
                      <th className="px-4 py-3 font-medium">Source</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </>
                  )}
                  {tab === 'seat-matrices' && (
                    <>
                      <th className="px-4 py-3 font-medium">Institution / Programme</th>
                      <th className="px-4 py-3 font-medium">Cycle &amp; Session</th>
                      <th className="px-4 py-3 font-medium">Approved Seats</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </>
                  )}
                  {tab === 'fee-structures' && (
                    <>
                      <th className="px-4 py-3 font-medium">Institution / Programme</th>
                      <th className="px-4 py-3 font-medium">Session &amp; Quota</th>
                      <th className="px-4 py-3 font-medium">Annual / Total Fee</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </>
                  )}
                  {(tab === 'cycles' || tab === 'authorities') && (
                    <>
                      <th className="px-4 py-3 font-medium">Name / Code</th>
                      <th className="px-4 py-3 font-medium">{tab === 'cycles' ? 'Session & Authority' : 'Scope'}</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {items.map((item) => {
                  const id = String(item.id);
                  if (tab === 'cutoffs') {
                    const off = item.offering as { institution?: { canonicalName?: string }; programme?: { name?: string } } | null;
                    const sess = item.academicSession as { name?: string } | null;
                    const quota = item.quota as { name?: string } | null;
                    const cat = item.reservationCategory as { code?: string } | null;
                    return (
                      <tr key={id} className="hover:bg-[var(--color-surface-secondary)]/50">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label="Select cutoff"
                            checked={selection.selectedSet.has(id)}
                            onChange={() => selection.toggleOne(id)}
                            className="h-4 w-4 rounded border-slate-300"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-[var(--color-text)]">{off?.institution?.canonicalName ?? '—'}</div>
                          <div className="text-xs text-[var(--color-text-muted)]">{off?.programme?.name ?? '—'}</div>
                        </td>
                        <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                          <div>{sess?.name ?? '—'}</div>
                          <div className="text-xs text-[var(--color-text-muted)]">{quota?.name ?? '—'} · {cat?.code ?? '—'}</div>
                        </td>
                        <td className="px-4 py-3 font-medium text-[var(--color-text)]">
                          {String(item.cutoffType) === 'PERCENTAGE'
                            ? `${String(item.cutoffPercentage ?? '—')}%`
                            : String(item.cutoffType) === 'SCORE'
                              ? `${String(item.openingScore ?? '—')} – ${String(item.closingScore ?? '—')}`
                              : `${String(item.openingRank ?? '—')} – ${String(item.closingRank ?? '—')}`}
                          <div className="text-[11px] font-normal text-[var(--color-text-muted)]">
                            {String(item.cutoffType ?? 'ALL_INDIA_RANK').replace(/_/g, ' ')}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--color-text-muted)]">
                          {item.sourceUrl ? (
                            <a href={String(item.sourceUrl)} target="_blank" rel="noreferrer" className="text-[var(--color-primary)] underline">
                              Official Source
                            </a>
                          ) : 'Not attached'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setEditTarget({
                                resource: 'cutoffs',
                                id,
                                offeringId: String(
                                  item.offeringId ??
                                    (item.offering as { id?: string } | undefined)?.id ??
                                    '',
                                ),
                                academicSessionId: String(
                                  item.academicSessionId ??
                                    (item.academicSession as { id?: string } | undefined)?.id ??
                                    '',
                                ),
                                examinationId: String(
                                  item.examinationId ??
                                    (item.examination as { id?: string } | undefined)?.id ??
                                    '',
                                ),
                                counsellingRoundId: String(
                                  item.counsellingRoundId ??
                                    (item.counsellingRound as { id?: string } | undefined)?.id ??
                                    '',
                                ),
                                quotaId: String(
                                  item.quotaId ??
                                    (item.quota as { id?: string } | undefined)?.id ??
                                    '',
                                ),
                                reservationCategoryId: String(
                                  item.reservationCategoryId ??
                                    (item.reservationCategory as { id?: string } | undefined)?.id ??
                                    '',
                                ),
                                cutoffType: String(item.cutoffType ?? 'ALL_INDIA_RANK'),
                                openingRank: String(item.openingRank ?? ''),
                                closingRank: String(item.closingRank ?? ''),
                                openingScore: String(item.openingScore ?? ''),
                                closingScore: String(item.closingScore ?? ''),
                                cutoffPercentage: String(item.cutoffPercentage ?? ''),
                                sourceUrl: String(item.sourceUrl ?? ''),
                              })
                            }
                          >
                            <Pencil className="w-3.5 h-3.5 mr-1" />
                            Edit
                          </Button>
                          <RowDeleteButton
                            itemName={off?.institution?.canonicalName ?? 'cutoff'}
                            loading={deleteOneMutation.isPending}
                            onConfirm={() =>
                              deleteOneMutation.mutateAsync(id).then(() => {})
                            }
                          />
                        </td>
                      </tr>
                    );
                  }

                  if (tab === 'seat-matrices') {
                    const off = item.offering as { institution?: { canonicalName?: string }; programme?: { name?: string } } | null;
                    const cycle = item.admissionCycle as { cycleName?: string } | null;
                    const sess = item.academicSession as { name?: string } | null;
                    return (
                      <tr key={id} className="hover:bg-[var(--color-surface-secondary)]/50">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label="Select seat matrix"
                            checked={selection.selectedSet.has(id)}
                            onChange={() => selection.toggleOne(id)}
                            className="h-4 w-4 rounded border-slate-300"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-[var(--color-text)]">{off?.institution?.canonicalName ?? '—'}</div>
                          <div className="text-xs text-[var(--color-text-muted)]">{off?.programme?.name ?? '—'}</div>
                        </td>
                        <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                          <div>{cycle?.cycleName ?? '—'}</div>
                          <div className="text-xs text-[var(--color-text-muted)]">{sess?.name ?? '—'}</div>
                        </td>
                        <td className="px-4 py-3 font-semibold text-[var(--color-text)]">
                          {String(item.totalApprovedSeats ?? 0)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setEditTarget({
                                resource: 'seat-matrices',
                                id,
                                totalApprovedSeats: String(item.totalApprovedSeats ?? ''),
                                intakeNotes: String(item.intakeNotes ?? ''),
                              })
                            }
                          >
                            <Pencil className="w-3.5 h-3.5 mr-1" />
                            Edit
                          </Button>
                          <RowDeleteButton
                            itemName={off?.institution?.canonicalName ?? 'seat matrix'}
                            loading={deleteOneMutation.isPending}
                            onConfirm={() =>
                              deleteOneMutation.mutateAsync(id).then(() => {})
                            }
                          />
                        </td>
                      </tr>
                    );
                  }

                  if (tab === 'fee-structures') {
                    const off = item.offering as { institution?: { canonicalName?: string }; programme?: { name?: string } } | null;
                    const sess = item.academicSession as { name?: string } | null;
                    const quota = item.quota as { name?: string } | null;
                    const cat = item.reservationCategory as { code?: string } | null;
                    return (
                      <tr key={id} className="hover:bg-[var(--color-surface-secondary)]/50">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label="Select fee structure"
                            checked={selection.selectedSet.has(id)}
                            onChange={() => selection.toggleOne(id)}
                            className="h-4 w-4 rounded border-slate-300"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-[var(--color-text)]">{off?.institution?.canonicalName ?? '—'}</div>
                          <div className="text-xs text-[var(--color-text-muted)]">{off?.programme?.name ?? '—'}</div>
                        </td>
                        <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                          <div>{sess?.name ?? '—'}</div>
                          <div className="text-xs text-[var(--color-text-muted)]">{quota?.name ?? 'General'} {cat?.code ? `· ${cat.code}` : ''}</div>
                        </td>
                        <td className="px-4 py-3 font-semibold text-[var(--color-text)]">
                          ₹{Number(item.totalAnnualAmount ?? 0).toLocaleString('en-IN')}/yr
                          {item.totalProgrammeAmount ? (
                            <div className="text-xs font-normal text-[var(--color-text-muted)]">
                              Total: ₹{Number(item.totalProgrammeAmount).toLocaleString('en-IN')}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setEditTarget({
                                resource: 'fee-structures',
                                id,
                                totalAnnualAmount: String(item.totalAnnualAmount ?? ''),
                                totalProgrammeAmount: String(item.totalProgrammeAmount ?? ''),
                                notes: String(item.notes ?? ''),
                              })
                            }
                          >
                            <Pencil className="w-3.5 h-3.5 mr-1" />
                            Edit
                          </Button>
                          <RowDeleteButton
                            itemName={off?.institution?.canonicalName ?? 'fee structure'}
                            loading={deleteOneMutation.isPending}
                            onConfirm={() =>
                              deleteOneMutation.mutateAsync(id).then(() => {})
                            }
                          />
                        </td>
                      </tr>
                    );
                  }

                  const isActive = Boolean(item.isActive ?? true);
                  const sess = item.academicSession as { name?: string } | null;
                  const auth = item.authority as { shortName?: string; name?: string } | null;
                  return (
                    <tr key={id} className="hover:bg-[var(--color-surface-secondary)]/50">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label="Select record"
                          checked={selection.selectedSet.has(id)}
                          onChange={() => selection.toggleOne(id)}
                          className="h-4 w-4 rounded border-slate-300"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[var(--color-text)]">{String(item.cycleName ?? item.name ?? '')}</div>
                        <div className="text-xs text-[var(--color-text-muted)]">{String(item.cycleCode ?? item.code ?? '')}</div>
                      </td>
                      <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                        {tab === 'cycles'
                          ? `${sess?.name ?? '—'} · ${auth?.shortName ?? auth?.name ?? '—'}`
                          : String(item.authorityScope ?? 'CENTRAL')}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {isActive ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            tab === 'cycles'
                              ? setEditTarget({
                                  resource: 'cycles',
                                  id,
                                  cycleName: String(item.cycleName ?? ''),
                                  academicSessionId: String(
                                    item.academicSessionId ??
                                      (item.academicSession as { id?: string } | undefined)?.id ??
                                      '',
                                  ),
                                  authorityId: String(
                                    item.authorityId ??
                                      (item.authority as { id?: string } | undefined)?.id ??
                                      '',
                                  ),
                                  stateId: String(
                                    item.stateId ??
                                      (item.state as { id?: string } | undefined)?.id ??
                                      '',
                                  ),
                                })
                              : setEditTarget({
                                  resource: 'authorities',
                                  id,
                                  name: String(item.name ?? ''),
                                  shortName: String(item.shortName ?? ''),
                                  authorityScope: String(item.authorityScope ?? 'CENTRAL'),
                                  countryId: String(item.countryId ?? defaultCountryId),
                                  stateId: String(
                                    item.stateId ??
                                      (item.state as { id?: string } | undefined)?.id ??
                                      '',
                                  ),
                                  websiteUrl: String(item.websiteUrl ?? ''),
                                })
                          }
                        >
                          <Pencil className="w-3.5 h-3.5 mr-1" />
                          Edit
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => toggleMutation.mutate({ id, isActive: !isActive })}>
                          {isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                        <RowDeleteButton
                          itemName={String(item.cycleName ?? item.name ?? 'record')}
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
        title={`Add ${tab === 'cutoffs' ? 'Historical Cutoff' : tab === 'seat-matrices' ? 'Seat Matrix' : tab === 'fee-structures' ? 'Fee Structure' : tab === 'cycles' ? 'Admission Cycle' : 'Admission Authority'}`}
      >
        {tab === 'cutoffs' && (
          <div className="space-y-3">
            <Select value={cutoffForm.offeringId} onChange={(e) => setCutoffForm({ ...cutoffForm, offeringId: e.target.value })}>
              <option value="">Select Programme Offering *</option>
              {lookups?.offerings?.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.institution.shortName ?? o.institution.canonicalName} — {o.programme.shortName ?? o.programme.name}
                </option>
              ))}
            </Select>
            <Select value={cutoffForm.academicSessionId} onChange={(e) => setCutoffForm({ ...cutoffForm, academicSessionId: e.target.value })}>
              <option value="">Select Academic Session *</option>
              {lookups?.academicSessions?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <Select value={cutoffForm.examinationId} onChange={(e) => setCutoffForm({ ...cutoffForm, examinationId: e.target.value })}>
              <option value="">Select Examination (optional)</option>
              {lookups?.examinations?.map((ex) => <option key={ex.id} value={ex.id}>{ex.shortName ?? ex.name}</option>)}
            </Select>
            <Select value={cutoffForm.counsellingRoundId} onChange={(e) => setCutoffForm({ ...cutoffForm, counsellingRoundId: e.target.value })}>
              <option value="">Select Counselling Round (optional)</option>
              {lookups?.counsellingRounds?.map((r) => (
                <option key={r.id} value={r.id}>
                  Round {r.roundNumber}: {r.roundName}
                </option>
              ))}
            </Select>
            <Select value={cutoffForm.quotaId} onChange={(e) => setCutoffForm({ ...cutoffForm, quotaId: e.target.value })}>
              <option value="">Select Quota *</option>
              {lookups?.quotas?.map((q) => <option key={q.id} value={q.id}>{q.name}</option>)}
            </Select>
            <Select value={cutoffForm.reservationCategoryId} onChange={(e) => setCutoffForm({ ...cutoffForm, reservationCategoryId: e.target.value })}>
              <option value="">Select Category *</option>
              {lookups?.categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <Select value={cutoffForm.cutoffType} onChange={(e) => setCutoffForm({ ...cutoffForm, cutoffType: e.target.value })}>
              <option value="ALL_INDIA_RANK">All India Rank</option>
              <option value="STATE_RANK">State Rank</option>
              <option value="SCORE">Score</option>
              <option value="PERCENTAGE">Percentage</option>
            </Select>
            {(cutoffForm.cutoffType === 'ALL_INDIA_RANK' || cutoffForm.cutoffType === 'STATE_RANK') && (
              <div className="grid grid-cols-2 gap-2">
                <Input type="number" min={1} placeholder="Opening Rank" value={cutoffForm.openingRank} onChange={(e) => setCutoffForm({ ...cutoffForm, openingRank: e.target.value })} />
                <Input type="number" min={1} placeholder="Closing Rank" value={cutoffForm.closingRank} onChange={(e) => setCutoffForm({ ...cutoffForm, closingRank: e.target.value })} />
              </div>
            )}
            {cutoffForm.cutoffType === 'SCORE' && (
              <div className="grid grid-cols-2 gap-2">
                <Input type="number" min={0} step="0.01" placeholder="Opening Score" value={cutoffForm.openingScore} onChange={(e) => setCutoffForm({ ...cutoffForm, openingScore: e.target.value })} />
                <Input type="number" min={0} step="0.01" placeholder="Closing Score" value={cutoffForm.closingScore} onChange={(e) => setCutoffForm({ ...cutoffForm, closingScore: e.target.value })} />
              </div>
            )}
            {cutoffForm.cutoffType === 'PERCENTAGE' && (
              <Input type="number" min={0} max={100} step="0.01" placeholder="Cutoff Percentage (0–100)" value={cutoffForm.cutoffPercentage} onChange={(e) => setCutoffForm({ ...cutoffForm, cutoffPercentage: e.target.value })} />
            )}
            <Input placeholder="Official Source URL" value={cutoffForm.sourceUrl} onChange={(e) => setCutoffForm({ ...cutoffForm, sourceUrl: e.target.value })} />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button
                disabled={!cutoffForm.offeringId || !cutoffForm.academicSessionId || !cutoffForm.quotaId || !cutoffForm.reservationCategoryId || createMutation.isPending}
                onClick={() => createMutation.mutate()}
              >
                Save
              </Button>
            </div>
          </div>
        )}

        {tab === 'seat-matrices' && (
          <div className="space-y-3">
            <Select value={seatForm.admissionCycleId} onChange={(e) => setSeatForm({ ...seatForm, admissionCycleId: e.target.value })}>
              <option value="">Select Admission Cycle *</option>
              {lookups?.cycles?.map((c) => <option key={c.id} value={c.id}>{c.cycleName}</option>)}
            </Select>
            <Select value={seatForm.offeringId} onChange={(e) => setSeatForm({ ...seatForm, offeringId: e.target.value })}>
              <option value="">Select Programme Offering *</option>
              {lookups?.offerings?.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.institution.shortName ?? o.institution.canonicalName} — {o.programme.shortName ?? o.programme.name}
                </option>
              ))}
            </Select>
            <Select value={seatForm.academicSessionId} onChange={(e) => setSeatForm({ ...seatForm, academicSessionId: e.target.value })}>
              <option value="">Select Academic Session *</option>
              {lookups?.academicSessions?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <Input type="number" placeholder="Total Approved Seats *" value={seatForm.totalApprovedSeats} onChange={(e) => setSeatForm({ ...seatForm, totalApprovedSeats: e.target.value })} />
            <Input placeholder="Intake Notes (optional)" value={seatForm.intakeNotes} onChange={(e) => setSeatForm({ ...seatForm, intakeNotes: e.target.value })} />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button
                disabled={!seatForm.admissionCycleId || !seatForm.offeringId || !seatForm.academicSessionId || !seatForm.totalApprovedSeats || createMutation.isPending}
                onClick={() => createMutation.mutate()}
              >
                Save
              </Button>
            </div>
          </div>
        )}

        {tab === 'fee-structures' && (
          <div className="space-y-3">
            <Select value={feeForm.offeringId} onChange={(e) => setFeeForm({ ...feeForm, offeringId: e.target.value })}>
              <option value="">Select Programme Offering *</option>
              {lookups?.offerings?.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.institution.shortName ?? o.institution.canonicalName} — {o.programme.shortName ?? o.programme.name}
                </option>
              ))}
            </Select>
            <Select value={feeForm.academicSessionId} onChange={(e) => setFeeForm({ ...feeForm, academicSessionId: e.target.value })}>
              <option value="">Select Academic Session *</option>
              {lookups?.academicSessions?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <Select value={feeForm.quotaId} onChange={(e) => setFeeForm({ ...feeForm, quotaId: e.target.value })}>
              <option value="">Select Quota (optional)</option>
              {lookups?.quotas?.map((q) => <option key={q.id} value={q.id}>{q.name}</option>)}
            </Select>
            <Select value={feeForm.reservationCategoryId} onChange={(e) => setFeeForm({ ...feeForm, reservationCategoryId: e.target.value })}>
              <option value="">Select Category (optional)</option>
              {lookups?.categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <div className="grid grid-cols-2 gap-2">
              <Input type="number" placeholder="Annual Amount (INR) *" value={feeForm.totalAnnualAmount} onChange={(e) => setFeeForm({ ...feeForm, totalAnnualAmount: e.target.value })} />
              <Input type="number" placeholder="Total Programme (INR)" value={feeForm.totalProgrammeAmount} onChange={(e) => setFeeForm({ ...feeForm, totalProgrammeAmount: e.target.value })} />
            </div>
            <Input placeholder="Notes / Source" value={feeForm.notes} onChange={(e) => setFeeForm({ ...feeForm, notes: e.target.value })} />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button
                disabled={!feeForm.offeringId || !feeForm.academicSessionId || !feeForm.totalAnnualAmount || createMutation.isPending}
                onClick={() => createMutation.mutate()}
              >
                Save
              </Button>
            </div>
          </div>
        )}

        {tab === 'cycles' && (
          <div className="space-y-3">
            <Input placeholder="Cycle Code * (e.g., MCC_UG_2026)" value={cycleForm.cycleCode} onChange={(e) => setCycleForm({ ...cycleForm, cycleCode: e.target.value })} />
            <Input placeholder="Cycle Name *" value={cycleForm.cycleName} onChange={(e) => setCycleForm({ ...cycleForm, cycleName: e.target.value })} />
            <Select value={cycleForm.academicSessionId} onChange={(e) => setCycleForm({ ...cycleForm, academicSessionId: e.target.value })}>
              <option value="">Select Academic Session *</option>
              {lookups?.academicSessions?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <Select value={cycleForm.authorityId} onChange={(e) => setCycleForm({ ...cycleForm, authorityId: e.target.value })}>
              <option value="">Select Authority *</option>
              {lookups?.authorities?.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </Select>
            <Select value={cycleForm.stateId} onChange={(e) => setCycleForm({ ...cycleForm, stateId: e.target.value })}>
              <option value="">All India / Central (optional state)</option>
              {lookups?.states?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button
                disabled={!cycleForm.cycleCode || !cycleForm.cycleName || !cycleForm.academicSessionId || !cycleForm.authorityId || createMutation.isPending}
                onClick={() => createMutation.mutate()}
              >
                Save
              </Button>
            </div>
          </div>
        )}

        {tab === 'authorities' && (
          <div className="space-y-3">
            <Input placeholder="Code * (e.g., MCC)" value={authForm.code} onChange={(e) => setAuthForm({ ...authForm, code: e.target.value })} />
            <Input placeholder="Name *" value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} />
            <Input placeholder="Short Name (e.g., MCC)" value={authForm.shortName} onChange={(e) => setAuthForm({ ...authForm, shortName: e.target.value })} />
            <Select value={authForm.authorityScope} onChange={(e) => setAuthForm({ ...authForm, authorityScope: e.target.value })}>
              <option value="CENTRAL">Central</option>
              <option value="STATE">State</option>
            </Select>
            <Select value={authForm.stateId} onChange={(e) => setAuthForm({ ...authForm, stateId: e.target.value })}>
              <option value="">All India / No State</option>
              {lookups?.states?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <Input placeholder="Website URL" value={authForm.websiteUrl} onChange={(e) => setAuthForm({ ...authForm, websiteUrl: e.target.value })} />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button
                disabled={!authForm.code || !authForm.name || createMutation.isPending}
                onClick={() => createMutation.mutate()}
              >
                Save
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Edit ${editTarget?.resource === 'cutoffs' ? 'Historical Cutoff' : editTarget?.resource === 'seat-matrices' ? 'Seat Matrix' : editTarget?.resource === 'fee-structures' ? 'Fee Structure' : editTarget?.resource === 'cycles' ? 'Admission Cycle' : 'Admission Authority'}`}
      >
        {editTarget?.resource === 'cutoffs' && (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                Programme Offering *
              </label>
              <Select
                value={editTarget.offeringId ?? ''}
                onChange={(e) => setEditTarget({ ...editTarget, offeringId: e.target.value })}
              >
                <option value="">Select Programme Offering *</option>
                {lookups?.offerings?.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.institution.shortName ?? o.institution.canonicalName} — {o.programme.shortName ?? o.programme.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                Academic Session *
              </label>
              <Select
                value={editTarget.academicSessionId ?? ''}
                onChange={(e) => setEditTarget({ ...editTarget, academicSessionId: e.target.value })}
              >
                <option value="">Select Academic Session *</option>
                {lookups?.academicSessions?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                  Examination
                </label>
                <Select
                  value={editTarget.examinationId ?? ''}
                  onChange={(e) => setEditTarget({ ...editTarget, examinationId: e.target.value })}
                >
                  <option value="">No Examination</option>
                  {lookups?.examinations?.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.shortName ?? ex.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                  Counselling Round
                </label>
                <Select
                  value={editTarget.counsellingRoundId ?? ''}
                  onChange={(e) => setEditTarget({ ...editTarget, counsellingRoundId: e.target.value })}
                >
                  <option value="">No Counselling Round</option>
                  {lookups?.counsellingRounds?.map((r) => (
                    <option key={r.id} value={r.id}>
                      Round {r.roundNumber}: {r.roundName}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                  Quota *
                </label>
                <Select
                  value={editTarget.quotaId ?? ''}
                  onChange={(e) => setEditTarget({ ...editTarget, quotaId: e.target.value })}
                >
                  <option value="">Select Quota *</option>
                  {lookups?.quotas?.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                  Category *
                </label>
                <Select
                  value={editTarget.reservationCategoryId ?? ''}
                  onChange={(e) => setEditTarget({ ...editTarget, reservationCategoryId: e.target.value })}
                >
                  <option value="">Select Category *</option>
                  {lookups?.categories?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                Cutoff Metric Type *
              </label>
              <Select
                value={editTarget.cutoffType ?? 'ALL_INDIA_RANK'}
                onChange={(e) => setEditTarget({ ...editTarget, cutoffType: e.target.value })}
              >
                <option value="ALL_INDIA_RANK">All India Rank</option>
                <option value="STATE_RANK">State Rank</option>
                <option value="SCORE">Score</option>
                <option value="PERCENTAGE">Percentage</option>
              </Select>
            </div>
            {(editTarget.cutoffType === 'ALL_INDIA_RANK' || editTarget.cutoffType === 'STATE_RANK' || !editTarget.cutoffType) && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                    Opening Rank
                  </label>
                  <Input
                    type="number"
                    min={1}
                    placeholder="Opening Rank"
                    value={editTarget.openingRank ?? ''}
                    onChange={(e) => setEditTarget({ ...editTarget, openingRank: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                    Closing Rank
                  </label>
                  <Input
                    type="number"
                    min={1}
                    placeholder="Closing Rank"
                    value={editTarget.closingRank ?? ''}
                    onChange={(e) => setEditTarget({ ...editTarget, closingRank: e.target.value })}
                  />
                </div>
              </div>
            )}
            {editTarget.cutoffType === 'SCORE' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                    Opening Score
                  </label>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Opening Score"
                    value={editTarget.openingScore ?? ''}
                    onChange={(e) => setEditTarget({ ...editTarget, openingScore: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                    Closing Score
                  </label>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Closing Score"
                    value={editTarget.closingScore ?? ''}
                    onChange={(e) => setEditTarget({ ...editTarget, closingScore: e.target.value })}
                  />
                </div>
              </div>
            )}
            {editTarget.cutoffType === 'PERCENTAGE' && (
              <div>
                <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                  Cutoff Percentage (0–100)
                </label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  placeholder="Cutoff Percentage (0–100)"
                  value={editTarget.cutoffPercentage ?? ''}
                  onChange={(e) => setEditTarget({ ...editTarget, cutoffPercentage: e.target.value })}
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                Official Source URL
              </label>
              <Input
                placeholder="Official Source URL"
                value={editTarget.sourceUrl ?? ''}
                onChange={(e) => setEditTarget({ ...editTarget, sourceUrl: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button
                disabled={
                  !editTarget.offeringId ||
                  !editTarget.academicSessionId ||
                  !editTarget.quotaId ||
                  !editTarget.reservationCategoryId ||
                  updateMutation.isPending
                }
                onClick={() => updateMutation.mutate()}
              >
                Update
              </Button>
            </div>
          </div>
        )}
        {editTarget?.resource === 'cycles' && (
          <div className="space-y-3">
            <Input placeholder="Cycle Name *" value={editTarget.cycleName ?? ''} onChange={(e) => setEditTarget({ ...editTarget, cycleName: e.target.value })} />
            <Select value={editTarget.academicSessionId ?? ''} onChange={(e) => setEditTarget({ ...editTarget, academicSessionId: e.target.value })}>
              <option value="">Select Academic Session *</option>
              {lookups?.academicSessions?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <Select value={editTarget.authorityId ?? ''} onChange={(e) => setEditTarget({ ...editTarget, authorityId: e.target.value })}>
              <option value="">Select Authority *</option>
              {lookups?.authorities?.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </Select>
            <Select value={editTarget.stateId ?? ''} onChange={(e) => setEditTarget({ ...editTarget, stateId: e.target.value })}>
              <option value="">All India / Central (optional state)</option>
              {lookups?.states?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button disabled={!editTarget.cycleName?.trim() || updateMutation.isPending} onClick={() => updateMutation.mutate()}>
                Update
              </Button>
            </div>
          </div>
        )}
        {editTarget?.resource === 'authorities' && (
          <div className="space-y-3">
            <Input placeholder="Authority Name *" value={editTarget.name ?? ''} onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })} />
            <Input placeholder="Short Name" value={editTarget.shortName ?? ''} onChange={(e) => setEditTarget({ ...editTarget, shortName: e.target.value })} />
            <Select value={editTarget.authorityScope ?? 'CENTRAL'} onChange={(e) => setEditTarget({ ...editTarget, authorityScope: e.target.value })}>
              <option value="CENTRAL">Central</option>
              <option value="STATE">State</option>
            </Select>
            <Select value={editTarget.stateId ?? ''} onChange={(e) => setEditTarget({ ...editTarget, stateId: e.target.value })}>
              <option value="">All India / No State</option>
              {lookups?.states?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <Input placeholder="Website URL" value={editTarget.websiteUrl ?? ''} onChange={(e) => setEditTarget({ ...editTarget, websiteUrl: e.target.value })} />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button disabled={!editTarget.name?.trim() || updateMutation.isPending} onClick={() => updateMutation.mutate()}>
                Update
              </Button>
            </div>
          </div>
        )}
        {editTarget?.resource === 'seat-matrices' && (
          <div className="space-y-3">
            <Input type="number" placeholder="Total Approved Seats *" value={editTarget.totalApprovedSeats ?? ''} onChange={(e) => setEditTarget({ ...editTarget, totalApprovedSeats: e.target.value })} />
            <Input placeholder="Intake Notes" value={editTarget.intakeNotes ?? ''} onChange={(e) => setEditTarget({ ...editTarget, intakeNotes: e.target.value })} />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button disabled={!editTarget.totalApprovedSeats || updateMutation.isPending} onClick={() => updateMutation.mutate()}>
                Update
              </Button>
            </div>
          </div>
        )}
        {editTarget?.resource === 'fee-structures' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Input type="number" placeholder="Annual Amount (INR) *" value={editTarget.totalAnnualAmount ?? ''} onChange={(e) => setEditTarget({ ...editTarget, totalAnnualAmount: e.target.value })} />
              <Input type="number" placeholder="Total Programme (INR)" value={editTarget.totalProgrammeAmount ?? ''} onChange={(e) => setEditTarget({ ...editTarget, totalProgrammeAmount: e.target.value })} />
            </div>
            <Input placeholder="Notes / Source" value={editTarget.notes ?? ''} onChange={(e) => setEditTarget({ ...editTarget, notes: e.target.value })} />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
              <Button disabled={!editTarget.totalAnnualAmount || updateMutation.isPending} onClick={() => updateMutation.mutate()}>
                Update
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
