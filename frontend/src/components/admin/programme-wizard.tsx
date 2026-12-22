'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  Globe2,
  Layers,
  Save,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { adminService } from '@/services/admin.service';

const STEPS = [
  {
    id: 1,
    title: 'Basic Programme Info',
    subtitle: 'Name, code & canonical taxonomy',
    icon: BookOpen,
  },
  {
    id: 2,
    title: 'Description & Classification',
    subtitle: 'Discipline & overview',
    icon: Layers,
  },
  {
    id: 3,
    title: 'Review & Publish',
    subtitle: 'Create & publish to Courses',
    icon: FileCheck2,
  },
] as const;

export function ProgrammeWizard({ programmeId }: { programmeId?: string } = {}) {
  const isEdit = Boolean(programmeId);
  const router = useRouter();
  const qc = useQueryClient();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [qualQuery, setQualQuery] = useState('');
  const [showAllQuals, setShowAllQuals] = useState(false);
  const pendingFocusRef = useRef<string | null>(null);

  const { data: lookups } = useQuery({
    queryKey: ['admin-academic-lookups'],
    queryFn: () => adminService.getAcademicLookups(),
  });

  const [form, setForm] = useState({
    name: '',
    code: '',
    shortName: '',
    educationLevelId: '',
    qualificationId: '',
    streamId: '',
    disciplineId: '',
    description: '',
  });
  const [hydratedId, setHydratedId] = useState<string | null>(null);

  const existingQuery = useQuery({
    queryKey: ['admin-programme-details', programmeId],
    queryFn: () => adminService.getProgrammeAiDetails(programmeId!),
    enabled: Boolean(programmeId),
  });

  useEffect(() => {
    const data = existingQuery.data as Record<string, unknown> | undefined;
    if (!programmeId || !data || hydratedId === programmeId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm({
      name: String(data.name ?? ''),
      code: String(data.code ?? ''),
      shortName: String(data.shortName ?? ''),
      educationLevelId: String(data.educationLevelId ?? ''),
      qualificationId: String(data.qualificationId ?? ''),
      streamId: String(data.streamId ?? ''),
      disciplineId: String(data.disciplineId ?? ''),
      description: String(data.description ?? ''),
    });
    setHydratedId(programmeId);
  }, [programmeId, existingQuery.data, hydratedId]);

  const filteredQuals = useMemo(() => {
    const all = lookups?.qualifications ?? [];
    const q = qualQuery.trim().toLowerCase();
    return all.filter((item) => {
      if (
        !showAllQuals &&
        form.educationLevelId &&
        item.educationLevelId !== form.educationLevelId
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        (item.shortName ?? '').toLowerCase().includes(q)
      );
    });
  }, [lookups?.qualifications, qualQuery, showAllQuals, form.educationLevelId]);

  const validateStep = (target: number): Record<string, string> => {
    const next: Record<string, string> = {};
    if (target === 1) {
      if (!form.name.trim()) next.name = 'Programme name is required.';
      if (!form.educationLevelId)
        next.educationLevelId = 'Education level is required.';
      if (!form.qualificationId)
        next.qualificationId = 'Qualification is required.';
    }
    return next;
  };

  const focusField = (key: string) => {
    pendingFocusRef.current = key;
    window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(
        `[data-field="${key}"], #${CSS.escape(key)}`,
      );
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.querySelector<HTMLElement>('input, select')?.focus({
          preventScroll: true,
        });
      }
    }, 100);
  };

  const handleNext = () => {
    const errs = validateStep(step);
    const keys = Object.keys(errs);
    if (keys.length > 0) {
      setErrors(errs);
      toast.error(errs[keys[0]]);
      focusField(keys[0]);
      return;
    }
    setErrors({});
    setStep((s) => Math.min(3, s + 1));
  };

  const handleCreate = async (publishNow: boolean) => {
    const errs = validateStep(1);
    const keys = Object.keys(errs);
    if (keys.length > 0) {
      setErrors(errs);
      setStep(1);
      toast.error(errs[keys[0]]);
      focusField(keys[0]);
      return;
    }

    setSaving(true);
    try {
      const rawSlug = form.name
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 64);
      const generatedCode =
        form.code.trim() ||
        rawSlug ||
        `PROG_${Date.now().toString(36).toUpperCase()}`;
      const payload = {
        name: form.name.trim(),
        code: generatedCode,
        shortName: form.shortName.trim() || undefined,
        educationLevelId: form.educationLevelId,
        qualificationId: form.qualificationId,
        streamId: form.streamId || undefined,
        disciplineId: form.disciplineId || undefined,
        description: form.description.trim() || undefined,
      };
      const saved = isEdit && programmeId
        ? await adminService.updateAcademicItem('programmes', programmeId, payload)
        : await adminService.createAcademicItem('programmes', payload);
      const targetId = isEdit && programmeId ? programmeId : String(saved.id);
      if (publishNow) {
        await adminService.publishProgramme(targetId);
      }
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin-academics'] }),
        qc.invalidateQueries({ queryKey: ['admin-programme-details', targetId] }),
        qc.invalidateQueries({ queryKey: ['public-programmes'] }),
        qc.invalidateQueries({ queryKey: ['public-programme-detail'] }),
      ]);
      toast.success(
        isEdit
          ? publishNow
            ? 'Canonical programme updated & published!'
            : 'Canonical programme updated!'
          : publishNow
            ? 'Canonical programme created & published!'
            : 'Canonical programme saved as draft!',
      );
      if (!isEdit) {
        router.push(`/admin/academics/programmes/${targetId}`);
      }
    } catch (err) {
      const apiErr = err as {
        message?: string;
        details?: Array<{ field?: string; message?: string }> | Record<string, string>;
      };
      if (Array.isArray(apiErr?.details) && apiErr.details.length > 0) {
        const fieldErrs: Record<string, string> = {};
        for (const d of apiErr.details) {
          if (d.field && d.message) fieldErrs[d.field] = d.message;
        }
        if (Object.keys(fieldErrs).length > 0) {
          setErrors((prev) => ({ ...prev, ...fieldErrs }));
          const firstKey = Object.keys(fieldErrs)[0];
          if (['name', 'code', 'educationLevelId', 'qualificationId'].includes(firstKey)) {
            setStep(1);
          }
          focusField(firstKey);
          toast.error(fieldErrs[firstKey]);
          return;
        }
      }
      toast.error(
        err instanceof Error ? err.message : 'Failed to create programme',
      );
    } finally {
      setSaving(false);
    }
  };

  const pct = Math.round((step / STEPS.length) * 100);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/admin/academics">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {form.name.trim() || 'New Canonical Programme Setup'}
              </h1>
              <p className="text-xs text-slate-500">
                Guided Academic Taxonomy onboarding · Step {step} of{' '}
                {STEPS.length}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            {pct}% Complete
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-3 space-y-1">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const active = step === s.id;
            const isDone =
              s.id === 1
                ? Object.keys(validateStep(1)).length === 0
                : step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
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
                  1. Basic Programme Information
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2" data-field="name">
                    <Input
                      id="name"
                      label="Canonical Programme Name *"
                      placeholder="e.g. Bachelor of Medicine and Bachelor of Surgery (MBBS)"
                      value={form.name}
                      error={errors.name}
                      onChange={(e) => {
                        setForm((f) => ({ ...f, name: e.target.value }));
                        if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                      }}
                    />
                  </div>
                  <Input
                    label="Programme Code (Optional)"
                    placeholder="Auto-generated if blank"
                    value={form.code}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, code: e.target.value }))
                    }
                  />
                  <Input
                    label="Short Name / Abbreviation"
                    placeholder="e.g. MBBS"
                    value={form.shortName}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, shortName: e.target.value }))
                    }
                  />
                  <div data-field="educationLevelId">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Education Level *
                    </label>
                    <select
                      id="educationLevelId"
                      value={form.educationLevelId}
                      onChange={(e) => {
                        setForm((f) => ({
                          ...f,
                          educationLevelId: e.target.value,
                          qualificationId: '',
                        }));
                        if (errors.educationLevelId) {
                          setErrors((p) => ({ ...p, educationLevelId: '' }));
                        }
                      }}
                      className={`w-full h-9 rounded-lg border px-2.5 text-xs ${
                        errors.educationLevelId
                          ? 'border-rose-500'
                          : 'border-slate-200'
                      }`}
                    >
                      <option value="">Select Education Level</option>
                      {lookups?.educationLevels.map((lvl) => (
                        <option key={lvl.id} value={lvl.id}>
                          {lvl.name}
                        </option>
                      ))}
                    </select>
                    {errors.educationLevelId && (
                      <p className="mt-1 text-xs text-rose-600">
                        {errors.educationLevelId}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Stream
                    </label>
                    <select
                      value={form.streamId}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, streamId: e.target.value }))
                      }
                      className="w-full h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
                    >
                      <option value="">Select Stream</option>
                      {lookups?.streams.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2" data-field="qualificationId">
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-medium text-slate-700">
                        Qualification *
                      </label>
                      <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showAllQuals}
                          onChange={(e) => setShowAllQuals(e.target.checked)}
                        />
                        Show All Qualifications
                      </label>
                    </div>
                    <div className="relative mb-1.5">
                      <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                      <input
                        value={qualQuery}
                        onChange={(e) => setQualQuery(e.target.value)}
                        placeholder="Search canonical qualifications by name or code..."
                        className="w-full h-8 rounded-lg border border-slate-200 pl-8 pr-3 text-xs"
                      />
                    </div>
                    <div
                      className={`max-h-36 overflow-y-auto rounded-lg border divide-y divide-slate-100 ${
                        errors.qualificationId
                          ? 'border-rose-500'
                          : 'border-slate-200'
                      }`}
                    >
                      {filteredQuals.map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => {
                            setForm((f) => ({
                              ...f,
                              qualificationId: q.id,
                              educationLevelId: q.educationLevelId,
                            }));
                            if (errors.qualificationId) {
                              setErrors((p) => ({ ...p, qualificationId: '' }));
                            }
                          }}
                          className={`w-full px-3 py-1.5 text-left text-xs cursor-pointer ${
                            form.qualificationId === q.id
                              ? 'bg-indigo-50 font-semibold text-indigo-950'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          {q.name} {q.shortName ? `(${q.shortName})` : ''}
                        </button>
                      ))}
                    </div>
                    {errors.qualificationId && (
                      <p className="mt-1 text-xs text-rose-600">
                        {errors.qualificationId}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-slate-900">
                  2. Description &amp; Discipline
                </h2>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Discipline / Specialisation Domain
                  </label>
                  <select
                    value={form.disciplineId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, disciplineId: e.target.value }))
                    }
                    className="w-full h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
                  >
                    <option value="">Optional</option>
                    {lookups?.disciplines.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Programme Description
                  </label>
                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, description: e.target.value }))
                    }
                    placeholder="Official programme overview, duration, and regulatory framework..."
                    className="w-full rounded-lg border border-slate-200 p-2.5 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <h2 className="text-base font-semibold text-slate-900">
                  3. Review &amp; Publish
                </h2>
                {Object.keys(validateStep(1)).length > 0 ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex items-center justify-between text-xs text-amber-900">
                    <span className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-amber-600" />
                      Mandatory fields missing in Step 1.
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setStep(1)}
                    >
                      Fix Now
                    </Button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs font-medium text-emerald-900 flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    Ready to create and publish to the Courses directory.
                  </div>
                )}
                <div className="rounded-2xl border border-slate-200 p-4 space-y-2 text-xs">
                  <p>
                    <strong>Name:</strong> {form.name || 'Not Set'}{' '}
                    {form.shortName ? `(${form.shortName})` : ''}
                  </p>
                  <p>
                    <strong>Education Level:</strong>{' '}
                    {lookups?.educationLevels.find(
                      (l) => l.id === form.educationLevelId,
                    )?.name ?? 'Not Set'}
                  </p>
                  <p>
                    <strong>Qualification:</strong>{' '}
                    {lookups?.qualifications.find(
                      (q) => q.id === form.qualificationId,
                    )?.name ?? 'Not Set'}
                  </p>
                  <p>
                    <strong>Stream:</strong>{' '}
                    {lookups?.streams.find((s) => s.id === form.streamId)
                      ?.name ?? 'Optional'}
                  </p>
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
              {step < 3 ? (
                <Button size="sm" onClick={handleNext}>
                  Save &amp; Continue
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={saving}
                    onClick={() => void handleCreate(false)}
                  >
                    <Save className="mr-1.5 h-3.5 w-3.5" />
                    Save Draft
                  </Button>
                  <Button
                    size="sm"
                    disabled={saving}
                    onClick={() => void handleCreate(true)}
                  >
                    <Globe2 className="mr-1.5 h-3.5 w-3.5" />
                    Create &amp; Publish
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
