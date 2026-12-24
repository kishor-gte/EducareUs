'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Edit2,
  ExternalLink,
  Landmark,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  type EducationLoanFaqItem,
  type EducationLoanInfo,
  type EducationLoanPayload,
  educationLoanService,
} from '@/services/education-loan.service';

interface FormState {
  loanType: string;
  subtitle: string;
  overview: string;
  typesInfo: string;
  eligibilityCriteria: string;
  expensesCovered: string;
  requiredDocuments: string;
  applicationProcess: string;
  interestAndRepayment: string;
  collateralAndCoApplicant: string;
  governmentSchemes: string;
  faqs: EducationLoanFaqItem[];
  displayOrder: string;
  isPublished: boolean;
}

const PRESET_LOAN_TYPES = [
  'Domestic Education Loan',
  'Overseas Education Loan',
  'Secured Education Loan',
  'Unsecured Education Loan',
  'Government / Subsidized Education Loan',
  'Skill & Vocational Education Loan',
  'Postgraduate / Professional Education Loan',
];

const EMPTY_FORM: FormState = {
  loanType: PRESET_LOAN_TYPES[0],
  subtitle: '',
  overview: '',
  typesInfo: '',
  eligibilityCriteria: '',
  expensesCovered: '',
  requiredDocuments: '',
  applicationProcess: '',
  interestAndRepayment: '',
  collateralAndCoApplicant: '',
  governmentSchemes: '',
  faqs: [],
  displayOrder: '0',
  isPublished: true,
};

const SECTION_FIELDS: Array<{
  key: keyof Pick<
    FormState,
    | 'overview'
    | 'eligibilityCriteria'
    | 'expensesCovered'
    | 'requiredDocuments'
    | 'applicationProcess'
    | 'interestAndRepayment'
    | 'collateralAndCoApplicant'
    | 'governmentSchemes'
  >;
  label: string;
  hint: string;
}> = [
  {
    key: 'overview',
    label: '1. Education Loan Overview',
    hint: 'Introduction and benefits',
  },
  {
    key: 'eligibilityCriteria',
    label: '2. Eligibility Criteria',
    hint: 'Who can apply?',
  },
  {
    key: 'expensesCovered',
    label: '3. Expenses Covered',
    hint: 'Tuition, hostel, books and more',
  },
  {
    key: 'requiredDocuments',
    label: '4. Required Documents',
    hint: 'Academic, identity and financial documents',
  },
  {
    key: 'applicationProcess',
    label: '5. Loan Application Process',
    hint: 'Step-by-step process',
  },
  {
    key: 'interestAndRepayment',
    label: '6. Interest Rates & Repayment',
    hint: 'Interest, moratorium and EMI',
  },
  {
    key: 'collateralAndCoApplicant',
    label: '7. Collateral & Co-Applicant',
    hint: 'Security and responsibilities',
  },
  {
    key: 'governmentSchemes',
    label: '8. Government Loan Schemes',
    hint: 'Available government support',
  },
];

