'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  BulkDeleteToolbar,
  useRowSelection,
} from '@/components/admin/bulk-delete-bar';
import { adminService } from '@/services/admin.service';
import {
  type DynamicPredictorField,
  type SupportedProgrammeCode,
  predictorsService,
} from '@/services/predictors.service';

function normalizeFieldKey(raw: string): string {
  let cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return '';
  if (!/^[a-z]/.test(cleaned)) {
    cleaned = `f_${cleaned}`;
  }
  return cleaned.slice(0, 64);
}

export default function AdminPredictorsPage() {
  const qc = useQueryClient();

  const { data: programmesData } = useQuery({
    queryKey: ['predictor-programmes'],
    queryFn: () => predictorsService.getProgrammes(),
  });
  const programmes = programmesData?.programmes ?? [];

  const { data: fields = [], isLoading } = useQuery({
    queryKey: ['admin-predictor-fields'],
    queryFn: () => predictorsService.adminListFields(),
  });

  const { data: monitoring } = useQuery({
    queryKey: ['admin-predictor-monitoring'],
    queryFn: () => predictorsService.adminGetMonitoring(),
  });

  const reviewsQuery = useQuery({
    queryKey: ['admin-predictor-reviews'],
    queryFn: () => predictorsService.adminGetReviews(),
  });

  const reviewSourceMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: 'VERIFIED_BY_ADMIN' | 'REJECTED';
    }) => predictorsService.adminReviewSource(id, { status }),
    onSuccess: () => {
      toast.success('Predictor source review updated.');
      void qc.invalidateQueries({
        queryKey: ['admin-predictor-reviews'],
      });
    },
    onError: (err: Error) =>
      toast.error(err.message || 'Unable to update source review.'),
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [fieldKey, setFieldKey] = useState('');
  const [fieldType, setFieldType] = useState<
    'TEXT' | 'NUMBER' | 'SELECT' | 'BOOLEAN'
  >('TEXT');
  const [section, setSection] = useState<'ACADEMIC_EXAM' | 'PREFERENCES'>(
    'ACADEMIC_EXAM',
  );
  const [selectedProgrammes, setSelectedProgrammes] = useState<
    SupportedProgrammeCode[]
  >([]);
  const [examinationCodesInput, setExaminationCodesInput] = useState('');
  const [placeholder, setPlaceholder] = useState('');
  const [helpText, setHelpText] = useState('');
  const [optionsText, setOptionsText] = useState('');
  const [minValue, setMinValue] = useState('');
  const [maxValue, setMaxValue] = useState('');
  const [isRequired, setIsRequired] = useState(false);
  const [sortOrder, setSortOrder] = useState('100');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setLabel('');
    setFieldKey('');
    setFieldType('TEXT');
    setSection('ACADEMIC_EXAM');
    setSelectedProgrammes([]);
    setExaminationCodesInput('');
    setPlaceholder('');
    setHelpText('');
    setOptionsText('');
    setMinValue('');
    setMaxValue('');
    setIsRequired(false);
    setSortOrder('100');
  };

  const buildValidatedPayload = () => {
    const trimmedLabel = label.trim();
    if (!trimmedLabel) {
      throw new Error('Field label is required.');
    }

    const normalizedKey = normalizeFieldKey(fieldKey || trimmedLabel);
    if (!/^[a-z][a-z0-9_]*$/.test(normalizedKey)) {
      throw new Error(
        'Field key must start with a lowercase letter and contain only lowercase letters, numbers, and underscores.',
      );
    }

    let parsedOptions: Array<{ value: string; label: string }> | undefined;
    if (fieldType === 'SELECT') {
      const unique = Array.from(
        new Set(
          optionsText
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean),
        ),
      );
      if (unique.length === 0) {
        throw new Error(
          'Please enter at least one comma-separated option for a Dropdown Select field.',
        );
      }
      parsedOptions = unique.map((o) => ({ value: o, label: o }));
    }

    const parsedMin = minValue.trim() !== '' ? Number(minValue) : undefined;
    const parsedMax = maxValue.trim() !== '' ? Number(maxValue) : undefined;
    if (fieldType === 'NUMBER') {
      if (parsedMin !== undefined && Number.isNaN(parsedMin)) {
        throw new Error('Min Value must be a valid number.');
      }
      if (parsedMax !== undefined && Number.isNaN(parsedMax)) {
        throw new Error('Max Value must be a valid number.');
      }
      if (
        parsedMin !== undefined &&
        parsedMax !== undefined &&
        parsedMin > parsedMax
      ) {
        throw new Error('Min Value cannot be greater than Max Value.');
      }
    }

    const parsedSort = parseInt(sortOrder || '100', 10);
    if (Number.isNaN(parsedSort) || parsedSort < 0 || parsedSort > 10000) {
      throw new Error('Sort Order must be between 0 and 10000.');
    }

    const parsedExamCodes = Array.from(
      new Set(
        examinationCodesInput
          .split(',')
          .map((c) => c.trim().toUpperCase())
          .filter(Boolean),
      ),
    );

    return {
      fieldKey: normalizedKey,
      label: trimmedLabel,
      fieldType,
      section,
      programmeCodes: selectedProgrammes,
      examinationCodes: parsedExamCodes,
      placeholder: placeholder.trim() || undefined,
      helpText: helpText.trim() || undefined,
      options: parsedOptions,
      minValue: fieldType === 'NUMBER' ? parsedMin : undefined,
      maxValue: fieldType === 'NUMBER' ? parsedMax : undefined,
      isRequired,
      sortOrder: parsedSort,
    };
  };

  const createMutation = useMutation({
    mutationFn: () => {
      const payload = buildValidatedPayload();
      return predictorsService.adminCreateField({
        ...payload,
        isActive: true,
      });
    },
    onSuccess: () => {
      toast.success(
        'Dynamic predictor field added! It is now live on /predictors.',
      );
      resetForm();
      qc.invalidateQueries({ queryKey: ['admin-predictor-fields'] });
      qc.invalidateQueries({ queryKey: ['predictor-filters'] });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to add predictor field.');
    },
  });

  const updateMutation = useMutation({
    mutationFn: () => {
      if (!editingId) throw new Error('No field selected for editing.');
      const payload = buildValidatedPayload();
      return predictorsService.adminUpdateField(editingId, {
        label: payload.label,
        fieldType: payload.fieldType,
        section: payload.section,
        programmeCodes: payload.programmeCodes,
        placeholder: payload.placeholder ?? null,
        helpText: payload.helpText ?? null,
        options: payload.options ?? [],
        minValue: payload.minValue ?? null,
        maxValue: payload.maxValue ?? null,
        isRequired: payload.isRequired,
        sortOrder: payload.sortOrder,
      });
    },
    onSuccess: () => {
      toast.success('Dynamic predictor field updated.');
      resetForm();
      qc.invalidateQueries({ queryKey: ['admin-predictor-fields'] });
      qc.invalidateQueries({ queryKey: ['predictor-filters'] });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to update predictor field.');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (field: DynamicPredictorField) =>
      predictorsService.adminUpdateField(field.id, {
        isActive: !field.isActive,
      }),
    onSuccess: () => {
      toast.success('Field visibility updated.');
      qc.invalidateQueries({ queryKey: ['admin-predictor-fields'] });
      qc.invalidateQueries({ queryKey: ['predictor-filters'] });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to update field visibility.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => predictorsService.adminDeleteField(id),
    onSuccess: (_res, deletedId) => {
      toast.success('Predictor field deleted.');
      setConfirmDeleteId(null);
      if (editingId === deletedId) {
        resetForm();
      }
      qc.invalidateQueries({ queryKey: ['admin-predictor-fields'] });
      qc.invalidateQueries({ queryKey: ['predictor-filters'] });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to delete predictor field.');
    },
  });

  const visibleFieldIds = fields.map((f) => f.id);
  const selection = useRowSelection(visibleFieldIds);

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) =>
      adminService.bulkDeleteEducationItems('/admin/admissions/predictor-fields', ids),
    onSuccess: (res) => {
      toast.success(`Deleted ${res.deletedCount} predictor field(s).`);
      selection.clearSelection();
      qc.invalidateQueries({ queryKey: ['admin-predictor-fields'] });
      qc.invalidateQueries({ queryKey: ['predictor-filters'] });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to delete selected fields.');
    },
  });

  const startEditing = (f: DynamicPredictorField) => {
    setEditingId(f.id);
    setLabel(f.label);
    setFieldKey(f.fieldKey);
    setFieldType(f.fieldType);
    setSection(f.section);
    setSelectedProgrammes(f.programmeCodes ?? []);
    setPlaceholder(f.placeholder ?? '');
    setHelpText(f.helpText ?? '');
    setOptionsText((f.options ?? []).map((o) => o.label).join(', '));
    setMinValue(f.minValue !== null && f.minValue !== undefined ? String(f.minValue) : '');
    setMaxValue(f.maxValue !== null && f.maxValue !== undefined ? String(f.maxValue) : '');
    setIsRequired(f.isRequired);
    setSortOrder(String(f.sortOrder ?? 100));
    setConfirmDeleteId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      buildValidatedPayload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid field input.');
      return;
    }

    if (editingId) {
      updateMutation.mutate();
    } else {
      createMutation.mutate();
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--color-text)] flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[var(--color-primary)]" />
            Prediction Field Builder & Monitoring
          </h1>
          <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] mt-0.5">
            Add, edit, toggle, or delete dynamic input fields shown live on{' '}
            <code>/predictors</code>.
          </p>
        </div>
      </div>

      {/* Monitoring Summary */}
      {monitoring && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <Card className="p-3">
            <p className="text-[11px] text-[var(--color-text-secondary)]">
              Total Predictions
            </p>
            <p className="text-lg font-bold text-[var(--color-text)]">
              {monitoring.totalRequests}
            </p>
          </Card>
          <Card className="p-3">
            <p className="text-[11px] text-[var(--color-success)]">Completed</p>
            <p className="text-lg font-bold text-[var(--color-success)]">
              {monitoring.completedRequests}
            </p>
          </Card>
          <Card className="p-3">
            <p className="text-[11px] text-[var(--color-error)]">Failed</p>
            <p className="text-lg font-bold text-[var(--color-error)]">
              {monitoring.failedRequests}
            </p>
          </Card>
          <Card className="p-3">
            <p className="text-[11px] text-[var(--color-primary)]">
              Gemini Research Used
            </p>
            <p className="text-lg font-bold text-[var(--color-primary)]">
              {monitoring.geminiRequests}
            </p>
          </Card>
          <Card className="p-3">
            <p className="text-[11px] text-[var(--color-warning)]">
              Fallback Triggered
            </p>
            <p className="text-lg font-bold text-[var(--color-warning)]">
              {monitoring.fallbackRequests}
            </p>
          </Card>
        </div>
      )}

      {/* Add / Edit Dynamic Field Form */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--color-text)]">
            {editingId
              ? 'Edit Dynamic Predictor Field'
              : 'Add Dynamic Predictor Field'}
          </h2>
          {editingId && (
            <Button variant="ghost" size="sm" onClick={resetForm}>
              <X className="h-3.5 w-3.5" />
              Cancel Edit
            </Button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Input
              label="Field Label *"
              placeholder="e.g. Service Bond Preference"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
            <Input
              label="Field Key (Optional)"
              placeholder="auto-generated e.g. service_bond"
              value={fieldKey}
              disabled={Boolean(editingId)}
              onChange={(e) => setFieldKey(e.target.value)}
            />
            <Select
              label="Field Type"
              value={fieldType}
              onChange={(e) =>
                setFieldType(
                  e.target.value as 'TEXT' | 'NUMBER' | 'SELECT' | 'BOOLEAN',
                )
              }
            >
              <option value="TEXT">Text Input</option>
              <option value="NUMBER">Number Input</option>
              <option value="SELECT">Dropdown Select</option>
              <option value="BOOLEAN">Checkbox (Yes / No)</option>
            </Select>
            <Select
              label="Form Section on /predictors"
              value={section}
              onChange={(e) =>
                setSection(
                  e.target.value as 'ACADEMIC_EXAM' | 'PREFERENCES',
                )
              }
            >
              <option value="ACADEMIC_EXAM">
                2. Academic & Examination Details
              </option>
              <option value="PREFERENCES">
                3. Admission Preferences & Counselling
              </option>
            </Select>

            <Input
              label="Placeholder"
              placeholder="e.g. Enter value..."
              value={placeholder}
              onChange={(e) => setPlaceholder(e.target.value)}
            />
            <Input
              label="Help Text (Optional)"
              placeholder="Short guidance shown below field"
              value={helpText}
              onChange={(e) => setHelpText(e.target.value)}
            />
            <Input
              label="Sort Order"
              type="number"
              min={0}
              max={10000}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />

            {fieldType === 'SELECT' && (
              <Input
                label="Dropdown Options (comma-separated) *"
                placeholder="e.g. No Bond, 1 Year, 2+ Years"
                value={optionsText}
                onChange={(e) => setOptionsText(e.target.value)}
              />
            )}

            {fieldType === 'NUMBER' && (
              <>
                <Input
                  label="Min Value (Optional)"
                  type="number"
                  step="any"
                  value={minValue}
                  onChange={(e) => setMinValue(e.target.value)}
                />
                <Input
                  label="Max Value (Optional)"
                  type="number"
                  step="any"
                  value={maxValue}
                  onChange={(e) => setMaxValue(e.target.value)}
                />
              </>
            )}
          </div>

          {/* Target Programmes Pill Selector */}
          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[var(--color-text)]">
                Target Programmes (
                {selectedProgrammes.length === 0
                  ? 'All 16 Programmes'
                  : `${selectedProgrammes.length} selected`}
                )
              </label>
              {selectedProgrammes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedProgrammes([])}
                  className="text-[11px] text-[var(--color-primary)] hover:underline cursor-pointer"
                >
                  Apply to All Programmes
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {programmes.map((p) => {
                const selected = selectedProgrammes.includes(p.code);
                return (
                  <button
                    key={p.code}
                    type="button"
                    onClick={() =>
                      setSelectedProgrammes((prev) =>
                        selected
                          ? prev.filter((c) => c !== p.code)
                          : [...prev, p.code],
                      )
                    }
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                        : 'bg-white text-[var(--color-text-secondary)] border-[var(--color-border-strong)] hover:border-[var(--color-primary)]'
                    }`}
                  >
                    {p.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Target Examination Codes (BUG-063) */}
          <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-3 space-y-1.5">
            <label className="text-xs font-semibold text-[var(--color-text)] block">
              Examination Codes (optional, comma-separated)
            </label>
            <Input
              placeholder="e.g., JEE_MAIN, NEET_UG, KCET"
              value={examinationCodesInput}
              onChange={(e) => setExaminationCodesInput(e.target.value)}
            />
            <p className="text-[11px] text-[var(--color-text-secondary)]">
              Leave blank to show this field for all examinations under the
              selected programmes.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs font-medium text-[var(--color-text)] cursor-pointer">
              <input
                type="checkbox"
                checked={isRequired}
                onChange={(e) => setIsRequired(e.target.checked)}
                className="h-4 w-4 rounded"
              />
              Mark as Required Field
            </label>

            <Button type="submit" loading={isSaving} disabled={isSaving}>
              {editingId ? (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Add Field to Predictor
                </>
              )}
            </Button>
          </div>
        </form>
      </Card>

      {/* Configured Dynamic Fields Table */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--color-text)]">
            Configured Dynamic Fields ({fields.length})
          </h2>
          {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
        </div>

        {fields.length === 0 ? (
          <p className="text-xs text-[var(--color-text-secondary)] py-4 text-center">
            No custom fields added yet. Any field you add above will immediately
            render on <code>/predictors</code>.
          </p>
        ) : (
          <div className="space-y-3">
            <BulkDeleteToolbar
              selectedCount={selection.selectedIds.length}
              totalCount={visibleFieldIds.length}
              entityLabel="predictor fields"
              onDeleteSelected={() =>
                bulkDeleteMutation.mutateAsync(selection.selectedIds).then(() => {})
              }
              onDeleteAll={() =>
                bulkDeleteMutation.mutateAsync(visibleFieldIds).then(() => {})
              }
              onClearSelection={selection.clearSelection}
              loading={bulkDeleteMutation.isPending}
            />
            <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-[var(--color-text-secondary)]">
                  <th className="w-8 py-2 pr-2">
                    <input
                      type="checkbox"
                      aria-label="Select all predictor fields"
                      checked={selection.allSelected}
                      onChange={selection.toggleAll}
                      className="h-3.5 w-3.5 rounded border-slate-300"
                    />
                  </th>
                  <th className="py-2 pr-3 font-medium">Label</th>
                  <th className="py-2 pr-3 font-medium">Key</th>
                  <th className="py-2 pr-3 font-medium">Type</th>
                  <th className="py-2 pr-3 font-medium">Section</th>
                  <th className="py-2 pr-3 font-medium">Programmes</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {fields.map((f) => (
                  <tr key={f.id}>
                    <td className="py-2.5 pr-2">
                      <input
                        type="checkbox"
                        aria-label={`Select ${f.label}`}
                        checked={selection.selectedSet.has(f.id)}
                        onChange={() => selection.toggleOne(f.id)}
                        className="h-3.5 w-3.5 rounded border-slate-300"
                      />
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-[var(--color-text)]">
                      {f.label}
                      {f.isRequired && (
                        <span className="ml-1 text-[var(--color-error)]">*</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-[var(--color-text-secondary)]">
                      {f.fieldKey}
                    </td>
                    <td className="py-2.5 pr-3">{f.fieldType}</td>
                    <td className="py-2.5 pr-3">{f.section}</td>
                    <td className="py-2.5 pr-3">
                      {f.programmeCodes.length === 0
                        ? 'All 16 Programmes'
                        : f.programmeCodes.join(', ')}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          f.isActive
                            ? 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                            : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'
                        }`}
                      >
                        {f.isActive && <CheckCircle2 className="h-3 w-3" />}
                        {f.isActive ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => startEditing(f)}
                          title="Edit field"
                          aria-label={`Edit ${f.label}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={toggleMutation.isPending}
                          onClick={() => toggleMutation.mutate(f)}
                          title={f.isActive ? 'Hide field' : 'Activate field'}
                          aria-label={
                            f.isActive
                              ? `Hide ${f.label}`
                              : `Activate ${f.label}`
                          }
                        >
                          {f.isActive ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </Button>
                        {confirmDeleteId === f.id ? (
                          <div className="inline-flex items-center gap-1 pl-1">
                            <Button
                              variant="danger"
                              size="sm"
                              disabled={deleteMutation.isPending}
                              loading={deleteMutation.isPending}
                              onClick={() => deleteMutation.mutate(f.id)}
                            >
                              Confirm Delete
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={deleteMutation.isPending}
                            onClick={() => setConfirmDeleteId(f.id)}
                            title="Delete field"
                            aria-label={`Delete ${f.label}`}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-[var(--color-error)]" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        )}
      </Card>

      {/* BUG-062: Admin Predictor Source Reviews */}
      <Card className="p-5 space-y-3">
        <div>
          <h2 className="text-base font-bold text-[var(--color-text)]">
            Predictor Source Reviews
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Approve or reject AI-discovered predictor data sources before they
            are trusted in predictions.
          </p>
        </div>
        {reviewsQuery.isLoading ? (
          <p className="text-xs text-[var(--color-text-secondary)]">
            Loading pending reviews...
          </p>
        ) : (reviewsQuery.data?.pendingSources?.length ?? 0) === 0 ? (
          <p className="text-xs text-[var(--color-text-secondary)]">
            No predictor sources pending review.
          </p>
        ) : (
          <div className="space-y-2">
            {reviewsQuery.data!.pendingSources.map((src) => (
              <div
                key={src.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-border)] p-3 text-xs"
              >
                <div className="space-y-0.5">
                  <p className="font-semibold text-[var(--color-text)]">
                    {src.sourceName || src.sourceUrl || src.id}
                  </p>
                  {src.sourceUrl && (
                    <a
                      href={src.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--color-primary)] hover:underline"
                    >
                      {src.sourceUrl}
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={reviewSourceMutation.isPending}
                    onClick={() =>
                      reviewSourceMutation.mutate({
                        id: src.id,
                        status: 'VERIFIED_BY_ADMIN',
                      })
                    }
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={reviewSourceMutation.isPending}
                    onClick={() =>
                      reviewSourceMutation.mutate({
                        id: src.id,
                        status: 'REJECTED',
                      })
                    }
                  >
                    Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
