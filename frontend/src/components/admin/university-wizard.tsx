'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  Globe2,
  Landmark,
  MapPin,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { LocationAutocomplete } from '@/components/ui/location-autocomplete';
import { ErrorState } from '@/components/ui/states';
import { adminService } from '@/services/admin.service';

const UNIVERSITY_STEPS = [
  {
    id: 1,
    key: 'basic_info',
    title: 'Basic Information',
    subtitle: 'Name, category & regulatory IDs',
    icon: Landmark,
  },
  {
    id: 2,
    key: 'location_contact',
    title: 'Location & Website',
    subtitle: 'State, district & official URL',
    icon: MapPin,
  },
  {
    id: 3,
    key: 'linked_institutions',
    title: 'Linked Institutions',
    subtitle: 'Constituent & affiliated colleges',
    icon: Building2,
  },
  {
    id: 4,
    key: 'review_publish',
    title: 'Review, Verify & Publish',
    subtitle: 'Final checks & student visibility',
    icon: FileCheck2,
  },
] as const;

interface UniversityWizardProps {
  universityId?: string;
  initialStep?: number;
}

export function UniversityWizard({
  universityId,
  initialStep = 1,
}: UniversityWizardProps) {
  const router = useRouter();
  const qc = useQueryClient();
  const [step, setStep] = useState(
    initialStep >= 1 && initialStep <= 4 ? initialStep : 1,
  );
  const [instSearch, setInstSearch] = useState('');
  const [constInstId, setConstInstId] = useState('');
  const [affInstId, setAffInstId] = useState('');
  const [affType, setAffType] = useState('AFFILIATED');
  const [affRef, setAffRef] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const pendingFocusRef = useRef<string | null>(null);
  const hydratedRef = useRef(false);

  const isNew = !universityId;

  const { data: lookups } = useQuery({
    queryKey: ['admin-institution-lookups'],
    queryFn: () => adminService.getInstitutionLookups(),
  });

  const {
    data: detail,
    isLoading: detailLoading,
    isError: detailError,
    error: detailErrObj,
    refetch: refetchDetail,
  } = useQuery({
    queryKey: ['admin-university-detail', universityId],
    queryFn: () => adminService.getUniversityDetail(universityId!),
    enabled: Boolean(universityId),
  });

  useEffect(() => {
    hydratedRef.current = false;
  }, [universityId]);

  const [form, setForm] = useState({
    name: '',
    shortName: '',
    universityCategory: 'STATE_PUBLIC',
    establishedYear: '',
    aisheCode: '',
    ugcId: '',
    countryId: '',
    stateId: '',
    districtId: '',
    websiteUrl: '',
  });

  useEffect(() => {
    if (!lookups) return;
    queueMicrotask(() => {
      setForm((prev) => ({
        ...prev,
        countryId:
          prev.countryId ||
          lookups.countries.find((c) => c.iso2 === 'IN')?.id ||
          lookups.countries[0]?.id ||
          '',
      }));
    });
  }, [lookups]);

  useEffect(() => {
    if (!detail || hydratedRef.current) return;
    hydratedRef.current = true;
    const d = detail as Record<string, unknown>;
    setForm({
      name: String(d.name ?? ''),
      shortName: String(d.shortName ?? ''),
      universityCategory: String(d.universityCategory ?? 'STATE_PUBLIC'),
      establishedYear: d.establishedYear ? String(d.establishedYear) : '',
      aisheCode: String(d.aisheCode ?? ''),
      ugcId: String(d.ugcId ?? ''),
      countryId: String(d.countryId ?? ''),
      stateId: String(d.stateId ?? ''),
      districtId: String(d.districtId ?? ''),
      websiteUrl: String(d.websiteUrl ?? ''),
    });
  }, [detail]);

  useEffect(() => {
    const fieldKey = pendingFocusRef.current;
    if (!fieldKey) return;
    pendingFocusRef.current = null;
    const timer = window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(
        `[data-field="${fieldKey}"], #${CSS.escape(fieldKey)}`,
      );
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const focusable = el.matches('input, select')
          ? el
          : el.querySelector<HTMLElement>('input, select');
        focusable?.focus({ preventScroll: true });
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [step]);

  const districts = lookups?.districts;
  const filteredDistricts = useMemo(() => {
    if (!districts || !form.stateId) return [];
    return districts.filter((dist) => dist.stateId === form.stateId);
  }, [districts, form.stateId]);

  const validateStep = (targetStep: number): Record<string, string> => {
    const next: Record<string, string> = {};
    if (targetStep === 1) {
      if (!form.name.trim()) next.name = 'University name is required.';
      if (!form.universityCategory)
        next.universityCategory = 'University category is required.';
      if (form.establishedYear.trim()) {
        const yr = Number(form.establishedYear);
        if (Number.isNaN(yr) || yr < 1700 || yr > 2100) {
          next.establishedYear = 'Enter a valid year between 1700 and 2100.';
        }
      }
    } else if (targetStep === 2) {
      if (!form.countryId) next.countryId = 'Country is required.';
      if (!form.stateId) next.stateId = 'State / Union Territory is required.';
      if (!form.websiteUrl.trim()) {
        next.websiteUrl = 'Official website URL is required.';
      } else if (!/^https?:\/\//i.test(form.websiteUrl.trim())) {
        next.websiteUrl = 'Website URL must start with http:// or https://';
      }
    }
    return next;
  };

  const validateAll = () => {
    const incomplete: Array<{
      stepId: number;
      stepTitle: string;
      errors: Record<string, string>;
      firstFieldKey: string;
      firstMessage: string;
    }> = [];
    for (const s of [1, 2]) {
      const errs = validateStep(s);
      const keys = Object.keys(errs);
      if (keys.length > 0) {
        const meta = UNIVERSITY_STEPS.find((item) => item.id === s);
        incomplete.push({
          stepId: s,
          stepTitle: meta?.title ?? `Step ${s}`,
          errors: errs,
          firstFieldKey: keys[0],
          firstMessage: errs[keys[0]],
        });
      }
    }
    return incomplete;
  };

  const invalidateAll = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['admin-universities'] }),
      qc.invalidateQueries({ queryKey: ['admin-institution-lookups'] }),
      qc.invalidateQueries({ queryKey: ['public-universities'] }),
      qc.invalidateQueries({ queryKey: ['public-university-detail'] }),
      ...(universityId
        ? [
            qc.invalidateQueries({
              queryKey: ['admin-university-detail', universityId],
            }),
          ]
        : []),
    ]);
  };

  const linkConstituentMutation = useMutation({
    mutationFn: () =>
      adminService.linkUniversityConstituent(universityId!, constInstId),
    onSuccess: async () => {
      toast.success('Constituent institution linked');
      setConstInstId('');
      await invalidateAll();
    },
    onError: (e: Error) =>
      toast.error(e.message || 'Failed to link constituent institution'),
  });

  const unlinkConstituentMutation = useMutation({
    mutationFn: (instId: string) =>
      adminService.unlinkUniversityConstituent(universityId!, instId),
    onSuccess: async () => {
      toast.success('Constituent institution unlinked');
      await invalidateAll();
    },
    onError: (e: Error) =>
      toast.error(e.message || 'Failed to unlink constituent institution'),
  });

  const linkAffiliationMutation = useMutation({
    mutationFn: () =>
      adminService.linkUniversityAffiliation(universityId!, {
        institutionId: affInstId,
        affiliationType: affType,
        referenceNumber: affRef.trim() || undefined,
      }),
    onSuccess: async () => {
      toast.success('Affiliated institution linked');
      setAffInstId('');
      setAffRef('');
      await invalidateAll();
    },
    onError: (e: Error) =>
      toast.error(e.message || 'Failed to link affiliated institution'),
  });

  const unlinkAffiliationMutation = useMutation({
    mutationFn: (affiliationId: string) =>
      adminService.unlinkUniversityAffiliation(universityId!, affiliationId),
    onSuccess: async () => {
      toast.success('Affiliation removed');
      await invalidateAll();
    },
    onError: (e: Error) =>
      toast.error(e.message || 'Failed to remove affiliation'),
  });

  const persistUniversity = async (nextStep?: number) => {
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        shortName: form.shortName.trim() || undefined,
        universityCategory: form.universityCategory,
        establishedYear: form.establishedYear
          ? Number(form.establishedYear)
          : undefined,
        aisheCode: form.aisheCode.trim() || undefined,
        ugcId: form.ugcId.trim() || undefined,
        countryId: form.countryId || undefined,
        stateId: form.stateId || undefined,
        districtId: form.districtId || undefined,
        websiteUrl: form.websiteUrl.trim() || undefined,
      };
      if (isNew) {
        const created = await adminService.createUniversity(payload);
        await invalidateAll();
        toast.success('University draft created');
        router.replace(
          `/admin/institutions/universities/${String(created.id)}?step=${nextStep ?? step}`,
        );
        return;
      }
      await adminService.updateUniversity(universityId!, payload);
      await invalidateAll();
      if (nextStep) {
        setStep(nextStep);
        toast.success('Section saved');
      } else {
        toast.success('Draft saved');
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save university',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndContinue = async () => {
    const errs = validateStep(step);
    const keys = Object.keys(errs);
    if (keys.length > 0) {
      setErrors(errs);
      pendingFocusRef.current = keys[0];
      toast.error(errs[keys[0]]);
      return;
    }
    setErrors({});
    if (step === 1 || step === 2) {
      await persistUniversity(step + 1);
      return;
    }
    if (step < 4) {
      setStep(step + 1);
    }
  };

  const handleSaveDraft = async () => {
    if (isNew && !form.name.trim()) {
      setErrors({ name: 'Enter a university name to save a draft.' });
      pendingFocusRef.current = 'name';
      setStep(1);
      return;
    }
    await persistUniversity();
  };

  const handleVerifyAndPublish = async () => {
    const incomplete = validateAll();
    if (incomplete.length > 0) {
      const first = incomplete[0];
      setErrors(first.errors);
      pendingFocusRef.current = first.firstFieldKey;
      setStep(first.stepId);
      toast.error(`Please complete ${first.stepTitle} — ${first.firstMessage}`);
      return;
    }
    if (!universityId) return;

    setSaving(true);
    try {
      await adminService.updateUniversity(universityId, {
        verificationStatus: 'VERIFIED',
        publicationStatus: 'PUBLISHED',
      });
      await invalidateAll();
      toast.success('University verified and published to student directory!');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to publish university',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleUnpublish = async () => {
    if (!universityId) return;
    setSaving(true);
    try {
      await adminService.updateUniversity(universityId, {
        publicationStatus: 'DRAFT',
      });
      await invalidateAll();
      toast.success('University unpublished (moved to Draft)');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to unpublish university',
      );
    } finally {
      setSaving(false);
    }
  };

  if (universityId && detailLoading) {
    return (
      <div className="space-y-4 p-6">
        <div className="h-20 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (universityId && (detailError || !detail)) {
    return (
      <div className="p-6">
        <ErrorState
          title="Unable to load university"
          message={
            detailErrObj instanceof Error
              ? detailErrObj.message
              : 'Failed to retrieve university details.'
          }
          onRetry={() => void refetchDetail()}
        />
      </div>
    );
  }

  const d = (detail ?? {}) as Record<string, unknown>;
  const isVerified = d.verificationStatus === 'VERIFIED';
  const isPublished = d.publicationStatus === 'PUBLISHED';
  const affiliations = (d.affiliations as Array<Record<string, unknown>>) ?? [];
  const ownedInstitutions =
    (d.ownedInstitutions as Array<Record<string, unknown>>) ?? [];

  const completedCount = UNIVERSITY_STEPS.filter((s) => {
    if (s.id === 1) return Object.keys(validateStep(1)).length === 0;
    if (s.id === 2) return Object.keys(validateStep(2)).length === 0;
    if (s.id === 3) return affiliations.length + ownedInstitutions.length > 0;
    return isVerified && isPublished;
  }).length;
  const pct = Math.round((completedCount / UNIVERSITY_STEPS.length) * 100);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/admin/institutions">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {universityId
                  ? String(d.name ?? form.name)
                  : form.name.trim() || 'New University Setup'}
              </h1>
              <p className="text-xs text-slate-500">
                {completedCount} of {UNIVERSITY_STEPS.length} sections ready
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {universityId && (
              <>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                    isVerified
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {String(d.verificationStatus ?? 'UNVERIFIED')}
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    isPublished
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {String(d.publicationStatus ?? 'DRAFT')}
                </span>
              </>
            )}
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {pct}% Complete
            </span>
          </div>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-3 space-y-1">
          {UNIVERSITY_STEPS.map((s) => {
            const Icon = s.icon;
            const active = step === s.id;
            const isDone =
              (s.id === 1 && Object.keys(validateStep(1)).length === 0) ||
              (s.id === 2 && Object.keys(validateStep(2)).length === 0) ||
              (s.id === 3 &&
                affiliations.length + ownedInstitutions.length > 0) ||
              (s.id === 4 && isVerified && isPublished);
            return (
              <button
                key={s.id}
                type="button"
                disabled={isNew && s.id > 2}
                onClick={() => setStep(s.id)}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer disabled:opacity-50 ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold truncate">
                      {s.id}. {s.title}
                    </span>
                    <span
                      className={`block text-[10px] truncate ${
                        active ? 'text-indigo-100' : 'text-slate-400'
                      }`}
                    >
                      {s.subtitle}
                    </span>
                  </span>
                </span>
                {isDone && (
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-white' : 'text-emerald-600'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </aside>

        <div className="lg:col-span-9 space-y-4">
          <Card className="p-5 space-y-4">
            {step === 1 && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-slate-900">
                  1. Basic University Information
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2" data-field="name">
                    <Input
                      id="name"
                      label="Official University Name *"
                      placeholder="e.g. Visvesvaraya Technological University"
                      value={form.name}
                      error={errors.name}
                      onChange={(e) => {
                        setForm((f) => ({ ...f, name: e.target.value }));
                        if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                      }}
                    />
                  </div>
                  <Input
                    label="Short Name / Abbreviation"
                    placeholder="e.g. VTU"
                    value={form.shortName}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, shortName: e.target.value }))
                    }
                  />
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      University Category *
                    </label>
                    <select
                      value={form.universityCategory}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          universityCategory: e.target.value,
                        }))
                      }
                      className="w-full h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
                    >
                      <option value="STATE_PUBLIC">State Public University</option>
                      <option value="CENTRAL_UNIVERSITY">Central University</option>
                      <option value="STATE_UNIVERSITY">State University</option>
                      <option value="DEEMED_UNIVERSITY">Deemed University</option>
                      <option value="PRIVATE_UNIVERSITY">Private University</option>
                      <option value="INSTITUTE_OF_NATIONAL_IMPORTANCE">
                        Institute of National Importance
                      </option>
                    </select>
                  </div>
                  <div data-field="establishedYear">
                    <Input
                      id="establishedYear"
                      label="Established Year"
                      type="number"
                      placeholder="e.g. 1998"
                      value={form.establishedYear}
                      error={errors.establishedYear}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          establishedYear: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <Input
                    label="AISHE Code (Optional)"
                    placeholder="e.g. U-0249"
                    value={form.aisheCode}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, aisheCode: e.target.value }))
                    }
                  />
                  <Input
                    label="UGC ID (Optional)"
                    value={form.ugcId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, ugcId: e.target.value }))
                    }
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-slate-900">
                  2. Location &amp; Official Website
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div data-field="stateId">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      State / Union Territory *
                    </label>
                    <LocationAutocomplete
                      id="stateId"
                      level="state"
                      value={form.stateId}
                      options={lookups?.states ?? []}
                      countryCode="IN"
                      parentContext="India"
                      placeholder="Search state (e.g. Karnataka)..."
                      ariaInvalid={Boolean(errors.stateId)}
                      onChange={(nextId) => {
                        setForm((f) => ({
                          ...f,
                          stateId: nextId,
                          districtId: '',
                        }));
                        if (errors.stateId)
                          setErrors((p) => ({ ...p, stateId: '' }));
                      }}
                    />
                    {errors.stateId && (
                      <p className="mt-1 text-xs text-rose-600">
                        {errors.stateId}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      District
                    </label>
                    <LocationAutocomplete
                      id="districtId"
                      level="district"
                      value={form.districtId}
                      displayText={form.districtId}
                      allowManualEntry
                      options={filteredDistricts}
                      disabled={!form.stateId}
                      countryCode="IN"
                      parentContext={
                        lookups?.states.find((s) => s.id === form.stateId)?.name
                      }
                      placeholder={
                        form.stateId
                          ? 'Search district...'
                          : 'Select state first'
                      }
                      onChange={(nextId) =>
                        setForm((f) => ({ ...f, districtId: nextId }))
                      }
                    />
                  </div>
                  <div className="sm:col-span-2" data-field="websiteUrl">
                    <Input
                      id="websiteUrl"
                      label="Official Website URL *"
                      placeholder="https://..."
                      value={form.websiteUrl}
                      error={errors.websiteUrl}
                      onChange={(e) => {
                        setForm((f) => ({ ...f, websiteUrl: e.target.value }));
                        if (errors.websiteUrl)
                          setErrors((p) => ({ ...p, websiteUrl: '' }));
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    3. Constituent &amp; Affiliated Institutions
                  </h2>
                  <p className="text-xs text-slate-500">
                    Link existing canonical colleges as Constituent /
                    Parent-Owned or Affiliated Institutions. Changes sync
                    bidirectionally with College Institution Management.
                  </p>
                </div>

                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    value={instSearch}
                    onChange={(e) => setInstSearch(e.target.value)}
                    placeholder="Filter canonical institutions by name or state..."
                    className="w-full h-8 rounded-lg border border-slate-200 pl-8 pr-3 text-xs"
                  />
                </div>

                {/* Constituent / Parent-Owned Institutions */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Constituent &amp; Parent-Owned Institutions (
                    {ownedInstitutions.length})
                  </h3>
                  <div className="grid sm:grid-cols-4 gap-2 items-end">
                    <div className="sm:col-span-3">
                      <select
                        value={constInstId}
                        onChange={(e) => setConstInstId(e.target.value)}
                        className="w-full h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
                      >
                        <option value="">
                          Select institution to link as Constituent...
                        </option>
                        {(lookups?.institutions ?? [])
                          .filter((inst) => {
                            const q = instSearch.trim().toLowerCase();
                            if (!q) return true;
                            return (
                              inst.canonicalName.toLowerCase().includes(q) ||
                              (inst.state?.name ?? '')
                                .toLowerCase()
                                .includes(q)
                            );
                          })
                          .map((inst) => (
                            <option key={inst.id} value={inst.id}>
                              {inst.canonicalName} (
                              {inst.state?.name ?? 'India'} ·{' '}
                              {inst.publicationStatus})
                            </option>
                          ))}
                      </select>
                    </div>
                    <Button
                      size="sm"
                      disabled={
                        linkConstituentMutation.isPending || !constInstId
                      }
                      onClick={() => linkConstituentMutation.mutate()}
                    >
                      <Plus className="mr-1 h-3.5 w-3.5" /> Link Constituent
                    </Button>
                  </div>
                  {ownedInstitutions.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No constituent/parent-owned institutions linked yet.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {ownedInstitutions.map((inst) => (
                        <div
                          key={String(inst.id)}
                          className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                        >
                          <Link
                            href={`/admin/institutions/${String(inst.id)}`}
                            className="font-medium text-indigo-700 hover:underline"
                          >
                            {String(inst.canonicalName)}
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              unlinkConstituentMutation.mutate(String(inst.id))
                            }
                            className="text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Unlink
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Affiliated Institutions */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Affiliated Institutions ({affiliations.length})
                  </h3>
                  <div className="grid sm:grid-cols-4 gap-2 items-end">
                    <div className="sm:col-span-2">
                      <select
                        value={affInstId}
                        onChange={(e) => setAffInstId(e.target.value)}
                        className="w-full h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
                      >
                        <option value="">
                          Select institution to affiliate...
                        </option>
                        {(lookups?.institutions ?? [])
                          .filter((inst) => {
                            const q = instSearch.trim().toLowerCase();
                            if (!q) return true;
                            return (
                              inst.canonicalName.toLowerCase().includes(q) ||
                              (inst.state?.name ?? '')
                                .toLowerCase()
                                .includes(q)
                            );
                          })
                          .map((inst) => (
                            <option key={inst.id} value={inst.id}>
                              {inst.canonicalName} (
                              {inst.state?.name ?? 'India'} ·{' '}
                              {inst.publicationStatus})
                            </option>
                          ))}
                      </select>
                    </div>
                    <select
                      value={affType}
                      onChange={(e) => setAffType(e.target.value)}
                      className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
                    >
                      <option value="AFFILIATED">Affiliated</option>
                      <option value="AUTONOMOUS_AFFILIATED">
                        Autonomous (Affiliated)
                      </option>
                      <option value="RECOGNISED_CENTRE">
                        Recognised Centre
                      </option>
                    </select>
                    <Button
                      size="sm"
                      disabled={linkAffiliationMutation.isPending || !affInstId}
                      onClick={() => linkAffiliationMutation.mutate()}
                    >
                      <Plus className="mr-1 h-3.5 w-3.5" /> Link Affiliated
                    </Button>
                  </div>
                  <Input
                    label="Affiliation Reference Number (Optional)"
                    placeholder="e.g. VTU/AFF/2026-27/..."
                    value={affRef}
                    onChange={(e) => setAffRef(e.target.value)}
                  />
                  {affiliations.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No affiliated institutions linked yet.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {affiliations.map((aff) => {
                        const inst = aff.institution as
                          | { id?: string; canonicalName?: string }
                          | undefined;
                        return (
                          <div
                            key={String(aff.id)}
                            className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                          >
                            <span>
                              <Link
                                href={`/admin/institutions/${String(inst?.id ?? '')}`}
                                className="font-medium text-indigo-700 hover:underline"
                              >
                                {inst?.canonicalName ?? 'Institution'}
                              </Link>{' '}
                              ({String(aff.affiliationType)})
                              {aff.referenceNumber
                                ? ` · Ref: ${String(aff.referenceNumber)}`
                                : ''}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                unlinkAffiliationMutation.mutate(String(aff.id))
                              }
                              className="text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Remove
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-slate-900">
                  4. Review, Verify &amp; Publish
                </h2>

                {validateAll().length > 0 ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
                    <p className="text-xs font-semibold text-amber-900 flex items-center gap-1.5">
                      <AlertCircle className="h-4 w-4 text-amber-600" />
                      Complete required fields before publishing:
                    </p>
                    {validateAll().map((sec) => (
                      <div
                        key={sec.stepId}
                        className="flex items-center justify-between rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs"
                      >
                        <span>
                          <strong>
                            {sec.stepId}. {sec.stepTitle}:
                          </strong>{' '}
                          {sec.firstMessage}
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setErrors(sec.errors);
                            pendingFocusRef.current = sec.firstFieldKey;
                            setStep(sec.stepId);
                          }}
                        >
                          Fix Now
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs font-medium text-emerald-900 flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    All mandatory fields are complete and ready for student
                    directory publication.
                  </div>
                )}

                <div className="rounded-2xl border border-slate-200 divide-y divide-slate-100 text-xs">
                  <div className="p-4 flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold uppercase tracking-wider text-slate-700 mb-1">
                        1. Basic Information
                      </p>
                      <p className="font-semibold text-slate-900">
                        {form.name} {form.shortName ? `(${form.shortName})` : ''}
                      </p>
                      <p className="text-slate-600">
                        Category: {form.universityCategory} · Est.{' '}
                        {form.establishedYear || 'Not Set'} · AISHE:{' '}
                        {form.aisheCode || '—'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-indigo-600 font-semibold hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="p-4 flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold uppercase tracking-wider text-slate-700 mb-1">
                        2. Location &amp; Website
                      </p>
                      <p className="text-slate-900 font-semibold">
                        {lookups?.states.find((s) => s.id === form.stateId)
                          ?.name ?? 'State Not Set'}
                      </p>
                      <p className="text-indigo-700">
                        {form.websiteUrl || 'Website Not Set'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="text-indigo-600 font-semibold hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="p-4 flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold uppercase tracking-wider text-slate-700 mb-1 flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-indigo-600" />
                        3. Linked Institutions (
                        {affiliations.length + ownedInstitutions.length})
                      </p>
                      <p className="text-slate-600">
                        Constituent ({ownedInstitutions.length}):{' '}
                        {ownedInstitutions.length > 0
                          ? ownedInstitutions
                              .map((i) => String(i.canonicalName))
                              .join(', ')
                          : 'None'}
                      </p>
                      <p className="text-slate-600">
                        Affiliated ({affiliations.length}):{' '}
                        {affiliations.length > 0
                          ? affiliations
                              .map((a) => {
                                const inst = a.institution as
                                  | { canonicalName?: string }
                                  | undefined;
                                return inst?.canonicalName ?? 'Institution';
                              })
                              .join(', ')
                          : 'None'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="text-indigo-600 font-semibold hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            )}
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5">
            <Button
              variant="outline"
              size="sm"
              disabled={step === 1 || saving}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Previous
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={saving}
                onClick={() => void handleSaveDraft()}
              >
                <Save className="mr-1.5 h-3.5 w-3.5" />
                Save Draft
              </Button>
              {step < 4 ? (
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={() => void handleSaveAndContinue()}
                >
                  Save &amp; Continue
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              ) : isPublished ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={saving}
                  onClick={() => void handleUnpublish()}
                >
                  Unpublish
                </Button>
              ) : (
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={() => void handleVerifyAndPublish()}
                >
                  <Globe2 className="mr-1.5 h-3.5 w-3.5" />
                  Verify &amp; Publish
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
