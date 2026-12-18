'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Edit2,
  HelpCircle,
  Plus,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { RichTextEditor } from '@/components/cms/rich-text-editor';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { paginateItems, PaginationBar } from '@/components/ui/pagination';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  cmsAdminService,
  type CmsAdminFaqItem,
} from '@/services/cms.service';

const FAQ_CATEGORIES = [
  'General',
  'Registration and Login',
  'Student Profiles',
  'College Admissions',
  'College Predictor',
  'Career Pathways',
  'Counselling',
  'Payments and Packages',
  'Refunds',
  'Technical Support',
];

export default function AdminFaqsPage() {
  const queryClient = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CmsAdminFaqItem | null>(null);
  const [question, setQuestion] = useState('');
  const [answerHtml, setAnswerHtml] = useState('');
  const [category, setCategory] = useState('General');
  const [displayOrder, setDisplayOrder] = useState('0');
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<CmsAdminFaqItem | null>(
    null,
  );

  const faqsQuery = useQuery({
    queryKey: ['admin-cms-faqs'],
    queryFn: () => cmsAdminService.listFaqs(),
  });

  const faqs = faqsQuery.data ?? [];

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-cms-faqs'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-cms-overview'] }),
    ]);
  };

  const openCreate = () => {
    setEditing(null);
    setQuestion('');
    setAnswerHtml('');
    setCategory('General');
    setDisplayOrder(String(faqs.length + 1));
    setModalOpen(true);
  };

  const openEdit = (item: CmsAdminFaqItem) => {
    setEditing(item);
    setQuestion(item.draftQuestion ?? item.publishedQuestion ?? '');
    setAnswerHtml(item.draftAnswerHtml ?? item.publishedAnswerHtml ?? '');
    setCategory(item.draftCategory ?? item.publishedCategory ?? 'General');
    setDisplayOrder(String(item.draftDisplayOrder ?? 0));
    setModalOpen(true);
  };

  const handleSaveDraft = async (): Promise<CmsAdminFaqItem | null> => {
    if (question.trim().length < 5) {
      toast.error('Question must be at least 5 characters.');
      return null;
    }
    if (answerHtml.replace(/<[^>]+>/g, '').trim().length < 5) {
      toast.error('Answer must be at least 5 characters.');
      return null;
    }
    setSaving(true);
    try {
      const saved = await cmsAdminService.saveFaqDraft({
        id: editing?.id,
        question: question.trim(),
        answerHtml,
        category,
        displayOrder: Number(displayOrder) || 0,
      });
      setEditing(saved);
      toast.success('FAQ draft saved.');
      await refreshAll();
      return saved;
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to save FAQ.',
      );
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async (id: string) => {
    try {
      await cmsAdminService.publishFaq(id);
      toast.success('FAQ published.');
      setModalOpen(false);
      await refreshAll();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to publish FAQ.',
      );
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= faqs.length) return;
    const reordered = [...faqs];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(nextIndex, 0, moved);
    try {
      await cmsAdminService.reorderFaqs(reordered.map((f) => f.id));
      toast.success('FAQ order updated.');
      await refreshAll();
    } catch {
      toast.error('Failed to reorder FAQs.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await cmsAdminService.deleteFaq(deleteTarget.id);
      toast.success('FAQ deleted.');
      setDeleteTarget(null);
      await refreshAll();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to delete FAQ.',
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6">
        <div>
          <h1 className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <HelpCircle className="h-4.5 w-4.5" />
            </span>
            FAQs Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, edit, reorder, publish, and delete FAQs shown on /faqs.
          </p>
        </div>

        <Button onClick={openCreate}>
          <Plus className="mr-1.5 h-4 w-4" />
          New FAQ
        </Button>
      </div>

      {faqsQuery.isLoading ? (
        <Skeleton className="h-48 w-full rounded-2xl" />
      ) : faqsQuery.isError ? (
        <ErrorState
          message="Unable to load FAQs."
          onRetry={() => void faqsQuery.refetch()}
        />
      ) : faqs.length === 0 ? (
        <EmptyState
          title="No FAQs yet"
          description="Add your first FAQ to publish helpful answers for students."
        />
      ) : (
        <div className="space-y-3">
          {paginateItems(faqs, page, 10).items.map((faq, idx) => {
            const actualIdx = (page - 1) * 10 + idx;
            return (
            <Card
              key={faq.id}
              className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="info">
                    #{faq.draftDisplayOrder} · {faq.draftCategory ?? 'General'}
                  </Badge>
                  {faq.isPublished ? (
                    <Badge variant="success">
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                      Published
                    </Badge>
                  ) : (
                    <Badge variant="warning">
                      <Clock className="mr-1 h-3 w-3" />
                      Draft
                    </Badge>
                  )}
                </div>
                <h2 className="text-sm font-bold text-slate-900">
                  {faq.draftQuestion ?? faq.publishedQuestion}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={actualIdx === 0}
                  onClick={() => void handleMove(actualIdx, -1)}
                  title="Move Up"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={actualIdx === faqs.length - 1}
                  onClick={() => void handleMove(actualIdx, 1)}
                  title="Move Down"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => openEdit(faq)}
                >
                  <Edit2 className="mr-1 h-3.5 w-3.5" />
                  Edit
                </Button>
                {(!faq.isPublished || faq.hasDraft) && (
                  <Button size="sm" onClick={() => void handlePublish(faq.id)}>
                    <Send className="mr-1 h-3.5 w-3.5" />
                    Publish
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => setDeleteTarget(faq)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
            );
          })}
          <PaginationBar
            {...paginateItems(faqs, page, 10)}
            onPageChange={setPage}
          />
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit FAQ' : 'New FAQ'}
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Category
              </label>
              <select
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {FAQ_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Display Order"
              type="number"
              min={0}
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
            />
          </div>

          <Input
            label="Question *"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            required
          />

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Answer *
            </label>
            <RichTextEditor
              value={answerHtml}
              onChange={setAnswerHtml}
              minHeight="200px"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => void handleSaveDraft()}
            >
              <Save className="mr-1.5 h-4 w-4" />
              {saving ? 'Saving...' : 'Save Draft'}
            </Button>
            <Button
              type="button"
              disabled={saving}
              onClick={async () => {
                const saved = await handleSaveDraft();
                if (saved) await handlePublish(saved.id);
              }}
            >
              <Send className="mr-1.5 h-4 w-4" />
              Save &amp; Publish
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title="Delete FAQ?"
        description="This FAQ will be soft-deleted and removed from /faqs."
        confirmLabel="Delete"
        danger
      />
    </div>
  );
}
