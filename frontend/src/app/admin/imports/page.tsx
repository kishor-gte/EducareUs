'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  History,
  Link2,
  Plus,
  Search,
  Sparkles,
  Upload,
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

type TabKey = 'ai-import' | 'batches' | 'review-queue' | 'sources' | 'history';
type SourceMethod = 'AI_DISCOVERY' | 'MANUAL_URL' | 'FILE_UPLOAD';

interface CandidateSource {
  title: string;
  authorityName?: string | null;
  sourceUrl?: string | null;
  domain?: string;
  documentType: string;
  academicYear?: string | null;
  counsellingRound?: string | null;
  publicationDate?: string | null;
  verificationStatus: string;
  dataSourceId?: string | null;
  storagePath?: string | null;
  checksumSha256?: string | null;
  mimeType?: string | null;
  fileSizeBytes?: number | null;
  selected: boolean;
}

export default function AdminImportsPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [tab, setTab] = useState<TabKey>('ai-import');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  // Manual Import & Register Source modals
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [sourceModalOpen, setSourceModalOpen] = useState(false);
  const [batchForm, setBatchForm] = useState({
    dataSourceId: '',
    academicSessionId: '',
    batchCode: '',
    totalRows: '',
  });
  const [sourceForm, setSourceForm] = useState({
    code: '',
    name: '',
    organisationName: '',
    sourceCategory: 'COUNSELLING_AUTHORITY',
    officialDomain: '',
    officialUrl: '',
    jurisdictionScope: 'NATIONAL',
  });

  // AI Smart Import Wizard State
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [importType, setImportType] = useState('HISTORICAL_CUTOFFS');
  const [countryId, setCountryId] = useState('');
  const [stateId, setStateId] = useState('');
  const [examinationId, setExaminationId] = useState('');
  const [academicSessionId, setAcademicSessionId] = useState('');
  const [counsellingRound, setCounsellingRound] = useState('');
  const [batchCode, setBatchCode] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [sourceMethod, setSourceMethod] = useState<SourceMethod>('AI_DISCOVERY');
  const [manualUrlInput, setManualUrlInput] = useState('');
  const [discoveredSources, setDiscoveredSources] = useState<CandidateSource[]>([]);
  const [discoveryMessage, setDiscoveryMessage] = useState<string | null>(null);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  const { data: summary } = useQuery({
    queryKey: ['admin-import-summary'],
    queryFn: () => adminService.getImportSummary(),
  });

  const { data: aiLookups } = useQuery({
    queryKey: ['admin-ai-import-lookups'],
    queryFn: () => adminService.getAiImportLookups(),
  });

  const { data: aiStatus } = useQuery({
    queryKey: ['admin-ai-status'],
    queryFn: () => adminService.getAiStatus(),
    enabled: tab === 'history' || tab === 'ai-import',
  });

  const { data: batchesData, isLoading: batchesLoading } = useQuery({
    queryKey: ['admin-imports', 'batches', { search, statusFilter, page, tab }],
    queryFn: () =>
      adminService.listImportItems('batches', {
        search: search || undefined,
        status: tab === 'review-queue' ? 'PROCESSING' : statusFilter || undefined,
        page,
        limit: 15,
      }),
    enabled: tab === 'batches' || tab === 'review-queue',
  });

  const { data: sourcesData, isLoading: sourcesLoading } = useQuery({
    queryKey: ['admin-imports', 'sources', { search, page }],
    queryFn: () =>
      adminService.listImportItems('sources', {
        search: search || undefined,
        page,
        limit: 15,
      }),
    enabled: tab === 'sources',
  });

  const selectedExam = useMemo(
    () => aiLookups?.examinations?.find((e) => e.id === examinationId),
    [aiLookups, examinationId],
  );
  const selectedSession = useMemo(
    () => aiLookups?.academicSessions?.find((s) => s.id === academicSessionId),
    [aiLookups, academicSessionId],
  );

  const generateBatchCode = () => {
    const examPart = selectedExam?.code ?? 'ALL';
    const yearPart = selectedSession?.startYear ?? new Date().getFullYear();
    const typePart =
      importType === 'HISTORICAL_CUTOFFS'
        ? 'CUTOFF'
        : importType === 'SEAT_MATRICES'
          ? 'SEATS'
          : 'SCHED';
    const rndPart = counsellingRound ? counsellingRound.replace(/\s+/g, '').toUpperCase().slice(0, 6) : 'ALL';
    const suffix = Math.floor(1000 + Math.random() * 9000);
    setBatchCode(`${examPart}-${yearPart}-${typePart}-${rndPart}-${suffix}`);
  };

  const validateStep1 = (): boolean => {
    const errs: Record<string, string> = {};
    const typeInfo = aiLookups?.importTypes?.find((t) => t.code === importType);
    if (!importType || !typeInfo?.supported) {
      errs.importType = 'Select a supported import type.';
    }
    if (!academicSessionId) {
      errs.academicSessionId = 'Academic session is required.';
    }
    if (
      (importType === 'HISTORICAL_CUTOFFS' || importType === 'EXAMINATION_SCHEDULES') &&
      !examinationId
    ) {
      errs.examinationId = 'Examination is required for this import type.';
    }
    if (!batchCode.trim()) {
      errs.batchCode = 'Batch code is required. Click Generate to auto-fill.';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const discoverMutation = useMutation({
    mutationFn: () =>
      adminService.discoverAiSources({
        importType,
        examinationId: examinationId || undefined,
        academicSessionId,
        stateId: stateId || undefined,
        counsellingRound: counsellingRound || undefined,
      }),
    onSuccess: (res) => {
      const mapped: CandidateSource[] = (res.sources ?? []).map((s) => ({
        title: String(s.title ?? s.url),
        authorityName: s.authorityName ? String(s.authorityName) : null,
        sourceUrl: s.url ? String(s.url) : null,
        domain: s.domain ? String(s.domain) : undefined,
        documentType: String(s.documentType ?? 'HTML'),
        academicYear: s.academicYear ? String(s.academicYear) : null,
        counsellingRound: s.counsellingRound ? String(s.counsellingRound) : null,
        publicationDate: s.publicationDate ? String(s.publicationDate) : null,
        verificationStatus: String(s.verificationStatus ?? 'PENDING_VERIFICATION'),
        dataSourceId: s.dataSourceId ? String(s.dataSourceId) : null,
        selected: String(s.verificationStatus) === 'VERIFIED_OFFICIAL',
      }));
      setDiscoveredSources(mapped);
      if (mapped.length === 0) {
        setDiscoveryMessage(
          'No verified official document was found for the selected examination, academic year and filters. Please try different filters, provide an official URL, or upload the original document.',
        );
      } else {
        setDiscoveryMessage(null);
      }
      setWizardStep(3);
    },
    onError: (e: Error) => toast.error(e.message || 'Source discovery failed'),
  });

  const validateUrlMutation = useMutation({
    mutationFn: () => adminService.validateManualUrl(manualUrlInput),
    onSuccess: (res) => {
      const candidate: CandidateSource = {
        title: manualUrlInput.split('/').pop() || res.domain,
        authorityName: res.isGovOrNic ? 'Official Government / NIC Portal' : 'Admin Provided URL',
        sourceUrl: res.url,
        domain: res.domain,
        documentType: res.url.toLowerCase().includes('.pdf')
          ? 'PDF'
          : res.url.toLowerCase().includes('.csv')
            ? 'CSV'
            : res.url.toLowerCase().includes('.xlsx')
              ? 'XLSX'
              : 'HTML',
        academicYear: selectedSession ? String(selectedSession.startYear) : null,
        counsellingRound: counsellingRound || null,
        verificationStatus: res.isGovOrNic ? 'VERIFIED_OFFICIAL' : 'PENDING_VERIFICATION',
        selected: true,
      };
      setDiscoveredSources((prev) => [...prev, candidate]);
      setManualUrlInput('');
      setDiscoveryMessage(null);
      setWizardStep(3);
      toast.success('URL validated safely and added');
    },
    onError: (e: Error) => toast.error(e.message || 'Invalid or unsafe URL'),
  });

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingFiles(true);
    try {
      const res = await adminService.uploadAiDocuments(Array.from(files));
      const added: CandidateSource[] = (res.files ?? []).map((f) => ({
        title: String(f.title),
        authorityName: 'Uploaded Official Document',
        documentType: String(f.documentType ?? 'PDF'),
        academicYear: selectedSession ? String(selectedSession.startYear) : null,
        counsellingRound: counsellingRound || null,
        verificationStatus: 'VERIFIED_OFFICIAL',
        storagePath: String(f.storagePath),
        checksumSha256: String(f.checksumSha256),
        mimeType: String(f.mimeType),
        fileSizeBytes: Number(f.fileSizeBytes ?? 0),
        selected: true,
      }));
      setDiscoveredSources((prev) => [...prev, ...added]);
      setDiscoveryMessage(null);
      setWizardStep(3);
      toast.success(`${added.length} document(s) uploaded`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploadingFiles(false);
    }
  };

  const startAiImportMutation = useMutation({
    mutationFn: () => {
      const selected = discoveredSources.filter((s) => s.selected);
      if (selected.length === 0) {
        throw new Error('Select at least one source document to start import');
      }
      return adminService.createAiBatch({
        importType,
        examinationId: examinationId || undefined,
        academicSessionId,
        stateId: stateId || undefined,
        counsellingRound: counsellingRound || undefined,
        sourceMethod,
        batchCode: batchCode.trim(),
        sources: selected.map((s) => ({
          title: s.title,
          authorityName: s.authorityName,
          sourceUrl: s.sourceUrl,
          documentType: s.documentType,
          academicYear: s.academicYear,
          counsellingRound: s.counsellingRound,
          publicationDate: s.publicationDate,
          verificationStatus: s.verificationStatus,
          dataSourceId: s.dataSourceId,
          storagePath: s.storagePath,
          checksumSha256: s.checksumSha256,
          mimeType: s.mimeType,
          fileSizeBytes: s.fileSizeBytes,
        })),
      });
    },
    onSuccess: (res) => {
      toast.success('AI Import Batch created and queued');
      qc.invalidateQueries({ queryKey: ['admin-import-summary'] });
      qc.invalidateQueries({ queryKey: ['admin-imports'] });
      router.push(`/admin/imports/${String(res.batch.id)}`);
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to start AI import'),
  });

  const testConnMutation = useMutation({
    mutationFn: () => adminService.testAiConnection(),
    onSuccess: (res) => {
      toast.success(`Gemini connected (${res.model}, ${res.latencyMs}ms)`);
      qc.invalidateQueries({ queryKey: ['admin-ai-status'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Connection test failed'),
  });

  const createManualBatchMutation = useMutation({
    mutationFn: () =>
      adminService.createImportItem('batches', {
        dataSourceId: batchForm.dataSourceId,
        academicSessionId: batchForm.academicSessionId || undefined,
        batchCode: batchForm.batchCode || undefined,
        totalRows: batchForm.totalRows ? Number(batchForm.totalRows) : 0,
      }),
    onSuccess: () => {
      toast.success('Manual import batch created');
      setManualModalOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-imports'] });
      qc.invalidateQueries({ queryKey: ['admin-import-summary'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to create batch'),
  });

  const createSourceMutation = useMutation({
    mutationFn: () => adminService.createImportItem('sources', sourceForm),
    onSuccess: () => {
      toast.success('Official data source registered');
      setSourceModalOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-imports'] });
      qc.invalidateQueries({ queryKey: ['admin-ai-import-lookups'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to register source'),
  });

  const toggleSourceMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminService.updateImportItem('sources', id, { isActive }),
    onSuccess: () => {
      toast.success('Data source updated');
      qc.invalidateQueries({ queryKey: ['admin-imports'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Update failed'),
  });

  const filteredStates = useMemo(() => {
    if (!countryId) return aiLookups?.states ?? [];
    return (aiLookups?.states ?? []).filter((s) => s.countryId === countryId);
  }, [aiLookups, countryId]);

  const batchItems = Array.isArray(batchesData?.data) ? batchesData.data : [];
  const sourceItems = Array.isArray(sourcesData?.data) ? sourcesData.data : [];
  const activeMeta = tab === 'sources' ? sourcesData?.meta : batchesData?.meta;

  const batchIds = batchItems.map((item) => String(item.id));
  const sourceIds = sourceItems.map((item) => String(item.id));
  const batchSelection = useRowSelection(batchIds);
  const sourceSelection = useRowSelection(sourceIds);

  const deleteImportOneMutation = useMutation({
    mutationFn: ({ basePath, id }: { basePath: string; id: string }) =>
      adminService.deleteEducationItem(basePath, id),
    onSuccess: () => {
      toast.success('Deleted successfully');
      batchSelection.clearSelection();
      sourceSelection.clearSelection();
      qc.invalidateQueries({ queryKey: ['admin-imports'] });
      qc.invalidateQueries({ queryKey: ['admin-import-summary'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Delete failed'),
  });

  const bulkDeleteImportMutation = useMutation({
    mutationFn: ({ basePath, ids }: { basePath: string; ids: string[] }) =>
      adminService.bulkDeleteEducationItems(basePath, ids),
    onSuccess: (res) => {
      toast.success(`Deleted ${res.deletedCount} record(s)`);
      batchSelection.clearSelection();
      sourceSelection.clearSelection();
      qc.invalidateQueries({ queryKey: ['admin-imports'] });
      qc.invalidateQueries({ queryKey: ['admin-import-summary'] });
    },
    onError: (e: Error) => toast.error(e.message || 'Bulk delete failed'),
  });

  const usageSummary = (aiStatus?.usage ?? {}) as Record<string, unknown>;

  return (
    <div className="space-y-5">
      {/* Compact Header */}
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
            Official Data Imports
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Discover, extract, validate and manage educational information from trusted official sources.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => { setTab('ai-import'); setWizardStep(1); }}>
            <Sparkles className="w-4 h-4 mr-1.5" />
            Import with AI
          </Button>
          <Button variant="outline" onClick={() => setManualModalOpen(true)}>
            <Plus className="w-4 h-4 mr-1.5" />
            Manual Import
          </Button>
          <Button variant="outline" onClick={() => setSourceModalOpen(true)}>
            <Globe className="w-4 h-4 mr-1.5" />
            Manage Sources
          </Button>
        </div>
      </div>

      {/* Dynamic Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-3.5">
          <div className="text-xs text-[var(--color-text-secondary)]">Total Import Batches</div>
          <div className="text-xl font-bold text-[var(--color-text)] mt-1">
            {summary?.totalBatches ?? 0}
          </div>
        </Card>
        <Card className="p-3.5">
          <div className="text-xs text-[var(--color-text-secondary)]">Records Imported</div>
          <div className="text-xl font-bold text-emerald-700 mt-1">
            {summary?.recordsImported ?? 0}
          </div>
        </Card>
        <Card className="p-3.5">
          <div className="text-xs text-[var(--color-text-secondary)]">Pending Review</div>
          <div className="text-xl font-bold text-amber-700 mt-1">
            {summary?.pendingReview ?? 0}
          </div>
        </Card>
        <Card className="p-3.5">
          <div className="text-xs text-[var(--color-text-secondary)]">Failed Records</div>
          <div className="text-xl font-bold text-rose-700 mt-1">
            {summary?.failedRecords ?? 0}
          </div>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--color-border)] pb-2">
        {[
          { key: 'ai-import' as TabKey, label: 'AI Smart Import', icon: Sparkles },
          { key: 'batches' as TabKey, label: 'Import Batches', icon: Database },
          { key: 'review-queue' as TabKey, label: 'Review Queue', icon: CheckCircle2 },
          { key: 'sources' as TabKey, label: 'Official Data Sources', icon: Globe },
          { key: 'history' as TabKey, label: 'AI & Import History', icon: History },
        ].map((t) => {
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

      {/* TAB 1: AI Smart Import Wizard */}
      {tab === 'ai-import' && (
        <Card className="p-5 space-y-5">
          {/* Stepper Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
            <div className="flex items-center gap-2 text-xs font-medium">
              {[
                { n: 1, label: '1. Data Requirements' },
                { n: 2, label: '2. Source Method' },
                { n: 3, label: '3. Verify & Start' },
              ].map((s) => (
                <button
                  key={s.n}
                  type="button"
                  onClick={() => {
                    if (s.n === 1 || (s.n === 2 && validateStep1()) || (s.n === 3 && discoveredSources.length > 0)) {
                      setWizardStep(s.n as 1 | 2 | 3);
                    }
                  }}
                  className={`px-2.5 py-1 rounded-md ${
                    wizardStep === s.n
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="text-xs text-[var(--color-text-muted)]">
              Gemini Model: <span className="font-medium text-[var(--color-text)]">{String(aiStatus?.discoveryModel ?? 'gemini-2.5-flash')}</span>
            </div>
          </div>

          {wizardStep === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--color-text)] mb-1">
                    Import Type *
                  </label>
                  <Select
                    value={importType}
                    onChange={(e) => {
                      setImportType(e.target.value);
                      setFormErrors((p) => ({ ...p, importType: '' }));
                    }}
                  >
                    {(aiLookups?.importTypes ?? []).map((t) => (
                      <option key={t.code} value={t.code} disabled={!t.supported}>
                        {t.label} {!t.supported ? '(Unavailable)' : ''}
                      </option>
                    ))}
                  </Select>
                  {formErrors.importType && (
                    <p className="text-xs text-rose-600 mt-1">{formErrors.importType}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--color-text)] mb-1">
                    Country
                  </label>
                  <Select value={countryId} onChange={(e) => { setCountryId(e.target.value); setStateId(''); }}>
                    <option value="">All Countries / India</option>
                    {aiLookups?.countries?.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--color-text)] mb-1">
                    State / Jurisdiction
                  </label>
                  <Select value={stateId} onChange={(e) => setStateId(e.target.value)}>
                    <option value="">All India</option>
                    {filteredStates.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </Select>
                </div>

                {(importType === 'HISTORICAL_CUTOFFS' || importType === 'EXAMINATION_SCHEDULES') && (
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text)] mb-1">
                      Examination *
                    </label>
                    <Select
                      value={examinationId}
                      onChange={(e) => {
                        setExaminationId(e.target.value);
                        setFormErrors((p) => ({ ...p, examinationId: '' }));
                      }}
                    >
                      <option value="">Select Examination...</option>
                      {aiLookups?.examinations?.map((ex) => (
                        <option key={ex.id} value={ex.id}>
                          {ex.shortName ? `${ex.shortName} — ${ex.name}` : ex.name}
                        </option>
                      ))}
                    </Select>
                    {formErrors.examinationId && (
                      <p className="text-xs text-rose-600 mt-1">{formErrors.examinationId}</p>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[var(--color-text)] mb-1">
                    Academic Year / Session *
                  </label>
                  <Select
                    value={academicSessionId}
                    onChange={(e) => {
                      setAcademicSessionId(e.target.value);
                      setFormErrors((p) => ({ ...p, academicSessionId: '' }));
                    }}
                  >
                    <option value="">Select Academic Session...</option>
                    {aiLookups?.academicSessions?.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </Select>
                  {formErrors.academicSessionId && (
                    <p className="text-xs text-rose-600 mt-1">{formErrors.academicSessionId}</p>
                  )}
                </div>

                {(importType === 'HISTORICAL_CUTOFFS' || importType === 'SEAT_MATRICES') && (
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text)] mb-1">
                      Counselling Round
                    </label>
                    <Select value={counsellingRound} onChange={(e) => setCounsellingRound(e.target.value)}>
                      <option value="">All Rounds</option>
                      <option value="Round 1">Round 1</option>
                      <option value="Round 2">Round 2</option>
                      <option value="Round 3">Round 3</option>
                      <option value="Mop-up Round">Mop-up Round</option>
                      <option value="Stray Vacancy Round">Stray Vacancy Round</option>
                    </Select>
                  </div>
                )}

                <div className="md:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-medium text-[var(--color-text)] mb-1">
                    Batch Code *
                  </label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g., KCET-2026-CUTOFF-R1-1234"
                      value={batchCode}
                      onChange={(e) => {
                        setBatchCode(e.target.value);
                        setFormErrors((p) => ({ ...p, batchCode: '' }));
                      }}
                    />
                    <Button type="button" variant="outline" onClick={generateBatchCode}>
                      Generate
                    </Button>
                  </div>
                  {formErrors.batchCode && (
                    <p className="text-xs text-rose-600 mt-1">{formErrors.batchCode}</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  onClick={() => {
                    if (validateStep1()) setWizardStep(2);
                  }}
                >
                  Continue to Source Method
                </Button>
              </div>
            </div>
          )}

          {wizardStep === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  {
                    key: 'AI_DISCOVERY' as SourceMethod,
                    title: 'Auto-Discover Official Sources',
                    desc: 'Use Gemini Search Grounding to find official authority PDFs & portals.',
                    icon: Sparkles,
                  },
                  {
                    key: 'MANUAL_URL' as SourceMethod,
                    title: 'Enter Official Document URL',
                    desc: 'Provide a direct official .gov.in / .nic.in / university document URL.',
                    icon: Link2,
                  },
                  {
                    key: 'FILE_UPLOAD' as SourceMethod,
                    title: 'Upload Official Documents',
                    desc: 'Upload PDF, XLSX, CSV, PNG, or JPG files directly.',
                    icon: Upload,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = sourceMethod === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setSourceMethod(opt.key)}
                      className={`text-left p-3.5 rounded-lg border transition-colors ${
                        active
                          ? 'border-[var(--color-primary)] bg-indigo-50/50'
                          : 'border-[var(--color-border)] hover:bg-[var(--color-surface-secondary)]/50'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-medium text-sm text-[var(--color-text)]">
                        <Icon className="w-4 h-4 text-[var(--color-primary)]" />
                        {opt.title}
                      </div>
                      <p className="text-xs text-[var(--color-text-secondary)] mt-1">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>

              {sourceMethod === 'AI_DISCOVERY' && (
                <div className="flex items-center justify-between p-4 rounded-lg bg-[var(--color-surface-secondary)]/50">
                  <div className="text-sm text-[var(--color-text-secondary)]">
                    Gemini will search trusted official authorities for{' '}
                    <strong>{selectedExam?.shortName ?? selectedExam?.name ?? importType}</strong>{' '}
                    ({selectedSession?.name ?? 'selected session'}).
                  </div>
                  <Button
                    disabled={discoverMutation.isPending}
                    onClick={() => discoverMutation.mutate()}
                  >
                    <Sparkles className="w-4 h-4 mr-1.5" />
                    {discoverMutation.isPending ? 'Discovering...' : 'Discover Official Sources'}
                  </Button>
                </div>
              )}

              {sourceMethod === 'MANUAL_URL' && (
                <div className="flex gap-2">
                  <Input
                    placeholder="https://cetonline.karnataka.gov.in/kea/..."
                    value={manualUrlInput}
                    onChange={(e) => setManualUrlInput(e.target.value)}
                  />
                  <Button
                    disabled={!manualUrlInput.trim() || validateUrlMutation.isPending}
                    onClick={() => validateUrlMutation.mutate()}
                  >
                    {validateUrlMutation.isPending ? 'Validating...' : 'Validate & Add URL'}
                  </Button>
                </div>
              )}

              {sourceMethod === 'FILE_UPLOAD' && (
                <div className="border-2 border-dashed border-[var(--color-border)] rounded-lg p-6 text-center space-y-3">
                  <FileSpreadsheet className="w-8 h-8 mx-auto text-[var(--color-primary)]" />
                  <p className="text-sm font-medium text-[var(--color-text)]">
                    Upload PDF, XLSX, CSV, PNG, or JPG official documents
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    CSV and XLSX files are parsed deterministically; PDFs and images use Gemini multimodal extraction.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.xlsx,.csv,.png,.jpg,.jpeg"
                      disabled={uploadingFiles}
                      onChange={(e) => handleFileUpload(e.target.files)}
                      className="text-sm"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const templates: Record<string, string> = {
                          HISTORICAL_CUTOFFS:
                            'institutionName,programmeName,examinationCode,quotaCode,categoryCode,academicYear,roundName,openingRank,closingRank,sourceUrl\n"Sample Medical College","MBBS","NEET_UG","AIQ","GEN",2026,"Round 1",120,450,"https://mcc.nic.in"',
                          SEAT_MATRICES:
                            'institutionName,programmeName,quotaCode,categoryCode,academicYear,totalSeats,availableSeats\n"Sample Institute","BE / B.Tech","AI","GEN",2026,120,120',
                          EXAMINATION_SCHEDULES:
                            'examinationCode,academicYear,eventName,eventDate,officialUrl\n"NEET_UG",2026,"Application Start","2026-02-01","https://exams.nta.ac.in"',
                        };
                        const csv = templates[importType] ?? templates.HISTORICAL_CUTOFFS;
                        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `${importType.toLowerCase()}-template.csv`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                        toast.success(`Downloaded ${importType} CSV template`);
                      }}
                    >
                      <Download className="w-3.5 h-3.5 mr-1.5" />
                      Download Sample CSV
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex justify-between pt-2">
                <Button variant="outline" onClick={() => setWizardStep(1)}>
                  Back
                </Button>
                {discoveredSources.length > 0 && (
                  <Button onClick={() => setWizardStep(3)}>
                    Review Selected Sources ({discoveredSources.length})
                  </Button>
                )}
              </div>
            </div>
          )}

          {wizardStep === 3 && (
            <div className="space-y-4">
              {discoveryMessage ? (
                <div className="p-4 rounded-lg border border-amber-200 bg-amber-50 text-amber-900 text-sm flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>{discoveryMessage}</div>
                </div>
              ) : (
                <div className="overflow-x-auto border border-[var(--color-border)] rounded-lg">
                  <table className="w-full text-sm">
                    <thead className="bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] text-left">
                      <tr>
                        <th className="px-3 py-2.5 w-10">Select</th>
                        <th className="px-3 py-2.5">Source Title</th>
                        <th className="px-3 py-2.5">Authority / Domain</th>
                        <th className="px-3 py-2.5">Type</th>
                        <th className="px-3 py-2.5">Verification</th>
                        <th className="px-3 py-2.5 text-right">Original</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border)]">
                      {discoveredSources.map((src, idx) => (
                        <tr key={`${src.title}-${idx}`}>
                          <td className="px-3 py-2.5">
                            <input
                              type="checkbox"
                              checked={src.selected}
                              onChange={(e) => {
                                const next = [...discoveredSources];
                                next[idx] = { ...src, selected: e.target.checked };
                                setDiscoveredSources(next);
                              }}
                            />
                          </td>
                          <td className="px-3 py-2.5 font-medium text-[var(--color-text)]">
                            {src.title}
                          </td>
                          <td className="px-3 py-2.5 text-xs text-[var(--color-text-secondary)]">
                            <div>{src.authorityName ?? '—'}</div>
                            <div className="text-[var(--color-text-muted)]">{src.domain ?? 'Local Upload'}</div>
                          </td>
                          <td className="px-3 py-2.5 text-xs">{src.documentType}</td>
                          <td className="px-3 py-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              src.verificationStatus === 'VERIFIED_OFFICIAL'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}>
                              {src.verificationStatus}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            {src.sourceUrl ? (
                              <a
                                href={src.sourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs text-[var(--color-primary)] hover:underline"
                              >
                                Open <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              <span className="text-xs text-[var(--color-text-muted)]">Uploaded</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex justify-between pt-2">
                <Button variant="outline" onClick={() => setWizardStep(2)}>
                  Back to Source Method
                </Button>
                <Button
                  disabled={
                    discoveredSources.filter((s) => s.selected).length === 0 ||
                    startAiImportMutation.isPending
                  }
                  onClick={() => startAiImportMutation.mutate()}
                >
                  <Sparkles className="w-4 h-4 mr-1.5" />
                  {startAiImportMutation.isPending ? 'Starting Import...' : 'Start AI Import'}
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* TAB 2 & 3: Import Batches & Review Queue */}
      {(tab === 'batches' || tab === 'review-queue') && (
        <div className="space-y-4">
          <Card className="p-3.5">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
              <div className="relative md:col-span-2">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                <Input
                  className="pl-9"
                  placeholder="Search batches by code or source..."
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
                  <option value="FAILED">FAILED</option>
                </Select>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (batchItems.length === 0) {
                    toast.info('No import batches to export.');
                    return;
                  }
                  const headers = ['batchCode', 'importType', 'status', 'currentStage', 'totalRows', 'succeededRows', 'failedRows', 'createdAt'];
                  const lines = [
                    headers.join(','),
                    ...batchItems.map((b) =>
                      [
                        `"${String(b.batchCode ?? '').replace(/"/g, '""')}"`,
                        String(b.importType ?? 'MANUAL'),
                        String(b.status ?? ''),
                        String(b.currentStage ?? ''),
                        Number(b.totalRows ?? 0),
                        Number(b.succeededRows ?? 0),
                        Number(b.failedRows ?? 0),
                        String(b.createdAt ?? ''),
                      ].join(','),
                    ),
                  ];
                  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `educareus-import-batches-${new Date().toISOString().slice(0, 10)}.csv`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                  toast.success(`Exported ${batchItems.length} import batch(es) to CSV`);
                }}
              >
                <Download className="w-3.5 h-3.5 mr-1.5" />
                Export Batches CSV
              </Button>
            </div>
          </Card>

          {batchesLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-lg bg-[var(--color-surface-secondary)] animate-pulse" />
              ))}
            </div>
          ) : batchItems.length === 0 ? (
            <Card className="p-8 text-center text-sm text-[var(--color-text-secondary)]">
              No import batches found.
            </Card>
          ) : (
            <div className="space-y-3">
              <BulkDeleteToolbar
                selectedCount={batchSelection.selectedIds.length}
                totalCount={batchIds.length}
                entityLabel="batches"
                onDeleteSelected={() =>
                  bulkDeleteImportMutation
                    .mutateAsync({
                      basePath: '/admin/imports/batches',
                      ids: batchSelection.selectedIds,
                    })
                    .then(() => {})
                }
                onDeleteAll={() =>
                  bulkDeleteImportMutation
                    .mutateAsync({
                      basePath: '/admin/imports/batches',
                      ids: batchIds,
                    })
                    .then(() => {})
                }
                onClearSelection={batchSelection.clearSelection}
                loading={bulkDeleteImportMutation.isPending}
              />
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] text-left">
                      <tr>
                        <th className="w-10 px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label="Select all batches"
                            checked={batchSelection.allSelected}
                            onChange={batchSelection.toggleAll}
                            className="h-4 w-4 rounded border-slate-300"
                          />
                        </th>
                        <th className="px-4 py-3 font-medium">Batch Code / Type</th>
                      <th className="px-4 py-3 font-medium">Stage &amp; Progress</th>
                      <th className="px-4 py-3 font-medium">Rows (Total / Failed)</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {batchItems.map((item) => {
                      const id = String(item.id);
                      const status = String(item.status ?? 'QUEUED');
                      const stage = String(item.currentStage ?? status);
                      const src = item.dataSource as { shortName?: string; name?: string } | null;
                      return (
                        <tr key={id} className="hover:bg-[var(--color-surface-secondary)]/50">
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              aria-label={`Select batch ${String(item.batchCode)}`}
                              checked={batchSelection.selectedSet.has(id)}
                              onChange={() => batchSelection.toggleOne(id)}
                              className="h-4 w-4 rounded border-slate-300"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-[var(--color-text)]">{String(item.batchCode)}</div>
                            <div className="text-xs text-[var(--color-text-muted)]">
                              {String(item.importType ?? 'MANUAL')} · {src?.shortName ?? src?.name ?? '—'}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-[var(--color-text-secondary)]">
                            <div>{stage}</div>
                            <div className="w-24 h-1.5 bg-[var(--color-surface-secondary)] rounded-full mt-1 overflow-hidden">
                              <div
                                className="h-full bg-[var(--color-primary)]"
                                style={{ width: `${Number(item.progressPercent ?? 0)}%` }}
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                            {String(item.totalRows ?? 0)} / {String(item.failedRows ?? 0)}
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
                            <Link href={`/admin/imports/${id}`}>
                              <Button size="sm" variant="outline">
                                Review Batch
                              </Button>
                            </Link>
                            <RowDeleteButton
                              itemName={String(item.batchCode)}
                              loading={deleteImportOneMutation.isPending}
                              onConfirm={() =>
                                deleteImportOneMutation
                                  .mutateAsync({
                                    basePath: '/admin/imports/batches',
                                    id,
                                  })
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
        </div>
      )}

      {/* TAB 4: Official Data Sources */}
      {tab === 'sources' && (
        <div className="space-y-4">
          {sourcesLoading ? (
            <div className="h-32 rounded-lg bg-[var(--color-surface-secondary)] animate-pulse" />
          ) : (
            <div className="space-y-3">
              <BulkDeleteToolbar
                selectedCount={sourceSelection.selectedIds.length}
                totalCount={sourceIds.length}
                entityLabel="sources"
                onDeleteSelected={() =>
                  bulkDeleteImportMutation
                    .mutateAsync({
                      basePath: '/admin/imports/sources',
                      ids: sourceSelection.selectedIds,
                    })
                    .then(() => {})
                }
                onDeleteAll={() =>
                  bulkDeleteImportMutation
                    .mutateAsync({
                      basePath: '/admin/imports/sources',
                      ids: sourceIds,
                    })
                    .then(() => {})
                }
                onClearSelection={sourceSelection.clearSelection}
                loading={bulkDeleteImportMutation.isPending}
              />
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] text-left">
                      <tr>
                        <th className="w-10 px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label="Select all sources"
                            checked={sourceSelection.allSelected}
                            onChange={sourceSelection.toggleAll}
                            className="h-4 w-4 rounded border-slate-300"
                          />
                        </th>
                        <th className="px-4 py-3 font-medium">Source / Code</th>
                      <th className="px-4 py-3 font-medium">Domain &amp; Scope</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {sourceItems.map((item) => {
                      const id = String(item.id);
                      const isActive = Boolean(item.isActive ?? true);
                      return (
                        <tr key={id}>
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              aria-label={`Select ${String(item.name)}`}
                              checked={sourceSelection.selectedSet.has(id)}
                              onChange={() => sourceSelection.toggleOne(id)}
                              className="h-4 w-4 rounded border-slate-300"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-[var(--color-text)]">{String(item.name)}</div>
                            <div className="text-xs text-[var(--color-text-muted)]">{String(item.code)}</div>
                          </td>
                          <td className="px-4 py-3 text-xs text-[var(--color-text-secondary)]">
                            <div>{String(item.officialDomain ?? item.officialUrl ?? '—')}</div>
                            <div className="text-[var(--color-text-muted)]">{String(item.jurisdictionScope)}</div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                            }`}>
                              {isActive ? 'ACTIVE' : 'DISABLED'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => toggleSourceMutation.mutate({ id, isActive: !isActive })}
                            >
                              {isActive ? 'Disable' : 'Enable'}
                            </Button>
                            <RowDeleteButton
                              itemName={String(item.name)}
                              loading={deleteImportOneMutation.isPending}
                              onConfirm={() =>
                                deleteImportOneMutation
                                  .mutateAsync({
                                    basePath: '/admin/imports/sources',
                                    id,
                                  })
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
        </div>
      )}

      {/* TAB 5: AI Configuration & Usage History */}
      {tab === 'history' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">Gemini AI Engine</span>
                <Activity className="w-4 h-4 text-[var(--color-primary)]" />
              </div>
              <div className="text-sm font-semibold text-[var(--color-text)]">
                {aiStatus?.geminiEnabled ? 'Enabled' : 'Disabled'} ·{' '}
                {aiStatus?.apiKeyConfigured ? 'API Key Configured' : 'API Key Missing'}
              </div>
              <div className="text-xs text-[var(--color-text-muted)]">
                Discovery: {String(aiStatus?.discoveryModel ?? '—')} | Extraction: {String(aiStatus?.extractionModel ?? '—')}
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={testConnMutation.isPending}
                onClick={() => testConnMutation.mutate()}
              >
                {testConnMutation.isPending ? 'Testing...' : 'Test Connection'}
              </Button>
            </Card>

            <Card className="p-4 space-y-1">
              <div className="text-xs font-medium text-[var(--color-text-secondary)]">API Requests &amp; Failures</div>
              <div className="text-xl font-bold text-[var(--color-text)]">
                {String(usageSummary.totalRequests ?? 0)}
              </div>
              <div className="text-xs text-[var(--color-text-muted)]">
                Success: {String(usageSummary.successfulRequests ?? 0)} · Failed: {String(usageSummary.failedRequests ?? 0)}
              </div>
            </Card>

            <Card className="p-4 space-y-1">
              <div className="text-xs font-medium text-[var(--color-text-secondary)]">Token Usage</div>
              <div className="text-xl font-bold text-[var(--color-text)]">
                {Number(usageSummary.totalTokens ?? 0).toLocaleString()}
              </div>
              <div className="text-xs text-[var(--color-text-muted)]">
                In: {Number(usageSummary.inputTokens ?? 0).toLocaleString()} · Out: {Number(usageSummary.outputTokens ?? 0).toLocaleString()}
              </div>
            </Card>
          </div>
        </div>
      )}

      {activeMeta && activeMeta.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-[var(--color-text-secondary)]">
            Page {activeMeta.page} of {activeMeta.totalPages} ({activeMeta.total} total)
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button size="sm" variant="outline" disabled={page >= activeMeta.totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Manual Import Batch Modal */}
      <Modal open={manualModalOpen} onClose={() => setManualModalOpen(false)} title="Create Manual Import Batch">
        <div className="space-y-3">
          <Select value={batchForm.dataSourceId} onChange={(e) => setBatchForm({ ...batchForm, dataSourceId: e.target.value })}>
            <option value="">Select Official Data Source *</option>
            {aiLookups?.dataSources?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <Select value={batchForm.academicSessionId} onChange={(e) => setBatchForm({ ...batchForm, academicSessionId: e.target.value })}>
            <option value="">Select Academic Session (optional)</option>
            {aiLookups?.academicSessions?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <Input placeholder="Batch Code (auto-generated if blank)" value={batchForm.batchCode} onChange={(e) => setBatchForm({ ...batchForm, batchCode: e.target.value })} />
          <Input type="number" placeholder="Expected Total Rows" value={batchForm.totalRows} onChange={(e) => setBatchForm({ ...batchForm, totalRows: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setManualModalOpen(false)}>Cancel</Button>
            <Button disabled={!batchForm.dataSourceId || createManualBatchMutation.isPending} onClick={() => createManualBatchMutation.mutate()}>
              Create Batch
            </Button>
          </div>
        </div>
      </Modal>

      {/* Register Data Source Modal */}
      <Modal open={sourceModalOpen} onClose={() => setSourceModalOpen(false)} title="Register Official Data Source">
        <div className="space-y-3">
          <Input placeholder="Code * (e.g., KEA_KCET)" value={sourceForm.code} onChange={(e) => setSourceForm({ ...sourceForm, code: e.target.value })} />
          <Input placeholder="Source Name *" value={sourceForm.name} onChange={(e) => setSourceForm({ ...sourceForm, name: e.target.value })} />
          <Input placeholder="Organisation Name *" value={sourceForm.organisationName} onChange={(e) => setSourceForm({ ...sourceForm, organisationName: e.target.value })} />
          <Input placeholder="Official Domain (e.g., cetonline.karnataka.gov.in)" value={sourceForm.officialDomain} onChange={(e) => setSourceForm({ ...sourceForm, officialDomain: e.target.value })} />
          <Input placeholder="Official URL (e.g., https://cetonline.karnataka.gov.in/kea/)" value={sourceForm.officialUrl} onChange={(e) => setSourceForm({ ...sourceForm, officialUrl: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setSourceModalOpen(false)}>Cancel</Button>
            <Button disabled={!sourceForm.code || !sourceForm.name || !sourceForm.organisationName || createSourceMutation.isPending} onClick={() => createSourceMutation.mutate()}>
              Register Source
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