export default function AdminEducationLoansPage() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<EducationLoanInfo | null>(
    null,
  );
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [isCustomLoanType, setIsCustomLoanType] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<EducationLoanInfo | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);

  const loansQuery = useQuery({
    queryKey: ['admin-education-loans'],
    queryFn: () => educationLoanService.listAdmin(),
  });

  const items = loansQuery.data ?? [];
  const existingLoanTypesLower = new Set(
    items
      .filter((i) => i.id !== editingItem?.id)
      .map((i) => i.loanType.trim().toLowerCase()),
  );

  const openCreate = () => {
    setEditingItem(null);
    const existingSet = new Set(
      items.map((i) => i.loanType.trim().toLowerCase()),
    );
    const firstUnused = PRESET_LOAN_TYPES.find(
      (p) => !existingSet.has(p.toLowerCase()),
    );
    if (firstUnused) {
      setIsCustomLoanType(false);
      setForm({
        ...EMPTY_FORM,
        loanType: firstUnused,
        displayOrder: String(items.length),
      });
    } else {
      setIsCustomLoanType(true);
      setForm({
        ...EMPTY_FORM,
        loanType: '',
        displayOrder: String(items.length),
      });
    }
    setModalOpen(true);
  };

  const openEdit = (item: EducationLoanInfo) => {
    setEditingItem(item);
    setIsCustomLoanType(!PRESET_LOAN_TYPES.includes(item.loanType));
    setForm({
      loanType: item.loanType,
      subtitle: item.subtitle ?? '',
      overview: item.overview ?? '',
      typesInfo: item.typesInfo ?? '',
      eligibilityCriteria: item.eligibilityCriteria ?? '',
      expensesCovered: item.expensesCovered ?? '',
      requiredDocuments: item.requiredDocuments ?? '',
      applicationProcess: item.applicationProcess ?? '',
      interestAndRepayment: item.interestAndRepayment ?? '',
      collateralAndCoApplicant: item.collateralAndCoApplicant ?? '',
      governmentSchemes: item.governmentSchemes ?? '',
      faqs: Array.isArray(item.faqs) ? item.faqs : [],
      displayOrder: String(item.displayOrder ?? 0),
      isPublished: item.isPublished,
    });
    setModalOpen(true);
  };

  const handleAddFaq = () => {
    setForm((prev) => ({
      ...prev,
      faqs: [...prev.faqs, { question: '', answer: '' }],
    }));
  };

  const handleFaqChange = (
    index: number,
    field: 'question' | 'answer',
    value: string,
  ) => {
    setForm((prev) => ({
      ...prev,
      faqs: prev.faqs.map((faq, idx) =>
        idx === index ? { ...faq, [field]: value } : faq,
      ),
    }));
  };

  const handleRemoveFaq = (index: number) => {
    setForm((prev) => ({
      ...prev,
      faqs: prev.faqs.filter((_, idx) => idx !== index),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.loanType.trim().length < 2) {
      toast.error('Loan Type name must be at least 2 characters.');
      return;
    }

    const hasIncompleteFaq = form.faqs.some(
      (f) =>
        (f.question.trim().length > 0 && f.answer.trim().length === 0) ||
        (f.question.trim().length === 0 && f.answer.trim().length > 0),
    );
    if (hasIncompleteFaq) {
      toast.error('Each FAQ must include both a question and an answer.');
      return;
    }

    const cleanedFaqs = form.faqs
      .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
      .filter((f) => f.question.length > 0 && f.answer.length > 0);

    const fieldVal = (v: string) =>
      editingItem ? v.trim() : v.trim() || undefined;

    const payload: EducationLoanPayload = {
      loanType: form.loanType.trim(),
      subtitle: fieldVal(form.subtitle),
      overview: fieldVal(form.overview),
      eligibilityCriteria: fieldVal(form.eligibilityCriteria),
      expensesCovered: fieldVal(form.expensesCovered),
      requiredDocuments: fieldVal(form.requiredDocuments),
      applicationProcess: fieldVal(form.applicationProcess),
      interestAndRepayment: fieldVal(form.interestAndRepayment),
      collateralAndCoApplicant: fieldVal(form.collateralAndCoApplicant),
      governmentSchemes: fieldVal(form.governmentSchemes),
      faqs: cleanedFaqs,
      displayOrder: Number(form.displayOrder) || 0,
      isPublished: form.isPublished,
    };

    setSaving(true);
    try {
      if (editingItem) {
        await educationLoanService.updateAdmin(editingItem.id, payload);
        toast.success('Education loan info updated.');
      } else {
        await educationLoanService.createAdmin(payload);
        toast.success('Education loan info created.');
      }
      setModalOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ['admin-education-loans'],
      });
    } catch (err) {
      if (err instanceof ApiClientError) {
        toast.error(err.message);
      } else {
        toast.error('Failed to save education loan info.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await educationLoanService.deleteAdmin(deleteTarget.id);
      toast.success('Education loan entry deleted.');
      setDeleteTarget(null);
      await queryClient.invalidateQueries({
        queryKey: ['admin-education-loans'],
      });
    } catch (err) {
      if (err instanceof ApiClientError) {
        toast.error(err.message);
      } else {
        toast.error('Failed to delete education loan entry.');
      }
    } finally {
      setDeleting(false);
    }
  };

  const filledSectionsCount =
    SECTION_FIELDS.filter((f) => form[f.key].trim().length > 0).length +
    (form.faqs.some((f) => f.question.trim() && f.answer.trim()) ? 1 : 0);

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--color-text)]">
            Education Loans
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Manage education loan types and all dynamic guidance sections shown
            on the public Education Loan Info page.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/education-loan"
            target="_blank"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[var(--color-border-strong)] bg-white text-xs font-medium text-[var(--color-text)] hover:bg-slate-50 transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Public Page
          </Link>
          <Button
            variant="outline"
            onClick={() => void loansQuery.refetch()}
            loading={loansQuery.isFetching}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Loan Type
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        {loansQuery.isLoading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : loansQuery.isError ? (
          <div className="p-5">
            <ErrorState
              message="Failed to load education loan entries."
              onRetry={() => void loansQuery.refetch()}
            />
          </div>
        ) : items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No education loan types added yet"
              description="Add your first education loan type (e.g. Domestic Education Loan, Overseas Education Loan, Secured, Unsecured) so students can select and read it."
            />
          </div>
        ) : (
          <div className="divide-y divide-[var(--color-border)]">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                    <Landmark className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-[var(--color-text)]">
                        {item.loanType}
                      </p>
                      <Badge variant={item.isPublished ? 'success' : 'warning'}>
                        {item.isPublished ? 'Published' : 'Draft'}
                      </Badge>
                      <span className="text-xs text-[var(--color-text-muted)]">
                        Order: {item.displayOrder}
                      </span>
                    </div>
                    {item.subtitle && (
                      <p className="mt-0.5 text-xs text-[var(--color-text-secondary)] line-clamp-1">
                        {item.subtitle}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                      FAQs: {Array.isArray(item.faqs) ? item.faqs.length : 0}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(item)}
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteTarget(item)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-600" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingItem ? `Edit: ${editingItem.loanType}` : 'Add Education Loan Type'
        }
        size="lg"
      >
        <form onSubmit={handleSave} className="flex flex-col max-h-[78vh]">
          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {/* Section Completeness Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-indigo-50/70 border border-indigo-100 px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-900">
                <CheckCircle2 className="h-4 w-4 text-indigo-600" />
                <span>{filledSectionsCount} / 9 sections filled</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SECTION_FIELDS.map((f, i) => {
                  const filled = form[f.key].trim().length > 0;
                  return (
                    <a
                      key={f.key}
                      href={`#loan-sec-${f.key}`}
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium border transition-colors ${
                        filled
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      {i + 1}
                    </a>
                  );
                })}
                <a
                  href="#loan-sec-faqs"
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium border transition-colors ${
                    form.faqs.some((f) => f.question.trim() && f.answer.trim())
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  FAQs
                </a>
              </div>
            </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-[13px] font-medium text-[var(--color-text)]">
                  Education Loan Type *
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (isCustomLoanType) {
                      setIsCustomLoanType(false);
                      const firstAvailable =
                        PRESET_LOAN_TYPES.find(
                          (p) => !existingLoanTypesLower.has(p.toLowerCase()),
                        ) ?? PRESET_LOAN_TYPES[0];
                      setForm((prev) => ({
                        ...prev,
                        loanType: PRESET_LOAN_TYPES.includes(prev.loanType)
                          ? prev.loanType
                          : firstAvailable,
                      }));
                    } else {
                      setIsCustomLoanType(true);
                      setForm((prev) => ({ ...prev, loanType: '' }));
                    }
                  }}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                >
                  {isCustomLoanType ? 'Choose from List' : '+ Custom'}
                </button>
              </div>

              {isCustomLoanType ? (
                <Input
                  value={form.loanType}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, loanType: e.target.value }))
                  }
                  placeholder="Enter custom education loan type"
                  required
                />
              ) : (
                <select
                  value={form.loanType}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, loanType: e.target.value }))
                  }
                  required
                  className="edu-input w-full h-10 px-3 text-sm bg-white border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)]"
                >
                  {PRESET_LOAN_TYPES.map((typeName) => {
                    const alreadyUsed = existingLoanTypesLower.has(
                      typeName.toLowerCase(),
                    );
                    return (
                      <option
                        key={typeName}
                        value={typeName}
                        disabled={alreadyUsed}
                      >
                        {alreadyUsed ? `${typeName} (Already added)` : typeName}
                      </option>
                    );
                  })}
                </select>
              )}
            </div>
            <Input
              label="Display Order"
              type="number"
              min={0}
              value={form.displayOrder}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, displayOrder: e.target.value }))
              }
            />
          </div>

          <Input
            label="Short Subtitle"
            value={form.subtitle}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, subtitle: e.target.value }))
            }
            placeholder="Brief summary for this education loan type"
          />

          <label className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text)]">
            <input
              type="checkbox"
              checked={form.isPublished}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, isPublished: e.target.checked }))
              }
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            Published (visible to students on Education Loan Info page)
          </label>

          <div className="space-y-4 pt-2 border-t border-[var(--color-border)]">
            {SECTION_FIELDS.map((field) => (
              <div key={field.key} id={`loan-sec-${field.key}`} className="space-y-1">
                <label className="block text-xs font-semibold text-[var(--color-text)]">
                  {field.label}{' '}
                  <span className="font-normal text-[var(--color-text-muted)]">
                    ({field.hint})
                  </span>
                </label>
                <textarea
                  rows={3}
                  value={form[field.key]}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }))
                  }
                  placeholder={`Enter details for ${field.label}...`}
                  className="w-full rounded-lg border border-[var(--color-border-strong)] bg-white px-3 py-2 text-sm text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)]"
                />
              </div>
            ))}
          </div>

          {/* 9. FAQs */}
          <div id="loan-sec-faqs" className="space-y-3 pt-3 border-t border-[var(--color-border)]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[var(--color-text)]">
                  9. FAQs{' '}
                  <span className="font-normal text-[var(--color-text-muted)]">
                    (Common student questions)
                  </span>
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddFaq}
              >
                <Plus className="h-3.5 w-3.5" />
                Add FAQ
              </Button>
            </div>

            {form.faqs.length === 0 ? (
              <p className="text-xs text-[var(--color-text-muted)]">
                No FAQs added yet. Click &quot;Add FAQ&quot; to add common student
                questions.
              </p>
            ) : (
              <div className="space-y-3">
                {form.faqs.map((faq, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[var(--color-border)] bg-slate-50/70 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                        FAQ #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFaq(idx)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                    <Input
                      placeholder="Question"
                      value={faq.question}
                      onChange={(e) =>
                        handleFaqChange(idx, 'question', e.target.value)
                      }
                    />
                    <textarea
                      rows={2}
                      placeholder="Answer"
                      value={faq.answer}
                      onChange={(e) =>
                        handleFaqChange(idx, 'answer', e.target.value)
                      }
                      className="w-full rounded-lg border border-[var(--color-border-strong)] bg-white px-3 py-2 text-sm text-[var(--color-text)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)]"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          </div>

          <div className="flex justify-end gap-2 pt-3 mt-3 border-t border-[var(--color-border)] bg-white shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingItem ? 'Save Changes' : 'Create Loan Type'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Education Loan Type"
        description={`Are you sure you want to delete "${deleteTarget?.loanType ?? ''}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
