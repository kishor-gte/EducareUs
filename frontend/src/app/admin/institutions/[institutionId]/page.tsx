'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  ExternalLink,
  Globe2,
  GraduationCap,
  History,
  IndianRupee,
  Pencil,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { adminService } from '@/services/admin.service';

type DetailTab =
  | 'overview'
  | 'programmes'
  | 'affiliation'
  | 'accreditation'
  | 'admissions'
  | 'fees'
  | 'sources'
  | 'history';

export default function AdminInstitutionDetailPage() {
  const params = useParams<{ institutionId: string }>();
  const institutionId = params?.institutionId ?? '';
  const qc = useQueryClient();
  const [tab, setTab] = useState<DetailTab>('overview');
  const [discoveredProgrammes, setDiscoveredProgrammes] = useState<Array<Record<string, unknown>>>([]);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    canonicalName: '',
    shortName: '',
    establishedYear: '',
  });

  const { data: detail, isLoading } = useQuery({
    queryKey: ['admin-institution-detail', institutionId],
    queryFn: () => adminService.getInstitutionDetail(institutionId),
    enabled: Boolean(institutionId),
  });

  const enrichMutation = useMutation({
    mutationFn: () => adminService.enrichInstitution(institutionId),
    onSuccess: (res) => {
      toast.success(`Generated ${res.proposalsCreated} AI enrichment proposal(s)`);
      qc.invalidateQueries({ queryKey: ['admin-institution-detail', institutionId] });
    },
    onError: (e: Error) => toast.error(e.message || 'AI enrichment failed'),
  });

  const verifyMutation = useMutation({
    mutationFn: () => adminService.verifyInstitutionOfficialInfo(institutionId),
    onSuccess: (res) => {
      toast.success(`Verified against ${res.groundingSources?.length ?? 0} official source(s)`);
      qc.invalidateQueries({ queryKey: ['admin-institution-detail', institutionId] });
    },
    onError: (e: Error) => toast.error(e.message || 'Official verification failed'),
  });

  const publishMutation = useMutation({
    mutationFn: (nextStatus: 'PUBLISHED' | 'DRAFT') =>
      adminService.updateInstitution(institutionId, { publicationStatus: nextStatus }),
    onSuccess: () => {
      toast.success('Publication status updated');
      qc.invalidateQueries({ queryKey: ['admin-institution-detail', institutionId] });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to update status'),
  });

  const discoverProgrammesMutation = useMutation({
    mutationFn: () => adminService.discoverInstitutionProgrammes(institutionId),
    onSuccess: (res) => {
      setDiscoveredProgrammes(res.programmes ?? []);
      setTab('programmes');
      toast.success(`Discovered ${res.programmes?.length ?? 0} programme(s)`);
    },
    onError: (e: Error) => toast.error(e.message || 'Programme discovery failed'),
  });

  const saveProgrammesMutation = useMutation({
    mutationFn: () =>
      adminService.saveInstitutionProgrammesAi(institutionId, {
        programmes: discoveredProgrammes.map((p) => ({
          programmeName: p.programmeName,
          programmeCode: p.programmeCode || null,
          sanctionedIntake: p.sanctionedIntake ? Number(p.sanctionedIntake) : null,
        })),
      }),
    onSuccess: (res) => {
      toast.success(
        `Mapped ${res.mappedCount} programme(s)${res.unmapped.length ? ` (${res.unmapped.length} not in Academic Taxonomy)` : ''}`,
      );
      setDiscoveredProgrammes([]);
      qc.invalidateQueries({ queryKey: ['admin-institution-detail', institutionId] });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to map programmes'),
  });

  const editMutation = useMutation({
    mutationFn: () =>
      adminService.updateInstitution(institutionId, {
        canonicalName: editForm.canonicalName,
        shortName: editForm.shortName || undefined,
        establishedYear: editForm.establishedYear ? Number(editForm.establishedYear) : undefined,
      }),
    onSuccess: () => {
      toast.success('Institution updated');
      setEditOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-institution-detail', institutionId] });
    },
    onError: (e: Error) => toast.error(e.message || 'Failed to update institution'),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 rounded-lg bg-[var(--color-surface-secondary)] animate-pulse" />
        <div className="h-48 w-full rounded-xl bg-[var(--color-surface-secondary)] animate-pulse" />
      </div>
    );
  }

  if (!detail) {
    return (
      <Card className="p-8 text-center space-y-3">
        <p className="font-medium text-[var(--color-text)]">Institution not found</p>
        <Link href="/admin/institutions">
          <Button variant="outline">Back to Institutions</Button>
        </Link>
      </Card>
    );
  }

  const inst = detail as Record<string, unknown>;
  const completeness = (inst.completenessReport as { score?: number; missingFields?: string[] } | undefined) ?? {
    score: 0,
    missingFields: [],
  };
  const websites = Array.isArray(inst.websites) ? (inst.websites as Array<Record<string, unknown>>) : [];
  const addresses = Array.isArray(inst.addresses) ? (inst.addresses as Array<Record<string, unknown>>) : [];
  const contacts = Array.isArray(inst.contacts) ? (inst.contacts as Array<Record<string, unknown>>) : [];
  const identifiers = Array.isArray(inst.identifiers) ? (inst.identifiers as Array<Record<string, unknown>>) : [];
  const affiliations = Array.isArray(inst.affiliations) ? (inst.affiliations as Array<Record<string, unknown>>) : [];
  const accreditations = Array.isArray(inst.accreditations) ? (inst.accreditations as Array<Record<string, unknown>>) : [];
  const recognitions = Array.isArray(inst.recognitions) ? (inst.recognitions as Array<Record<string, unknown>>) : [];
  const programmes = Array.isArray(inst.programmeOfferings) ? (inst.programmeOfferings as Array<Record<string, unknown>>) : [];
  const fees = programmes.flatMap((p) => (Array.isArray(p.feeStructures) ? p.feeStructures : []));
  const hostelFees = Array.isArray(inst.hostelFees) ? (inst.hostelFees as Array<Record<string, unknown>>) : [];
  const schemes = Array.isArray(inst.assistanceSchemes) ? (inst.assistanceSchemes as Array<Record<string, unknown>>) : [];
  const history = Array.isArray(inst.verificationHistory) ? (inst.verificationHistory as Array<Record<string, unknown>>) : [];
  const proposals = Array.isArray(inst.changeProposals) ? (inst.changeProposals as Array<Record<string, unknown>>) : [];
  const pubStatus = String(inst.publicationStatus ?? 'DRAFT');
  const verStatus = String(inst.verificationStatus ?? 'UNVERIFIED');

  const detailTabs: Array<{ id: DetailTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview', icon: Building2 },
    { id: 'programmes', label: `Programmes (${programmes.length})`, icon: BookOpen },
    { id: 'affiliation', label: 'Affiliation', icon: GraduationCap },
    { id: 'accreditation', label: 'Recognition & Accreditation', icon: Award },
    { id: 'admissions', label: 'Admissions', icon: CheckCircle2 },
    { id: 'fees', label: 'Fees & Scholarships', icon: IndianRupee },
    { id: 'sources', label: 'Official Sources', icon: Globe2 },
    { id: 'history', label: `Verification History (${history.length})`, icon: History },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/admin/institutions"
            className="inline-flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Institutions &amp; Boards
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-[var(--color-text)]">
              {String(inst.canonicalName ?? '')}
            </h1>
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
              {verStatus}
            </span>
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
              {pubStatus}
            </span>
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
              Completeness: {completeness.score ?? 0}%
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={enrichMutation.isPending}
            onClick={() => enrichMutation.mutate()}
          >
            <Sparkles className="w-4 h-4 mr-1.5" />
            {enrichMutation.isPending ? 'Enriching...' : 'Complete with AI'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={verifyMutation.isPending}
            onClick={() => verifyMutation.mutate()}
          >
            <ShieldCheck className="w-4 h-4 mr-1.5" />
            {verifyMutation.isPending ? 'Verifying...' : 'Verify Official Info'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={discoverProgrammesMutation.isPending}
            onClick={() => discoverProgrammesMutation.mutate()}
          >
            <BookOpen className="w-4 h-4 mr-1.5" />
            Discover Programmes
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setEditForm({
                canonicalName: String(inst.canonicalName ?? ''),
                shortName: String(inst.shortName ?? ''),
                establishedYear: inst.establishedYear ? String(inst.establishedYear) : '',
              });
              setEditOpen(true);
            }}
          >
            <Pencil className="w-4 h-4 mr-1.5" />
            Edit
          </Button>
          <Button
            size="sm"
            disabled={publishMutation.isPending}
            onClick={() => publishMutation.mutate(pubStatus === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED')}
          >
            {pubStatus === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-[var(--color-border)] pb-2">
        {detailTabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                tab === t.id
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

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="p-4 lg:col-span-2 space-y-3">
            <h2 className="text-base font-semibold text-[var(--color-text)]">Institution Profile</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div><span className="text-[var(--color-text-muted)]">Short Name:</span> {String(inst.shortName ?? '—')}</div>
              <div><span className="text-[var(--color-text-muted)]">Established:</span> {String(inst.establishedYear ?? '—')}</div>
              <div><span className="text-[var(--color-text-muted)]">Autonomy:</span> {String(inst.autonomyStatus ?? '—')}</div>
              <div><span className="text-[var(--color-text-muted)]">Type:</span> {String((inst.institutionType as { name?: string } | null)?.name ?? '—')}</div>
              <div><span className="text-[var(--color-text-muted)]">Ownership:</span> {String((inst.ownership as { name?: string } | null)?.name ?? '—')}</div>
              <div><span className="text-[var(--color-text-muted)]">State:</span> {String((inst.state as { name?: string } | null)?.name ?? '—')}</div>
            </div>
            {Boolean(inst.description) && (
              <p className="text-sm text-[var(--color-text-secondary)] pt-2 border-t border-[var(--color-border)]">
                {String(inst.description)}
              </p>
            )}
            <div className="pt-2 border-t border-[var(--color-border)]">
              <div className="text-xs font-semibold text-[var(--color-text-muted)] mb-1">Identifiers</div>
              <div className="flex flex-wrap gap-2">
                {identifiers.length === 0 ? (
                  <span className="text-xs text-[var(--color-text-secondary)]">No identifiers recorded</span>
                ) : (
                  identifiers.map((idItem) => (
                    <span key={String(idItem.id)} className="px-2 py-0.5 rounded bg-[var(--color-surface-secondary)] text-xs">
                      {String(idItem.identifierType)}: {String(idItem.identifierValue)}
                    </span>
                  ))
                )}
              </div>
            </div>
          </Card>

          <Card className="p-4 space-y-3">
            <h2 className="text-base font-semibold text-[var(--color-text)]">Contact &amp; Location</h2>
            <div className="space-y-2 text-sm">
              <div>
                <div className="text-xs text-[var(--color-text-muted)]">Primary Address</div>
                <div>{String(addresses[0]?.addressLine1 ?? '—')}</div>
              </div>
              <div>
                <div className="text-xs text-[var(--color-text-muted)]">Email / Phone</div>
                <div>{String(contacts[0]?.email ?? '—')}</div>
                <div className="text-xs text-[var(--color-text-secondary)]">{String(contacts[0]?.phone ?? '')}</div>
              </div>
              <div>
                <div className="text-xs text-[var(--color-text-muted)]">Missing Fields</div>
                <div className="text-xs text-amber-700">
                  {completeness.missingFields?.length ? completeness.missingFields.join(', ') : 'None'}
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'programmes' && (
        <div className="space-y-4">
          {discoveredProgrammes.length > 0 && (
            <Card className="p-4 space-y-2 border-indigo-200 bg-indigo-50/40">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[var(--color-text)]">AI-Discovered Programmes (Preview)</h3>
                <Button
                  size="sm"
                  disabled={saveProgrammesMutation.isPending}
                  onClick={() => saveProgrammesMutation.mutate()}
                >
                  {saveProgrammesMutation.isPending ? 'Mapping...' : 'Map to Academic Taxonomy'}
                </Button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {discoveredProgrammes.map((p, i) => (
                  <div key={i} className="p-2.5 rounded bg-white border border-[var(--color-border)] text-sm">
                    <div className="font-medium">{String(p.programmeName ?? '')}</div>
                    <div className="text-xs text-[var(--color-text-secondary)]">
                      {[p.educationLevel, p.stream, p.qualification, p.sanctionedIntake ? `Intake: ${String(p.sanctionedIntake)}` : null]
                        .filter(Boolean)
                        .join(' • ')}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
          <Card className="p-4">
            {programmes.length === 0 ? (
              <p className="text-sm text-[var(--color-text-secondary)]">No programme offerings mapped yet. Use Discover Programmes above.</p>
            ) : (
              <div className="space-y-2">
                {programmes.map((po) => {
                  const prog = po.programme as { name?: string } | null;
                  return (
                    <div key={String(po.id)} className="p-2.5 rounded border border-[var(--color-border)] flex justify-between text-sm">
                      <span className="font-medium">{prog?.name ?? 'Programme'}</span>
                      <span className="text-xs text-[var(--color-text-secondary)]">
                        Intake: {String(po.totalIntake ?? '—')}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'affiliation' && (
        <Card className="p-4 space-y-2">
          <h2 className="text-base font-semibold">University Affiliations</h2>
          {affiliations.length === 0 ? (
            <p className="text-sm text-[var(--color-text-secondary)]">No university affiliations recorded.</p>
          ) : (
            affiliations.map((a) => {
              const univ = a.university as { name?: string } | null;
              return (
                <div key={String(a.id)} className="p-2.5 rounded border border-[var(--color-border)] text-sm">
                  <div className="font-medium">{univ?.name ?? 'University'}</div>
                  <div className="text-xs text-[var(--color-text-secondary)]">{String(a.affiliationType ?? '')}</div>
                </div>
              );
            })
          )}
        </Card>
      )}

      {tab === 'accreditation' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-4 space-y-2">
            <h2 className="text-base font-semibold">Institutional Accreditations</h2>
            {accreditations.length === 0 ? (
              <p className="text-sm text-[var(--color-text-secondary)]">No accreditations recorded.</p>
            ) : (
              accreditations.map((acc) => (
                <div key={String(acc.id)} className="p-2.5 rounded border border-[var(--color-border)] text-sm">
                  <div className="font-medium">{String(acc.accreditingBody)} — {String(acc.gradeOrStatus)}</div>
                </div>
              ))
            )}
          </Card>
          <Card className="p-4 space-y-2">
            <h2 className="text-base font-semibold">Regulatory Recognitions</h2>
            {recognitions.length === 0 ? (
              <p className="text-sm text-[var(--color-text-secondary)]">No regulatory recognitions recorded.</p>
            ) : (
              recognitions.map((r) => {
                const auth = r.authority as { name?: string } | null;
                return (
                  <div key={String(r.id)} className="p-2.5 rounded border border-[var(--color-border)] text-sm">
                    <div className="font-medium">{auth?.name ?? 'Authority'}</div>
                    <div className="text-xs text-[var(--color-text-secondary)]">{String(r.recognitionType ?? '')}</div>
                  </div>
                );
              })
            )}
          </Card>
        </div>
      )}

      {tab === 'admissions' && (
        <Card className="p-4">
          <p className="text-sm text-[var(--color-text-secondary)]">
            Pending AI Enrichment Proposals: {proposals.filter((p) => p.status === 'PENDING').length}
          </p>
        </Card>
      )}

      {tab === 'fees' && (
        <Card className="p-4 space-y-2">
          <h2 className="text-base font-semibold">Fee Structures &amp; Assistance Schemes</h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Programme Fee Structures: {fees.length} • Hostel Fee Records: {hostelFees.length} • Financial Assistance Schemes: {schemes.length}
          </p>
        </Card>
      )}

      {tab === 'sources' && (
        <Card className="p-4 space-y-2">
          <h2 className="text-base font-semibold">Official Websites &amp; Sources</h2>
          {websites.length === 0 ? (
            <p className="text-sm text-[var(--color-text-secondary)]">No official websites linked yet.</p>
          ) : (
            websites.map((w) => (
              <div key={String(w.id)} className="flex items-center justify-between p-2.5 rounded border border-[var(--color-border)] text-sm">
                <a href={String(w.url)} target="_blank" rel="noreferrer" className="text-[var(--color-primary)] hover:underline inline-flex items-center gap-1">
                  {String(w.url)} <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <span className="text-xs text-[var(--color-text-secondary)]">{String(w.websiteType)}</span>
              </div>
            ))
          )}
        </Card>
      )}

      {tab === 'history' && (
        <Card className="p-4 space-y-2">
          {history.length === 0 ? (
            <p className="text-sm text-[var(--color-text-secondary)]">No verification history yet.</p>
          ) : (
            history.map((h) => (
              <div key={String(h.id)} className="p-2.5 rounded border border-[var(--color-border)] text-sm flex justify-between">
                <div>
                  <div className="font-medium">{String(h.verificationType)}</div>
                  <div className="text-xs text-[var(--color-text-secondary)]">{String(h.notes ?? h.sourceAuthority ?? '')}</div>
                </div>
                <span className="text-xs text-[var(--color-text-muted)]">
                  {new Date(String(h.createdAt)).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </Card>
      )}

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Institution">
        <div className="space-y-3">
          <Input
            placeholder="Canonical Name *"
            value={editForm.canonicalName}
            onChange={(e) => setEditForm({ ...editForm, canonicalName: e.target.value })}
          />
          <Input
            placeholder="Short Name"
            value={editForm.shortName}
            onChange={(e) => setEditForm({ ...editForm, shortName: e.target.value })}
          />
          <Input
            type="number"
            placeholder="Established Year"
            value={editForm.establishedYear}
            onChange={(e) => setEditForm({ ...editForm, establishedYear: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button
              disabled={!editForm.canonicalName || editMutation.isPending}
              onClick={() => editMutation.mutate()}
            >
              {editMutation.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
