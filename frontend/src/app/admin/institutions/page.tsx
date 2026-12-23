'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Globe2,
  GraduationCap,
  History,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  XCircle,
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

type TabKey =
  | 'institutions'
  | 'universities'
  | 'boards'
  | 'ai-discovery'
  | 'review-queue'
  | 'data-quality'
  | 'verification-history';

type AiDiscoveryMode = 'single' | 'bulk' | 'universities' | 'boards';

export default function AdminInstitutionsPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<TabKey>('institutions');
  const [search, setSearch] = useState('');
  const [stateId, setStateId] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);

  // Manual CRUD state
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

  // AI Discovery state
  const [aiMode, setAiMode] = useState<AiDiscoveryMode>('single');
  const [singleForm, setSingleForm] = useState({
    institutionName: '',
    countryId: '',
    stateId: '',
    institutionTypeId: '',
    officialWebsite: '',
  });
  const [singleMatches, setSingleMatches] = useState<Array<Record<string, unknown>>>([]);
  const [groundingSources, setGroundingSources] = useState<Array<{ title?: string; uri?: string }>>([]);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [extractedDraft, setExtractedDraft] = useState<Record<string, unknown>>({});
  const [extractedDuplicates, setExtractedDuplicates] = useState<Array<Record<string, unknown>>>([]);
  const [saveOverrides, setSaveOverrides] = useState({
    institutionTypeId: '',
    ownershipId: '',
    countryId: '',
    stateId: '',
  });

  const [bulkForm, setBulkForm] = useState({
    countryId: '',
    stateId: '',
    institutionTypeId: '',
    ownershipId: '',
    academicYear: '',
    sourceUrl: '',
  });
  const [bulkResults, setBulkResults] = useState<Array<Record<string, unknown>>>([]);

  const [univDiscoveryForm, setUnivDiscoveryForm] = useState({
    universityName: '',
    countryId: '',
    stateId: '',
    universityType: '',
  });
  const [discoveredUniversities, setDiscoveredUniversities] = useState<Array<Record<string, unknown>>>([]);

  const [boardDiscoveryForm, setBoardDiscoveryForm] = useState({
    boardName: '',
    countryId: '',
    stateId: '',
  });
  const [discoveredBoards, setDiscoveredBoards] = useState<Array<Record<string, unknown>>>([]);

  const [affiliatedModal, setAffiliatedModal] = useState<{
    open: boolean;
    universityId: string;
    universityName: string;
    colleges: Array<Record<string, unknown>>;
  }>({ open: false, universityId: '', universityName: '', colleges: [] });

  const { data: lookups } = useQuery({
    queryKey: ['admin-institution-lookups'],
    queryFn: () => adminService.getInstitutionLookups(),
  });

  const defaultCountryId = lookups?.countries?.[0]?.id ?? '';

  const { data: stats } = useQuery({
    queryKey: ['admin-institution-ai-stats'],
    queryFn: () => adminService.getInstitutionAiStats(),
  });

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

  const { data: proposalsData, isLoading: proposalsLoading } = useQuery({
    queryKey: ['admin-institution-proposals', page],
    queryFn: () => adminService.listInstitutionProposals({ status: 'PENDING', page, limit: 15 }),
    enabled: tab === 'review-queue',
  });

  const { data: duplicatesData, isLoading: duplicatesLoading } = useQuery({
    queryKey: ['admin-institution-duplicates', page],
    queryFn: () => adminService.listInstitutionDuplicates({ status: 'PENDING', page, limit: 15 }),
    enabled: tab === 'review-queue',
  });

  const { data: qualityData, isLoading: qualityLoading } = useQuery({
    queryKey: ['admin-institution-quality', page],
    queryFn: () => adminService.listInstitutionDataQuality({ page, limit: 15 }),
    enabled: tab === 'data-quality',
  });

  const { data: historyData, isLoading: historyLoading } = useQuery({
    queryKey: ['admin-institution-history', page],
    queryFn: () => adminService.listInstitutionVerificationHistory({ page, limit: 15 }),
    enabled: tab === 'verification-history',
  });

  // Manual CRUD mutations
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
      qc.invalidateQueries({ queryKey: ['admin-institution-ai-stats'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to create institution'),
  });

  const updateInstMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      adminService.updateInstitution(id, payload),
    onSuccess: () => {
      toast.success('Institution updated');
      qc.invalidateQueries({ queryKey: ['admin-institutions'] });
      qc.invalidateQueries({ queryKey: ['admin-institution-ai-stats'] });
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
      qc.invalidateQueries({ queryKey: ['admin-institution-ai-stats'] });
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
      qc.invalidateQueries({ queryKey: ['admin-institution-ai-stats'] });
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

  // AI Mutations
  const discoverSingleMutation = useMutation({
    mutationFn: () =>
      adminService.discoverSingleInstitution({
        institutionName: singleForm.institutionName,
        countryId: singleForm.countryId || defaultCountryId,
        stateId: singleForm.stateId || undefined,
        institutionTypeId: singleForm.institutionTypeId || undefined,
        officialWebsite: singleForm.officialWebsite || undefined,
      }),
    onSuccess: (res) => {
      setSingleMatches(res.matches ?? []);
      setGroundingSources(res.groundingSources ?? []);
      if (res.fallbackUsed) {
        toast.info(
          res.providerMessage ??
            `Gemini quota reached — found ${res.matches?.length ?? 0} candidate(s) from public directories.`,
        );
      } else {
        toast.success(`Found ${res.matches?.length ?? 0} official candidate(s)`);
      }
    },
    onError: (e: Error) => toast.error(e.message || 'AI discovery failed'),
  });

  const extractCompleteMutation = useMutation({
    mutationFn: ({ name, url }: { name: string; url: string }) =>
      adminService.extractCompleteInstitution({
        institutionName: name,
        sourceUrl: url,
        countryId: singleForm.countryId || defaultCountryId,
        stateId: singleForm.stateId || undefined,
      }),
    onSuccess: (res) => {
      setExtractedDraft(res.extracted ?? {});
      setExtractedDuplicates(res.potentialDuplicates ?? []);
      setSaveOverrides({
        institutionTypeId: singleForm.institutionTypeId || lookups?.institutionTypes?.[0]?.id || '',
        ownershipId: lookups?.ownerships?.[0]?.id || '',
        countryId: singleForm.countryId || defaultCountryId,
        stateId: singleForm.stateId || '',
      });
      setReviewModalOpen(true);
    },
    onError: (e: Error) => toast.error(e.message || 'Extraction failed'),
  });

  const saveAiInstitutionMutation = useMutation({
    mutationFn: (mode: 'DRAFT' | 'VERIFIED' | 'PUBLISHED') =>
      adminService.saveAiInstitution({
        canonicalName: extractedDraft.canonicalName,
        shortName: extractedDraft.shortName || null,
        institutionCode: extractedDraft.institutionCode || null,
        aisheCode: extractedDraft.aisheCode || null,
        establishedYear: extractedDraft.establishedYear ? Number(extractedDraft.establishedYear) : null,
        autonomyStatus: extractedDraft.autonomyStatus || null,
        description: extractedDraft.description || null,
        officialWebsite: extractedDraft.officialWebsite || null,
        officialEmail: extractedDraft.officialEmail || null,
        admissionEmail: extractedDraft.admissionEmail || null,
        officialPhone: extractedDraft.officialPhone || null,
        fullAddress: extractedDraft.fullAddress || null,
        pincode: extractedDraft.pincode || null,
        recognizingAuthority: extractedDraft.recognizingAuthority || null,
        accreditationBody: extractedDraft.accreditationBody || null,
        accreditationGrade: extractedDraft.accreditationGrade || null,
        sourceUrl: extractedDraft.sourceUrl || null,
        countryId: saveOverrides.countryId || defaultCountryId,
        stateId: saveOverrides.stateId || null,
        institutionTypeId: saveOverrides.institutionTypeId,
        ownershipId: saveOverrides.ownershipId || null,
        mode,
      }),
    onSuccess: (_, mode) => {
      toast.success(`Institution saved (${mode})`);
      setReviewModalOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-institutions'] });
      qc.invalidateQueries({ queryKey: ['admin-institution-ai-stats'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Save failed'),
  });

  const bulkDiscoverMutation = useMutation({
    mutationFn: () =>
      adminService.bulkDiscoverInstitutions({
        countryId: bulkForm.countryId || defaultCountryId,
        stateId: bulkForm.stateId || undefined,
        institutionTypeId: bulkForm.institutionTypeId || undefined,
        ownershipId: bulkForm.ownershipId || undefined,
        academicYear: bulkForm.academicYear || undefined,
        sourceUrl: bulkForm.sourceUrl || undefined,
      }),
    onSuccess: (res) => {
      setBulkResults(res.institutions ?? []);
      setGroundingSources(res.groundingSources ?? []);
      toast.success(`Discovered ${res.institutions?.length ?? 0} institutions`);
    },
    onError: (e: Error) => toast.error(e.message || 'Bulk discovery failed'),
  });

  const discoverUnivMutation = useMutation({
    mutationFn: () =>
      adminService.discoverUniversitiesAi({
        universityName: univDiscoveryForm.universityName || undefined,
        countryId: univDiscoveryForm.countryId || defaultCountryId,
        stateId: univDiscoveryForm.stateId || undefined,
        universityType: univDiscoveryForm.universityType || undefined,
      }),
    onSuccess: (res) => {
      setDiscoveredUniversities(res.universities ?? []);
      setGroundingSources(res.groundingSources ?? []);
      toast.success(`Found ${res.universities?.length ?? 0} universities`);
    },
    onError: (e: Error) => toast.error(e.message || 'University discovery failed'),
  });

  const saveDiscoveredUnivMutation = useMutation({
    mutationFn: () =>
      adminService.saveDiscoveredUniversitiesAi({
        universities: discoveredUniversities.map((u) => ({
          name: u.name,
          shortName: u.shortName || null,
          universityCategory: u.universityCategory || 'STATE_PUBLIC',
          aisheCode: u.aisheCode || null,
          ugcId: u.ugcId || null,
          establishedYear: u.establishedYear || null,
          countryId: univDiscoveryForm.countryId || defaultCountryId,
          stateId: univDiscoveryForm.stateId || null,
          websiteUrl: u.websiteUrl || null,
        })),
      }),
    onSuccess: (res) => {
      toast.success(`Saved ${res.count} universities`);
      qc.invalidateQueries({ queryKey: ['admin-universities'] });
      qc.invalidateQueries({ queryKey: ['admin-institution-ai-stats'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to save universities'),
  });

  const discoverBoardMutation = useMutation({
    mutationFn: () =>
      adminService.discoverBoardsAi({
        boardName: boardDiscoveryForm.boardName || undefined,
        countryId: boardDiscoveryForm.countryId || defaultCountryId,
        stateId: boardDiscoveryForm.stateId || undefined,
      }),
    onSuccess: (res) => {
      setDiscoveredBoards(res.boards ?? []);
      setGroundingSources(res.groundingSources ?? []);
      toast.success(`Found ${res.boards?.length ?? 0} boards`);
    },
    onError: (e: Error) => toast.error(e.message || 'Board discovery failed'),
  });

  const saveDiscoveredBoardsMutation = useMutation({
    mutationFn: () =>
      adminService.saveDiscoveredBoardsAi({
        boards: discoveredBoards.map((b) => ({
          code: b.code,
          name: b.name,
          shortName: b.shortName || null,
          boardScope: b.boardScope || 'STATE',
          countryId: boardDiscoveryForm.countryId || defaultCountryId,
          stateId: boardDiscoveryForm.stateId || null,
          websiteUrl: b.websiteUrl || null,
        })),
      }),
    onSuccess: (res) => {
      toast.success(`Saved ${res.count} education boards`);
      qc.invalidateQueries({ queryKey: ['admin-boards'] });
      qc.invalidateQueries({ queryKey: ['admin-institution-ai-stats'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to save boards'),
  });

  const discoverCollegesMutation = useMutation({
    mutationFn: (univId: string) => adminService.discoverUniversityCollegesAi(univId),
    onSuccess: (res) => {
      setAffiliatedModal({
        open: true,
        universityId: res.university.id,
        universityName: res.university.name,
        colleges: res.colleges ?? [],
      });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to discover affiliated colleges'),
  });

  const saveCollegesMutation = useMutation({
    mutationFn: () =>
      adminService.saveUniversityCollegesAi(affiliatedModal.universityId, {
        colleges: affiliatedModal.colleges.map((c) => ({
          officialName: c.officialName,
          collegeCode: c.collegeCode || null,
          affiliationType: c.affiliationType || 'AFFILIATED',
          officialWebsite: c.officialWebsite || null,
          sourceUrl: c.sourceUrl || null,
        })),
      }),
    onSuccess: (res) => {
      toast.success(`Mapped ${res.mappedCount} affiliated college(s) to university`);
      setAffiliatedModal({ open: false, universityId: '', universityName: '', colleges: [] });
      qc.invalidateQueries({ queryKey: ['admin-institutions'] });
      qc.invalidateQueries({ queryKey: ['admin-institution-ai-stats'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to map affiliated colleges'),
  });

  const enrichMutation = useMutation({
    mutationFn: (id: string) => adminService.enrichInstitution(id),
    onSuccess: (res) => {
      toast.success(`Created ${res.proposalsCreated} enrichment proposal(s) for review`);
      qc.invalidateQueries({ queryKey: ['admin-institution-proposals'] });
      qc.invalidateQueries({ queryKey: ['admin-institution-ai-stats'] });
    },
    onError: (e: Error) => toast.error(e.message || 'AI enrichment failed'),
  });

  const reviewProposalMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'APPROVE' | 'REJECT' }) =>
      adminService.reviewInstitutionProposal(id, { decision }),
    onSuccess: () => {
      toast.success('Proposal reviewed');
      qc.invalidateQueries({ queryKey: ['admin-institution-proposals'] });
      qc.invalidateQueries({ queryKey: ['admin-institution-ai-stats'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Review failed'),
  });

  const scanDuplicatesMutation = useMutation({
    mutationFn: () => adminService.scanInstitutionDuplicates(),
    onSuccess: (res) => {
      toast.success(`Scanned ${res.scanned} institutions, detected ${res.detected} duplicate pair(s)`);
      qc.invalidateQueries({ queryKey: ['admin-institution-duplicates'] });
      qc.invalidateQueries({ queryKey: ['admin-institution-ai-stats'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Scan failed'),
  });

  const resolveDuplicateMutation = useMutation({
    mutationFn: ({
      id,
      action,
      primaryInstitutionId,
    }: {
      id: string;
      action: 'MERGE' | 'DISMISS';
      primaryInstitutionId?: string;
    }) => adminService.resolveInstitutionDuplicate(id, { action, primaryInstitutionId, createAlias: true }),
    onSuccess: () => {
      toast.success('Duplicate group resolved');
      qc.invalidateQueries({ queryKey: ['admin-institution-duplicates'] });
      qc.invalidateQueries({ queryKey: ['admin-institutions'] });
      qc.invalidateQueries({ queryKey: ['admin-institution-ai-stats'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Resolution failed'),
  });

  const activeData = tab === 'institutions' ? instData : tab === 'universities' ? univData : boardData;
  const isLoading = tab === 'institutions' ? instLoading : tab === 'universities' ? univLoading : boardLoading;
  const items = Array.isArray(activeData?.data) ? activeData.data : [];
  const meta = activeData?.meta;

  const deleteBasePath =
    tab === 'institutions'
      ? '/admin/institutions'
      : tab === 'universities'
        ? '/admin/universities'
        : '/admin/boards';
  const visibleIds = items.map((item) => String(item.id));
  const selection = useRowSelection(visibleIds);

  const deleteOneMutation = useMutation({
    mutationFn: (id: string) =>
      adminService.deleteEducationItem(deleteBasePath, id),
    onSuccess: () => {
      toast.success('Deleted successfully');
      selection.clearSelection();
      qc.invalidateQueries({ queryKey: ['admin-institutions'] });
      qc.invalidateQueries({ queryKey: ['admin-universities'] });
      qc.invalidateQueries({ queryKey: ['admin-boards'] });
      qc.invalidateQueries({ queryKey: ['admin-institution-ai-stats'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Delete failed'),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) =>
      adminService.bulkDeleteEducationItems(deleteBasePath, ids),
    onSuccess: (res) => {
      toast.success(`Deleted ${res.deletedCount} record(s)`);
      selection.clearSelection();
      qc.invalidateQueries({ queryKey: ['admin-institutions'] });
      qc.invalidateQueries({ queryKey: ['admin-universities'] });
      qc.invalidateQueries({ queryKey: ['admin-boards'] });
      qc.invalidateQueries({ queryKey: ['admin-institution-ai-stats'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Bulk delete failed'),
  });

  const tabs: Array<{ key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'institutions', label: 'Colleges', icon: Building2 },
    { key: 'universities', label: 'Universities', icon: GraduationCap },
    { key: 'boards', label: 'Boards', icon: Globe2 },
    { key: 'ai-discovery', label: 'AI Discovery', icon: Sparkles },
    { key: 'review-queue', label: `Review Queue${stats?.pendingAiReview ? ` (${stats.pendingAiReview})` : ''}`, icon: ClipboardCheck },
    { key: 'data-quality', label: `Incomplete${stats?.incompleteRecords ? ` (${stats.incompleteRecords})` : ''}`, icon: ShieldCheck },
    { key: 'verification-history', label: 'History', icon: History },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">Colleges &amp; Universities</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Manage colleges, universities, and education boards. Use AI Discovery or add manually.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setTab('ai-discovery')}>
            <Sparkles className="w-4 h-4 mr-1.5" />
            Discover with AI
          </Button>
          {(tab === 'institutions' || tab === 'universities' || tab === 'boards') && (
            tab === 'institutions' ? (
              <Link href="/admin/institutions/new">
                <Button>
                  <Plus className="w-4 h-4 mr-1.5" />
                  Add College
                </Button>
              </Link>
            ) : tab === 'universities' ? (
              <Link href="/admin/institutions/universities/new">
                <Button>
                  <Plus className="w-4 h-4 mr-1.5" />
                  Add University
                </Button>
              </Link>
            ) : (
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="w-4 h-4 mr-1.5" />
                Add Board
              </Button>
            )
          )}
        </div>
      </div>

      {/* 4 Actionable KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: 'Colleges',
            val: stats?.totalInstitutions ?? '—',
            sub: `${stats?.publishedInstitutions ?? 0} published · ${stats?.verifiedInstitutions ?? 0} verified`,
            target: 'institutions' as TabKey,
          },
          {
            label: 'Universities',
            val: stats?.universitiesCount ?? '—',
            sub: 'Central, State & Private',
            target: 'universities' as TabKey,
          },
          {
            label: 'Education Boards',
            val: stats?.boardsCount ?? '—',
            sub: 'National & State boards',
            target: 'boards' as TabKey,
          },
          {
            label: 'Needs Attention',
            val: (stats?.pendingAiReview ?? 0) + (stats?.incompleteRecords ?? 0),
            sub: `${stats?.pendingAiReview ?? 0} review · ${stats?.incompleteRecords ?? 0} incomplete`,
            target: (stats?.pendingAiReview ? 'review-queue' : 'data-quality') as TabKey,
          },
        ].map((stat) => (
          <button
            key={stat.label}
            type="button"
            onClick={() => { setTab(stat.target); setPage(1); }}
            className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
              tab === stat.target
                ? 'border-indigo-300 bg-indigo-50/40 shadow-xs'
                : 'border-slate-200 bg-white hover:border-indigo-200'
            }`}
          >
            <div className="text-xs font-medium text-[var(--color-text-secondary)]">
              {stat.label}
            </div>
            <div className="text-2xl font-extrabold text-[var(--color-text)] mt-1">
              {String(stat.val)}
            </div>
            <div className="text-[11px] text-[var(--color-text-muted)] mt-0.5 truncate">
              {stat.sub}
            </div>
          </button>
        ))}
      </div>

      {/* 7 Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--color-border)] pb-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => { setTab(t.key); setPage(1); }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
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

      {/* Tabs 1-3: Institutions, Universities, Education Boards */}
      {(tab === 'institutions' || tab === 'universities' || tab === 'boards') && (
        <>
          <Card className="p-3">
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
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 w-full rounded-xl bg-[var(--color-surface-secondary)] animate-pulse" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="font-medium text-[var(--color-text)]">No {tab} found</p>
              <p className="text-sm text-[var(--color-text-secondary)] mt-1">
                Try adjusting your filters, add manually, or use AI Discovery.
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
                        <th className="w-10 px-4 py-2.5">
                          <input
                            type="checkbox"
                            aria-label="Select all"
                            checked={selection.allSelected}
                            onChange={selection.toggleAll}
                            className="h-4 w-4 rounded border-slate-300"
                          />
                        </th>
                        <th className="px-4 py-2.5 font-medium">Name</th>
                      <th className="px-4 py-2.5 font-medium">State</th>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                      <th className="px-4 py-2.5 font-medium text-right">Actions</th>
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
                          <td className="px-4 py-2.5">
                            <input
                              type="checkbox"
                              aria-label={`Select ${name}`}
                              checked={selection.selectedSet.has(id)}
                              onChange={() => selection.toggleOne(id)}
                              className="h-4 w-4 rounded border-slate-300"
                            />
                          </td>
                          <td className="px-4 py-2.5">
                            {tab === 'institutions' ? (
                              <Link
                                href={`/admin/institutions/${id}`}
                                className="font-medium text-[var(--color-primary)] hover:underline"
                              >
                                {name}
                              </Link>
                            ) : tab === 'universities' ? (
                              <Link
                                href={`/admin/institutions/universities/${id}`}
                                className="font-medium text-[var(--color-primary)] hover:underline"
                              >
                                {name}
                              </Link>
                            ) : (
                              <div className="font-medium text-[var(--color-text)]">{name}</div>
                            )}
                            {shortName && (
                              <div className="text-xs text-[var(--color-text-muted)]">{shortName}</div>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-[var(--color-text-secondary)]">
                            {stateObj?.name ?? 'All India / Central'}
                          </td>
                          <td className="px-4 py-2.5">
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
                          <td className="px-4 py-2.5 text-right space-x-1.5 whitespace-nowrap">
                            {tab === 'institutions' && (
                              <>
                                <Link href={`/admin/institutions/${id}${pubStatus === 'DRAFT' ? '?mode=wizard' : ''}`}>
                                  <Button size="sm" variant="outline">
                                    {pubStatus === 'DRAFT' ? 'Resume Setup' : 'Edit'}
                                  </Button>
                                </Link>
                                {verStatus !== 'VERIFIED' && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      updateInstMutation.mutate({ id, payload: { verificationStatus: 'VERIFIED' } })
                                    }
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Verify
                                  </Button>
                                )}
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
                                <Link href={`/admin/institutions/universities/${id}`}>
                                  <Button size="sm" variant="outline">
                                    {pubStatus === 'DRAFT' ? 'Resume Setup' : 'View'}
                                  </Button>
                                </Link>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={discoverCollegesMutation.isPending}
                                  onClick={() => discoverCollegesMutation.mutate(id)}
                                >
                                  <Sparkles className="w-3.5 h-3.5 mr-1" /> Affiliated Colleges
                                </Button>
                                {verStatus !== 'VERIFIED' && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      updateUnivMutation.mutate({
                                        id,
                                        payload: { verificationStatus: 'VERIFIED' },
                                      })
                                    }
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Verify
                                  </Button>
                                )}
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
                            <RowDeleteButton
                              itemName={name || 'record'}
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
        </>
      )}

      {/* Tab 4: AI Discovery */}
      {tab === 'ai-discovery' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'single' as AiDiscoveryMode, label: 'Find Individual Institution' },
              { id: 'bulk' as AiDiscoveryMode, label: 'Bulk Institution Discovery' },
              { id: 'universities' as AiDiscoveryMode, label: 'Discover Universities' },
              { id: 'boards' as AiDiscoveryMode, label: 'Discover Education Boards' },
            ].map((m) => (
              <Button
                key={m.id}
                size="sm"
                variant={aiMode === m.id ? 'primary' : 'outline'}
                onClick={() => setAiMode(m.id)}
              >
                {m.label}
              </Button>
            ))}
          </div>

          {aiMode === 'single' && (
            <Card className="p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Input
                  placeholder="Institution Name * (e.g., RV College of Engineering)"
                  value={singleForm.institutionName}
                  onChange={(e) => setSingleForm({ ...singleForm, institutionName: e.target.value })}
                />
                <Select
                  value={singleForm.countryId || defaultCountryId}
                  onChange={(e) => setSingleForm({ ...singleForm, countryId: e.target.value })}
                >
                  {lookups?.countries?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
                <Select
                  value={singleForm.stateId}
                  onChange={(e) => setSingleForm({ ...singleForm, stateId: e.target.value })}
                >
                  <option value="">All States (Optional)</option>
                  {lookups?.states?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
                <Select
                  value={singleForm.institutionTypeId}
                  onChange={(e) => setSingleForm({ ...singleForm, institutionTypeId: e.target.value })}
                >
                  <option value="">Institution Type (Optional)</option>
                  {lookups?.institutionTypes?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </Select>
                <Input
                  className="md:col-span-2"
                  placeholder="Official Website URL (Optional, e.g., https://www.rvce.edu.in)"
                  value={singleForm.officialWebsite}
                  onChange={(e) => setSingleForm({ ...singleForm, officialWebsite: e.target.value })}
                />
              </div>
              <div className="flex justify-end">
                <Button
                  disabled={!singleForm.institutionName || discoverSingleMutation.isPending}
                  onClick={() => discoverSingleMutation.mutate()}
                >
                  <Sparkles className="w-4 h-4 mr-1.5" />
                  {discoverSingleMutation.isPending ? 'Searching Official Sources...' : 'Find Institution with AI'}
                </Button>
              </div>

              {singleMatches.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-[var(--color-border)]">
                  <h3 className="text-sm font-semibold text-[var(--color-text)]">Matching Official Candidates</h3>
                  {singleMatches.map((m, idx) => {
                    const name = String(m.officialName ?? '');
                    const url = String(m.sourceUrl ?? m.officialWebsite ?? '');
                    return (
                      <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg border border-[var(--color-border)]">
                        <div>
                          <div className="font-medium text-[var(--color-text)]">{name}</div>
                          <div className="text-xs text-[var(--color-text-secondary)]">
                            {[m.stateName, m.institutionType, m.aisheCode ? `AISHE: ${String(m.aisheCode)}` : null].filter(Boolean).join(' • ')}
                          </div>
                          {url && (
                            <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-[var(--color-primary)] hover:underline mt-0.5">
                              {url} <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <Button
                          size="sm"
                          disabled={!url || extractCompleteMutation.isPending}
                          onClick={() => extractCompleteMutation.mutate({ name, url })}
                        >
                          {extractCompleteMutation.isPending ? 'Extracting...' : 'Fetch Complete Details'}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          )}

          {aiMode === 'bulk' && (
            <Card className="p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Select
                  value={bulkForm.countryId || defaultCountryId}
                  onChange={(e) => setBulkForm({ ...bulkForm, countryId: e.target.value })}
                >
                  {lookups?.countries?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
                <Select
                  value={bulkForm.stateId}
                  onChange={(e) => setBulkForm({ ...bulkForm, stateId: e.target.value })}
                >
                  <option value="">All States / UTs</option>
                  {lookups?.states?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
                <Select
                  value={bulkForm.institutionTypeId}
                  onChange={(e) => setBulkForm({ ...bulkForm, institutionTypeId: e.target.value })}
                >
                  <option value="">All Institution Types</option>
                  {lookups?.institutionTypes?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </Select>
                <Select
                  value={bulkForm.ownershipId}
                  onChange={(e) => setBulkForm({ ...bulkForm, ownershipId: e.target.value })}
                >
                  <option value="">All Ownership Types</option>
                  {lookups?.ownerships?.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </Select>
                <Input
                  placeholder="Academic Year (e.g., 2025-26)"
                  value={bulkForm.academicYear}
                  onChange={(e) => setBulkForm({ ...bulkForm, academicYear: e.target.value })}
                />
                <Input
                  placeholder="Official Source URL (Optional)"
                  value={bulkForm.sourceUrl}
                  onChange={(e) => setBulkForm({ ...bulkForm, sourceUrl: e.target.value })}
                />
              </div>
              <div className="flex justify-end">
                <Button disabled={bulkDiscoverMutation.isPending} onClick={() => bulkDiscoverMutation.mutate()}>
                  <Sparkles className="w-4 h-4 mr-1.5" />
                  {bulkDiscoverMutation.isPending ? 'Discovering Institutions...' : 'Discover Institutions in Bulk'}
                </Button>
              </div>
              {bulkResults.length > 0 && (
                <div className="overflow-x-auto border-t border-[var(--color-border)] pt-3">
                  <table className="w-full text-sm">
                    <thead className="bg-[var(--color-surface-secondary)] text-left">
                      <tr>
                        <th className="px-3 py-2">Institution</th>
                        <th className="px-3 py-2">Location</th>
                        <th className="px-3 py-2">Code / AISHE</th>
                        <th className="px-3 py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border)]">
                      {bulkResults.map((row, i) => (
                        <tr key={i}>
                          <td className="px-3 py-2 font-medium">{String(row.canonicalName ?? '')}</td>
                          <td className="px-3 py-2 text-xs text-[var(--color-text-secondary)]">
                            {[row.districtName, row.stateName].filter(Boolean).join(', ')}
                          </td>
                          <td className="px-3 py-2 text-xs">{String(row.aisheCode ?? row.institutionCode ?? '—')}</td>
                          <td className="px-3 py-2 text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={!row.officialWebsite && !row.sourceUrl}
                              onClick={() =>
                                extractCompleteMutation.mutate({
                                  name: String(row.canonicalName ?? ''),
                                  url: String(row.officialWebsite ?? row.sourceUrl ?? ''),
                                })
                              }
                            >
                              Extract &amp; Review
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {aiMode === 'universities' && (
            <Card className="p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Input
                  placeholder="University Name (Optional)"
                  value={univDiscoveryForm.universityName}
                  onChange={(e) => setUnivDiscoveryForm({ ...univDiscoveryForm, universityName: e.target.value })}
                />
                <Select
                  value={univDiscoveryForm.stateId}
                  onChange={(e) => setUnivDiscoveryForm({ ...univDiscoveryForm, stateId: e.target.value })}
                >
                  <option value="">All States / UTs</option>
                  {lookups?.states?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
                <Select
                  value={univDiscoveryForm.universityType}
                  onChange={(e) => setUnivDiscoveryForm({ ...univDiscoveryForm, universityType: e.target.value })}
                >
                  <option value="">All Categories</option>
                  <option value="CENTRAL">Central University</option>
                  <option value="STATE_PUBLIC">State Public University</option>
                  <option value="STATE_PRIVATE">State Private University</option>
                  <option value="DEEMED">Deemed University</option>
                  <option value="INI">Institute of National Importance</option>
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <Button disabled={discoverUnivMutation.isPending} onClick={() => discoverUnivMutation.mutate()}>
                  <Sparkles className="w-4 h-4 mr-1.5" />
                  {discoverUnivMutation.isPending ? 'Searching UGC/AISHE...' : 'Discover Universities'}
                </Button>
                {discoveredUniversities.length > 0 && (
                  <Button variant="outline" disabled={saveDiscoveredUnivMutation.isPending} onClick={() => saveDiscoveredUnivMutation.mutate()}>
                    Save All ({discoveredUniversities.length})
                  </Button>
                )}
              </div>
              {discoveredUniversities.length > 0 && (
                <div className="space-y-2 border-t border-[var(--color-border)] pt-3">
                  {discoveredUniversities.map((u, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg border border-[var(--color-border)] flex justify-between items-center text-sm">
                      <div>
                        <span className="font-medium">{String(u.name ?? '')}</span>
                        <span className="text-xs text-[var(--color-text-muted)] ml-2">
                          {String(u.universityCategory ?? '')} {u.aisheCode ? `• ${String(u.aisheCode)}` : ''}
                        </span>
                      </div>
                      {Boolean(u.websiteUrl) && (
                        <a href={String(u.websiteUrl)} target="_blank" rel="noreferrer" className="text-xs text-[var(--color-primary)] hover:underline">
                          Official Site
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {aiMode === 'boards' && (
            <Card className="p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Input
                  placeholder="Board Name (Optional, e.g., Karnataka PU Board)"
                  value={boardDiscoveryForm.boardName}
                  onChange={(e) => setBoardDiscoveryForm({ ...boardDiscoveryForm, boardName: e.target.value })}
                />
                <Select
                  value={boardDiscoveryForm.stateId}
                  onChange={(e) => setBoardDiscoveryForm({ ...boardDiscoveryForm, stateId: e.target.value })}
                >
                  <option value="">National / All States</option>
                  {lookups?.states?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <Button disabled={discoverBoardMutation.isPending} onClick={() => discoverBoardMutation.mutate()}>
                  <Sparkles className="w-4 h-4 mr-1.5" />
                  {discoverBoardMutation.isPending ? 'Searching Official Boards...' : 'Discover Education Boards'}
                </Button>
                {discoveredBoards.length > 0 && (
                  <Button variant="outline" disabled={saveDiscoveredBoardsMutation.isPending} onClick={() => saveDiscoveredBoardsMutation.mutate()}>
                    Save All ({discoveredBoards.length})
                  </Button>
                )}
              </div>
              {discoveredBoards.length > 0 && (
                <div className="space-y-2 border-t border-[var(--color-border)] pt-3">
                  {discoveredBoards.map((b, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg border border-[var(--color-border)] flex justify-between items-center text-sm">
                      <div>
                        <span className="font-semibold mr-2">{String(b.code ?? '')}</span>
                        <span>{String(b.name ?? '')}</span>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {String(b.boardScope ?? 'STATE')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {groundingSources.length > 0 && (
            <Card className="p-3">
              <div className="text-xs font-semibold text-[var(--color-text-secondary)] mb-1.5">
                Discovery Sources
              </div>
              <div className="flex flex-wrap gap-2">
                {groundingSources.map((src, i) => (
                  <a
                    key={i}
                    href={src.uri}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-[var(--color-surface-secondary)] text-[var(--color-primary)] hover:underline"
                  >
                    {src.title || src.uri} <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Tab 5: Review Queue (Proposals & Duplicates) */}
      {tab === 'review-queue' && (
        <div className="space-y-5">
          <Card className="p-4 space-y-3">
            <h2 className="text-base font-semibold text-[var(--color-text)]">AI Enrichment Change Proposals</h2>
            {proposalsLoading ? (
              <div className="h-20 animate-pulse bg-[var(--color-surface-secondary)] rounded-lg" />
            ) : !proposalsData?.data?.length ? (
              <p className="text-sm text-[var(--color-text-secondary)]">No pending AI enrichment proposals.</p>
            ) : (
              <div className="space-y-2">
                {proposalsData.data.map((p) => (
                  <div key={String(p.id)} className="p-3 rounded-lg border border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-sm">
                      <div className="font-medium text-[var(--color-text)]">
                        {String(p.institutionName)} — <span className="text-[var(--color-primary)]">{String(p.fieldKey)}</span>
                      </div>
                      <div className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                        Current: <span className="line-through">{JSON.stringify(p.currentValue)}</span> → Proposed:{' '}
                        <span className="font-medium text-emerald-700">{JSON.stringify(p.proposedValue)}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => reviewProposalMutation.mutate({ id: String(p.id), decision: 'REJECT' })}
                      >
                        <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => reviewProposalMutation.mutate({ id: String(p.id), decision: 'APPROVE' })}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Approve &amp; Apply
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--color-text)]">Detected Duplicate Groups</h2>
              <Button size="sm" variant="outline" onClick={() => scanDuplicatesMutation.mutate()}>
                Re-scan Now
              </Button>
            </div>
            {duplicatesLoading ? (
              <div className="h-20 animate-pulse bg-[var(--color-surface-secondary)] rounded-lg" />
            ) : !duplicatesData?.data?.length ? (
              <p className="text-sm text-[var(--color-text-secondary)]">No pending duplicate groups detected.</p>
            ) : (
              <div className="space-y-2">
                {duplicatesData.data.map((g) => {
                  const primary = g.primaryInstitution as { id: string; canonicalName: string } | null;
                  const dup = g.duplicateInstitution as { id: string; canonicalName: string } | null;
                  return (
                    <div key={String(g.id)} className="p-3 rounded-lg border border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-sm">
                        <div className="font-medium text-[var(--color-text)]">
                          {primary?.canonicalName ?? String(g.primaryInstitutionId ?? '')} ↔ {dup?.canonicalName ?? String(g.duplicateInstitutionId ?? '')}
                        </div>
                        <div className="text-xs text-[var(--color-text-secondary)]">
                          Match Score: {String(g.matchScore)}% • Reasons: {Array.isArray(g.matchReasons) ? g.matchReasons.join(', ') : ''}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => resolveDuplicateMutation.mutate({ id: String(g.id), action: 'DISMISS' })}
                        >
                          Dismiss
                        </Button>
                        <Button
                          size="sm"
                          onClick={() =>
                            resolveDuplicateMutation.mutate({
                              id: String(g.id),
                              action: 'MERGE',
                              primaryInstitutionId: primary?.id,
                            })
                          }
                        >
                          Merge Records
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Tab 6: Data Quality */}
      {tab === 'data-quality' && (
        <Card className="overflow-hidden">
          {qualityLoading ? (
            <div className="p-6 text-sm text-[var(--color-text-secondary)]">Calculating completeness scores...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--color-surface-secondary)] text-left text-[var(--color-text-secondary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Institution</th>
                    <th className="px-4 py-2.5 font-medium">Completeness</th>
                    <th className="px-4 py-2.5 font-medium">Missing Fields</th>
                    <th className="px-4 py-2.5 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {(qualityData?.data ?? []).map((row) => {
                    const missing = Array.isArray(row.missingFields) ? row.missingFields : [];
                    return (
                      <tr key={String(row.id)}>
                        <td className="px-4 py-2.5 font-medium">
                          <Link href={`/admin/institutions/${String(row.id)}`} className="text-[var(--color-primary)] hover:underline">
                            {String(row.canonicalName)}
                          </Link>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            Number(row.score) >= 80 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {String(row.score)}%
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-[var(--color-text-secondary)]">
                          {missing.length > 0 ? missing.join(', ') : 'All key fields present'}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={missing.length === 0 || enrichMutation.isPending}
                            onClick={() => enrichMutation.mutate(String(row.id))}
                          >
                            <Sparkles className="w-3.5 h-3.5 mr-1" /> Complete with AI
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Tab 7: Verification History */}
      {tab === 'verification-history' && (
        <Card className="overflow-hidden">
          {historyLoading ? (
            <div className="p-6 text-sm text-[var(--color-text-secondary)]">Loading verification logs...</div>
          ) : !historyData?.data?.length ? (
            <div className="p-8 text-center text-sm text-[var(--color-text-secondary)]">
              No verification history entries recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--color-surface-secondary)] text-left text-[var(--color-text-secondary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Institution</th>
                    <th className="px-4 py-2.5 font-medium">Type</th>
                    <th className="px-4 py-2.5 font-medium">Source Authority</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-4 py-2.5 font-medium">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {historyData.data.map((h) => (
                    <tr key={String(h.id)}>
                      <td className="px-4 py-2.5 font-medium">{String(h.institutionName)}</td>
                      <td className="px-4 py-2.5 text-xs">{String(h.verificationType)}</td>
                      <td className="px-4 py-2.5 text-xs">
                        {h.sourceUrl ? (
                          <a href={String(h.sourceUrl)} target="_blank" rel="noreferrer" className="text-[var(--color-primary)] hover:underline">
                            {String(h.sourceAuthority || h.sourceUrl)}
                          </a>
                        ) : (
                          String(h.sourceAuthority || '—')
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                          {String(h.status)}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[var(--color-text-secondary)]">
                        {new Date(String(h.createdAt)).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* AI Auto-Fill Review Modal */}
      <Modal open={reviewModalOpen} onClose={() => setReviewModalOpen(false)} title="AI Auto-Fill Review &amp; Registration">
        <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
          {extractedDuplicates.length > 0 && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              Potential duplicate(s) already in database:{' '}
              {extractedDuplicates.map((d) => String(d.canonicalName)).join(', ')}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Input
              placeholder="Canonical Name *"
              value={String(extractedDraft.canonicalName ?? '')}
              onChange={(e) => setExtractedDraft({ ...extractedDraft, canonicalName: e.target.value })}
            />
            <Input
              placeholder="Short Name"
              value={String(extractedDraft.shortName ?? '')}
              onChange={(e) => setExtractedDraft({ ...extractedDraft, shortName: e.target.value })}
            />
            <Input
              placeholder="AISHE Code"
              value={String(extractedDraft.aisheCode ?? '')}
              onChange={(e) => setExtractedDraft({ ...extractedDraft, aisheCode: e.target.value })}
            />
            <Input
              placeholder="Established Year"
              type="number"
              value={String(extractedDraft.establishedYear ?? '')}
              onChange={(e) => setExtractedDraft({ ...extractedDraft, establishedYear: e.target.value })}
            />
            <Select
              value={saveOverrides.institutionTypeId}
              onChange={(e) => setSaveOverrides({ ...saveOverrides, institutionTypeId: e.target.value })}
            >
              <option value="">Select Institution Type *</option>
              {lookups?.institutionTypes?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
            <Select
              value={saveOverrides.ownershipId}
              onChange={(e) => setSaveOverrides({ ...saveOverrides, ownershipId: e.target.value })}
            >
              <option value="">Select Ownership *</option>
              {lookups?.ownerships?.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </Select>
            <Input
              placeholder="Official Website"
              value={String(extractedDraft.officialWebsite ?? '')}
              onChange={(e) => setExtractedDraft({ ...extractedDraft, officialWebsite: e.target.value })}
            />
            <Input
              placeholder="Official Email"
              value={String(extractedDraft.officialEmail ?? '')}
              onChange={(e) => setExtractedDraft({ ...extractedDraft, officialEmail: e.target.value })}
            />
            <Input
              placeholder="Accreditation Body (e.g., NAAC)"
              value={String(extractedDraft.accreditationBody ?? '')}
              onChange={(e) => setExtractedDraft({ ...extractedDraft, accreditationBody: e.target.value })}
            />
            <Input
              placeholder="Accreditation Grade (e.g., A+)"
              value={String(extractedDraft.accreditationGrade ?? '')}
              onChange={(e) => setExtractedDraft({ ...extractedDraft, accreditationGrade: e.target.value })}
            />
          </div>
          <Input
            placeholder="Full Address"
            value={String(extractedDraft.fullAddress ?? '')}
            onChange={(e) => setExtractedDraft({ ...extractedDraft, fullAddress: e.target.value })}
          />
          <div className="text-xs text-[var(--color-text-secondary)]">
            Source URL: {String(extractedDraft.sourceUrl ?? '—')}
          </div>
          {!extractedDraft.canonicalName && (
            <p className="text-xs text-red-600">Canonical institution name is required.</p>
          )}
          {!saveOverrides.institutionTypeId && (
            <p className="text-xs text-red-600">Institution type must be selected.</p>
          )}
          {!(extractedDraft.sourceUrl || extractedDraft.officialWebsite) && (
            <p className="text-xs text-amber-700">Official website or source URL is required before publishing.</p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setReviewModalOpen(false)}>Cancel</Button>
            <Button
              variant="outline"
              disabled={!extractedDraft.canonicalName || !saveOverrides.institutionTypeId || saveAiInstitutionMutation.isPending}
              onClick={() => saveAiInstitutionMutation.mutate('DRAFT')}
            >
              Save Draft
            </Button>
            <Button
              disabled={
                !extractedDraft.canonicalName ||
                !saveOverrides.institutionTypeId ||
                !(extractedDraft.sourceUrl || extractedDraft.officialWebsite) ||
                saveAiInstitutionMutation.isPending
              }
              onClick={() => saveAiInstitutionMutation.mutate('PUBLISHED')}
            >
              Approve &amp; Publish
            </Button>
          </div>
        </div>
      </Modal>

      {/* Affiliated Colleges Discovery Modal */}
      <Modal
        open={affiliatedModal.open}
        onClose={() => setAffiliatedModal({ open: false, universityId: '', universityName: '', colleges: [] })}
        title={`Affiliated Colleges — ${affiliatedModal.universityName}`}
      >
        <div className="space-y-3">
          <div className="space-y-2 max-h-[55vh] overflow-y-auto">
            {affiliatedModal.colleges.length === 0 ? (
              <p className="text-sm text-[var(--color-text-secondary)]">No affiliated colleges extracted.</p>
            ) : (
              affiliatedModal.colleges.map((c, idx) => (
                <div key={idx} className="p-2.5 rounded border border-[var(--color-border)] text-sm">
                  <div className="font-medium">{String(c.officialName ?? '')}</div>
                  <div className="text-xs text-[var(--color-text-secondary)]">
                    {[c.collegeCode, c.districtName, c.affiliationType].filter(Boolean).join(' • ')}
                  </div>
                </div>
              ))
            )}
          </div>
          {affiliatedModal.colleges.length > 0 && (
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border)]">
              <Button
                variant="outline"
                onClick={() => setAffiliatedModal({ open: false, universityId: '', universityName: '', colleges: [] })}
              >
                Close
              </Button>
              <Button
                disabled={saveCollegesMutation.isPending}
                onClick={() => saveCollegesMutation.mutate()}
              >
                {saveCollegesMutation.isPending
                  ? 'Mapping...'
                  : `Save & Map ${affiliatedModal.colleges.length} Colleges`}
              </Button>
            </div>
          )}
        </div>
      </Modal>

      {/* Preserved Manual Create Modal */}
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
