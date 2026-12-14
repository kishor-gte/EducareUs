'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, CheckCircle2, Globe2, GraduationCap, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { adminService } from '@/services/admin.service';

type TabKey = 'institutions' | 'universities' | 'boards';

export default function AdminInstitutionsPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<TabKey>('institutions');
  const [search, setSearch] = useState('');
  const [stateId, setStateId] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);

  const [instForm, setInstForm] = useState({
    canonicalName: '',
    shortName: '',
    institutionTypeId: '',
    ownershipId: '',
    countryId: '',
    stateId: '',
    establishedYear: '',
  });
  const [univForm, setUnivForm] = useState({
    name: '',
    shortName: '',
    universityCategory: 'STATE_PUBLIC',
    aisheCode: '',
    countryId: '',
    stateId: '',
    websiteUrl: '',
  });
  const [boardForm, setBoardForm] = useState({
    code: '',
    name: '',
    shortName: '',
    boardScope: 'STATE',
    countryId: '',
    stateId: '',
    websiteUrl: '',
  });

  const { data: lookups } = useQuery({
    queryKey: ['admin-institution-lookups'],
    queryFn: () => adminService.getInstitutionLookups(),
  });

  const defaultCountryId = lookups?.countries?.[0]?.id ?? '';

  const { data: instData, isLoading: instLoading } = useQuery({
    queryKey: ['admin-institutions', { search, stateId, page }],
    queryFn: () => adminService.listInstitutions({ search, stateId, page, limit: 15 }),
    enabled: tab === 'institutions',
  });

  const { data: univData, isLoading: univLoading } = useQuery({
    queryKey: ['admin-universities', { search, stateId, page }],
    queryFn: () => adminService.listUniversities({ search, stateId, page, limit: 15 }),
    enabled: tab === 'universities',
  });

  const { data: boardData, isLoading: boardLoading } = useQuery({
    queryKey: ['admin-boards', { search, stateId, page }],
    queryFn: () => adminService.listBoards({ search, stateId, page, limit: 15 }),
    enabled: tab === 'boards',
  });

  const createInstMutation = useMutation({
    mutationFn: () =>
      adminService.createInstitution({
        canonicalName: instForm.canonicalName,
        shortName: instForm.shortName || undefined,
        institutionTypeId: instForm.institutionTypeId,
        ownershipId: instForm.ownershipId,
        countryId: instForm.countryId || defaultCountryId,
        stateId: instForm.stateId || undefined,
        establishedYear: instForm.establishedYear ? Number(instForm.establishedYear) : undefined,
      }),
    onSuccess: () => {
      toast.success('Institution created');
      setCreateOpen(false);
      setInstForm({ canonicalName: '', shortName: '', institutionTypeId: '', ownershipId: '', countryId: '', stateId: '', establishedYear: '' });
      qc.invalidateQueries({ queryKey: ['admin-institutions'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to create institution'),
  });

  const updateInstMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      adminService.updateInstitution(id, payload),
    onSuccess: () => {
      toast.success('Institution updated');
      qc.invalidateQueries({ queryKey: ['admin-institutions'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Update failed'),
  });

  const createUnivMutation = useMutation({
    mutationFn: () =>
      adminService.createUniversity({
        name: univForm.name,
        shortName: univForm.shortName || undefined,
        universityCategory: univForm.universityCategory,
        aisheCode: univForm.aisheCode || undefined,
        countryId: univForm.countryId || defaultCountryId,
        stateId: univForm.stateId || undefined,
        websiteUrl: univForm.websiteUrl || undefined,
      }),
    onSuccess: () => {
      toast.success('University created');
      setCreateOpen(false);
      setUnivForm({ name: '', shortName: '', universityCategory: 'STATE_PUBLIC', aisheCode: '', countryId: '', stateId: '', websiteUrl: '' });
      qc.invalidateQueries({ queryKey: ['admin-universities'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to create university'),
  });

  const updateUnivMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      adminService.updateUniversity(id, payload),
    onSuccess: () => {
      toast.success('University updated');
      qc.invalidateQueries({ queryKey: ['admin-universities'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Update failed'),
  });

  const createBoardMutation = useMutation({
    mutationFn: () =>
      adminService.createBoard({
        code: boardForm.code,
        name: boardForm.name,
        shortName: boardForm.shortName || undefined,
        boardScope: boardForm.boardScope,
        countryId: boardForm.countryId || defaultCountryId,
        stateId: boardForm.stateId || undefined,
        websiteUrl: boardForm.websiteUrl || undefined,
      }),
    onSuccess: () => {
      toast.success('Education board created');
      setCreateOpen(false);
      setBoardForm({ code: '', name: '', shortName: '', boardScope: 'STATE', countryId: '', stateId: '', websiteUrl: '' });
      qc.invalidateQueries({ queryKey: ['admin-boards'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to create board'),
  });

  const updateBoardMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      adminService.updateBoard(id, payload),
    onSuccess: () => {
      toast.success('Education board updated');
      qc.invalidateQueries({ queryKey: ['admin-boards'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Update failed'),
  });

  const activeData = tab === 'institutions' ? instData : tab === 'universities' ? univData : boardData;
  const isLoading = tab === 'institutions' ? instLoading : tab === 'universities' ? univLoading : boardLoading;
  const items = Array.isArray(activeData?.data) ? activeData.data : [];
  const meta = activeData?.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text)]">Institutions & Boards</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Manage educational institutions, universities, and examination boards with verification &amp; publication controls.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4 mr-1.5" />
          Add {tab === 'institutions' ? 'Institution' : tab === 'universities' ? 'University' : 'Board'}
        </Button>
      </div>

      <div className="flex gap-2 border-b border-[var(--color-border)] pb-2">
        {[
          { key: 'institutions' as TabKey, label: 'Institutions', icon: Building2 },
          { key: 'universities' as TabKey, label: 'Universities', icon: GraduationCap },
          { key: 'boards' as TabKey, label: 'Education Boards', icon: Globe2 },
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
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <Input
              className="pl-9"
              placeholder={`Search ${tab}...`}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <Select
            value={stateId}
            onChange={(e) => { setStateId(e.target.value); setPage(1); }}
          >
            <option value="">All States / UTs</option>
            {lookups?.states?.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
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
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">State</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {items.map((item) => {
                  const id = String(item.id);
                  const name = String(item.canonicalName ?? item.name ?? '');
                  const shortName = item.shortName ? String(item.shortName) : null;
                  const stateObj = item.state as { name?: string } | null;
                  const verStatus = item.verificationStatus ? String(item.verificationStatus) : null;
                  const pubStatus = item.publicationStatus ? String(item.publicationStatus) : null;
                  const isActive = Boolean(item.isActive ?? true);

                  return (
                    <tr key={id} className="hover:bg-[var(--color-surface-secondary)]/50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-[var(--color-text)]">{name}</div>
                        {shortName && (
                          <div className="text-xs text-[var(--color-text-muted)]">{shortName}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                        {stateObj?.name ?? 'All India / Central'}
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
                        {tab === 'institutions' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                updateInstMutation.mutate({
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
                                updateInstMutation.mutate({
                                  id,
                                  payload: { publicationStatus: pubStatus === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' },
                                })
                              }
                            >
                              {pubStatus === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                            </Button>
                          </>
                        )}
                        {tab === 'universities' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                updateUnivMutation.mutate({
                                  id,
                                  payload: { verificationStatus: verStatus === 'VERIFIED' ? 'UNVERIFIED' : 'VERIFIED' },
                                })
                              }
                            >
                              {verStatus === 'VERIFIED' ? 'Unverify' : 'Verify'}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                updateUnivMutation.mutate({
                                  id,
                                  payload: { publicationStatus: pubStatus === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' },
                                })
                              }
                            >
                              {pubStatus === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                            </Button>
                          </>
                        )}
                        {tab === 'boards' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              updateBoardMutation.mutate({ id, payload: { isActive: !isActive } })
                            }
                          >
                            {isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        )}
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
        title={`Add ${tab === 'institutions' ? 'Institution' : tab === 'universities' ? 'University' : 'Education Board'}`}
      >
        {tab === 'institutions' && (
          <div className="space-y-3">
            <Input
              placeholder="Canonical Name *"
              value={instForm.canonicalName}
              onChange={(e) => setInstForm({ ...instForm, canonicalName: e.target.value })}
            />
            <Input
              placeholder="Short Name (e.g., AIIMS Delhi)"
              value={instForm.shortName}
              onChange={(e) => setInstForm({ ...instForm, shortName: e.target.value })}
            />
            <Select
              value={instForm.institutionTypeId}
              onChange={(e) => setInstForm({ ...instForm, institutionTypeId: e.target.value })}
            >
              <option value="">Select Institution Type *</option>
              {lookups?.institutionTypes?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
            <Select
              value={instForm.ownershipId}
              onChange={(e) => setInstForm({ ...instForm, ownershipId: e.target.value })}
            >
              <option value="">Select Ownership *</option>
              {lookups?.ownerships?.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </Select>
            <Select
              value={instForm.stateId}
              onChange={(e) => setInstForm({ ...instForm, stateId: e.target.value })}
            >
              <option value="">Select State / UT</option>
              {lookups?.states?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <Input
              type="number"
              placeholder="Established Year (e.g., 1956)"
              value={instForm.establishedYear}
              onChange={(e) => setInstForm({ ...instForm, establishedYear: e.target.value })}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button
                disabled={!instForm.canonicalName || !instForm.institutionTypeId || !instForm.ownershipId || createInstMutation.isPending}
                onClick={() => createInstMutation.mutate()}
              >
                Create
              </Button>
            </div>
          </div>
        )}

        {tab === 'universities' && (
          <div className="space-y-3">
            <Input
              placeholder="University Name *"
              value={univForm.name}
              onChange={(e) => setUnivForm({ ...univForm, name: e.target.value })}
            />
            <Input
              placeholder="Short Name"
              value={univForm.shortName}
              onChange={(e) => setUnivForm({ ...univForm, shortName: e.target.value })}
            />
            <Select
              value={univForm.universityCategory}
              onChange={(e) => setUnivForm({ ...univForm, universityCategory: e.target.value })}
            >
              <option value="CENTRAL">Central University</option>
              <option value="STATE_PUBLIC">State Public University</option>
              <option value="STATE_PRIVATE">State Private University</option>
              <option value="DEEMED">Deemed University</option>
              <option value="INI">Institute of National Importance</option>
            </Select>
            <Input
              placeholder="AISHE Code (optional)"
              value={univForm.aisheCode}
              onChange={(e) => setUnivForm({ ...univForm, aisheCode: e.target.value })}
            />
            <Select
              value={univForm.stateId}
              onChange={(e) => setUnivForm({ ...univForm, stateId: e.target.value })}
            >
              <option value="">Select State / UT</option>
              {lookups?.states?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button
                disabled={!univForm.name || createUnivMutation.isPending}
                onClick={() => createUnivMutation.mutate()}
              >
                Create
              </Button>
            </div>
          </div>
        )}

        {tab === 'boards' && (
          <div className="space-y-3">
            <Input
              placeholder="Board Code * (e.g., CBSE)"
              value={boardForm.code}
              onChange={(e) => setBoardForm({ ...boardForm, code: e.target.value })}
            />
            <Input
              placeholder="Board Name *"
              value={boardForm.name}
              onChange={(e) => setBoardForm({ ...boardForm, name: e.target.value })}
            />
            <Input
              placeholder="Short Name"
              value={boardForm.shortName}
              onChange={(e) => setBoardForm({ ...boardForm, shortName: e.target.value })}
            />
            <Select
              value={boardForm.boardScope}
              onChange={(e) => setBoardForm({ ...boardForm, boardScope: e.target.value })}
            >
              <option value="NATIONAL">National</option>
              <option value="STATE">State</option>
              <option value="INTERNATIONAL">International</option>
            </Select>
            <Select
              value={boardForm.stateId}
              onChange={(e) => setBoardForm({ ...boardForm, stateId: e.target.value })}
            >
              <option value="">Select State / UT (if State board)</option>
              {lookups?.states?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button
                disabled={!boardForm.code || !boardForm.name || createBoardMutation.isPending}
                onClick={() => createBoardMutation.mutate()}
              >
                Create
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
