'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  History,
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
import { ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  cmsAdminService,
  type CmsAdminPageResponse,
  type CmsPageCategory,
} from '@/services/cms.service';

interface CmsPageEditorProps {
  category: CmsPageCategory;
  pageLabel: string;
  subtitle: string;
  showEffectiveDate?: boolean;
  sectionPrompts?: string[];
}

export function CmsPageEditor(props: CmsPageEditorProps) {
  const pageQuery = useQuery({
    queryKey: ['admin-cms-page', props.category],
    queryFn: () => cmsAdminService.getPage(props.category),
  });

  if (pageQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  if (pageQuery.isError || !pageQuery.data) {
    return (
      <ErrorState
        message="Unable to load CMS page."
        onRetry={() => void pageQuery.refetch()}
      />
    );
  }

  const formKey = `${pageQuery.data.page?.id ?? 'new'}-${pageQuery.data.page?.updatedAt ?? '0'}`;
  return (
    <CmsPageEditorForm
      key={formKey}
      {...props}
      initialInfo={pageQuery.data}
    />
  );
}

function CmsPageEditorForm({
  category,
  pageLabel,
  subtitle,
  showEffectiveDate = true,
  sectionPrompts = [],
  initialInfo,
}: CmsPageEditorProps & { initialInfo: CmsAdminPageResponse }) {
  const queryClient = useQueryClient();
  const queryKey = ['admin-cms-page', category];
  const p = initialInfo.page;
  const rawDate = p?.draftEffectiveDate ?? p?.publishedEffectiveDate;
  const sdInitial = (p?.draftStructuredData ??
    p?.publishedStructuredData ??
    {}) as Record<string, unknown>;
  const flatSdInitial: Record<string, string> = {};
  for (const [k, v] of Object.entries(sdInitial)) {
    if (typeof v === 'string') flatSdInitial[k] = v;
  }

  const [title, setTitle] = useState(
    p?.draftTitle ?? p?.publishedTitle ?? initialInfo.defaultTitle,
  );
  const [heading, setHeading] = useState(
    p?.draftHeading ?? p?.publishedHeading ?? initialInfo.defaultTitle,
  );
  const [contentHtml, setContentHtml] = useState(
    p?.draftContentHtml ?? p?.publishedContentHtml ?? '',
  );
  const [effectiveDate, setEffectiveDate] = useState(
    rawDate ? rawDate.slice(0, 10) : '',
  );
  const [seoTitle, setSeoTitle] = useState(
    p?.draftSeoTitle ?? p?.publishedSeoTitle ?? '',
  );
  const [seoDescription, setSeoDescription] = useState(
    p?.draftSeoDescription ?? p?.publishedSeoDescription ?? '',
  );
  const [structuredData, setStructuredData] =
    useState<Record<string, string>>(flatSdInitial);
  const [dirty, setDirty] = useState(false);

  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<
    'DRAFT' | 'PUBLISHED' | 'ALL'
  >('ALL');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState<{
    title: string;
    heading: string;
    contentHtml: string;
    effectiveDate?: string | null;
    isDraftPreview: boolean;
    structuredData?: Record<string, unknown> | null;
  } | null>(null);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const setSdField = (key: string, val: string) => {
    setStructuredData((prev) => ({ ...prev, [key]: val }));
    setDirty(true);
  };

  const handleSaveDraft = async (): Promise<boolean> => {
    if (title.trim().length < 2) {
      toast.error('Page title must be at least 2 characters.');
      return false;
    }
    setSaving(true);
    try {
      await cmsAdminService.savePageDraft(category, {
        title: title.trim(),
        heading: heading.trim() || title.trim(),
        contentHtml,
        structuredData:
          Object.keys(structuredData).length > 0 ? structuredData : undefined,
        effectiveDate: effectiveDate || undefined,
        seoTitle: seoTitle.trim() || undefined,
        seoDescription: seoDescription.trim() || undefined,
      });
      toast.success('Draft saved in PostgreSQL.');
      setDirty(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey }),
        queryClient.invalidateQueries({ queryKey: ['admin-cms-overview'] }),
      ]);
      return true;
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to save draft.',
      );
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (title.trim().length < 2) {
      toast.error('Page title is required before publishing.');
      return;
    }
    if (
      !contentHtml.replace(/<[^>]+>/g, '').trim() &&
      Object.values(structuredData).every((v) => !v.trim())
    ) {
      toast.error('Add page content before publishing.');
      return;
    }
    setPublishing(true);
    try {
      if (dirty || !initialInfo.exists) {
        const savedOk = await handleSaveDraft();
        if (!savedOk) return;
      }
      await cmsAdminService.publishPage(category);
      toast.success(`${pageLabel} published and live for users.`);
      setPublishConfirmOpen(false);
      setDirty(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey }),
        queryClient.invalidateQueries({ queryKey: ['admin-cms-overview'] }),
      ]);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to publish.',
      );
    } finally {
      setPublishing(false);
    }
  };

  const handlePreview = async () => {
    if (dirty) {
      const savedOk = await handleSaveDraft();
      if (!savedOk) return;
    }
    try {
      const preview = await cmsAdminService.getPagePreview(category);
      setPreviewData(preview);
      setPreviewOpen(true);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Save a draft first to preview.',
      );
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await cmsAdminService.deletePage(category, deleteTarget);
      toast.success('Content deleted successfully.');
      setDeleteConfirmOpen(false);
      setDirty(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey }),
        queryClient.invalidateQueries({ queryKey: ['admin-cms-overview'] }),
      ]);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to delete.',
      );
    } finally {
      setDeleting(false);
    }
  };

  const insertSectionTemplate = (sectionTitle: string) => {
    const addition = `<h2>${sectionTitle}</h2><p>Enter ${sectionTitle.toLowerCase()} details here...</p>`;
    setContentHtml((prev) => `${prev}${addition}`);
    setDirty(true);
  };

  const info = initialInfo;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6">
        <div className="space-y-1">
          <Link
            href="/admin/content"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Content Management
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {pageLabel}
            </h1>
            {info?.isPublished ? (
              <Badge variant="success">
                <CheckCircle2 className="mr-1 h-3 w-3" />
                Published v{info.page?.publishedVersion ?? 1}
              </Badge>
            ) : info?.exists ? (
              <Badge variant="warning">
                <Clock className="mr-1 h-3 w-3" />
                Draft
              </Badge>
            ) : (
              <Badge variant="info">Not Created</Badge>
            )}
            {info?.hasDraft && info?.isPublished && (
              <Badge variant="warning">Unpublished Draft Changes</Badge>
            )}
          </div>
          <p className="text-sm text-slate-600">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handlePreview}
            disabled={saving || publishing}
          >
            <Eye className="mr-1.5 h-4 w-4" />
            Preview
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => void handleSaveDraft()}
            disabled={saving || publishing}
          >
            <Save className="mr-1.5 h-4 w-4" />
            {saving ? 'Saving...' : 'Save Draft'}
          </Button>
          <Button
            type="button"
            onClick={() => setPublishConfirmOpen(true)}
            disabled={saving || publishing}
          >
            <Send className="mr-1.5 h-4 w-4" />
            Publish
          </Button>
          {info?.exists && (
            <Button
              type="button"
              variant="danger"
              onClick={() => {
                setDeleteTarget(
                  info.isPublished && info.hasDraft ? 'DRAFT' : 'ALL',
                );
                setDeleteConfirmOpen(true);
              }}
            >
              <Trash2 className="mr-1.5 h-4 w-4" />
              Delete
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="space-y-4 p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Page Title *"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setDirty(true);
                }}
                required
              />
              <Input
                label="Content Heading"
                value={heading}
                onChange={(e) => {
                  setHeading(e.target.value);
                  setDirty(true);
                }}
              />
            </div>

            {showEffectiveDate && (
              <div className="max-w-xs">
                <Input
                  label="Effective Date"
                  type="date"
                  value={effectiveDate}
                  onChange={(e) => {
                    setEffectiveDate(e.target.value);
                    setDirty(true);
                  }}
                />
              </div>
            )}

            {category === 'CONTACT_US' && (
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-2">
                <Input
                  label="Organization Name"
                  value={structuredData.organizationName ?? ''}
                  onChange={(e) =>
                    setSdField('organizationName', e.target.value)
                  }
                  placeholder="EducareUs"
                />
                <Input
                  label="Support Email Address"
                  type="email"
                  value={structuredData.supportEmail ?? ''}
                  onChange={(e) => setSdField('supportEmail', e.target.value)}
                  placeholder="support@educareus.in"
                />
                <Input
                  label="Contact Number"
                  value={structuredData.contactNumber ?? ''}
                  onChange={(e) => setSdField('contactNumber', e.target.value)}
                  placeholder="+91 98765 43210"
                />
                <Input
                  label="Alternate Contact Number"
                  value={structuredData.alternateContactNumber ?? ''}
                  onChange={(e) =>
                    setSdField('alternateContactNumber', e.target.value)
                  }
                />
                <Input
                  label="Working Hours"
                  value={structuredData.workingHours ?? ''}
                  onChange={(e) => setSdField('workingHours', e.target.value)}
                  placeholder="Mon–Sat, 9:30 AM – 6:30 PM IST"
                />
                <Input
                  label="Google Maps Link"
                  value={structuredData.googleMapsUrl ?? ''}
                  onChange={(e) => setSdField('googleMapsUrl', e.target.value)}
                  placeholder="https://maps.google.com/..."
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Office Address"
                    value={structuredData.officeAddress ?? ''}
                    onChange={(e) =>
                      setSdField('officeAddress', e.target.value)
                    }
                  />
                </div>
                <Input
                  label="LinkedIn / Social Link"
                  value={structuredData.socialLinkedIn ?? ''}
                  onChange={(e) => setSdField('socialLinkedIn', e.target.value)}
                  placeholder="https://linkedin.com/company/..."
                />
                <Input
                  label="Instagram / X Link"
                  value={structuredData.socialInstagram ?? ''}
                  onChange={(e) =>
                    setSdField('socialInstagram', e.target.value)
                  }
                  placeholder="https://instagram.com/..."
                />
              </div>
            )}

            {category === 'ABOUT_US' && (
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-2">
                <Input
                  label="Vision Statement"
                  value={structuredData.vision ?? ''}
                  onChange={(e) => setSdField('vision', e.target.value)}
                />
                <Input
                  label="Mission Statement"
                  value={structuredData.mission ?? ''}
                  onChange={(e) => setSdField('mission', e.target.value)}
                />
                <Input
                  label="Our Journey Highlight"
                  value={structuredData.journey ?? ''}
                  onChange={(e) => setSdField('journey', e.target.value)}
                />
                <Input
                  label="Core Values"
                  value={structuredData.coreValues ?? ''}
                  onChange={(e) => setSdField('coreValues', e.target.value)}
                />
                <Input
                  label="Services Offered"
                  value={structuredData.servicesOffered ?? ''}
                  onChange={(e) =>
                    setSdField('servicesOffered', e.target.value)
                  }
                />
                <Input
                  label="Why Choose EducareUs"
                  value={structuredData.whyChooseUs ?? ''}
                  onChange={(e) => setSdField('whyChooseUs', e.target.value)}
                />
              </div>
            )}

            {sectionPrompts.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-600">
                  Quick-Insert Section Headings
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {sectionPrompts.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => insertSectionTemplate(sec)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                    >
                      + {sec}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Rich-Text Content
              </label>
              <RichTextEditor
                value={contentHtml}
                onChange={(html) => {
                  setContentHtml(html);
                  setDirty(true);
                }}
              />
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="space-y-4 p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileText className="h-4 w-4 text-indigo-600" />
              SEO &amp; Metadata
            </h2>
            <Input
              label="SEO Meta Title"
              value={seoTitle}
              onChange={(e) => {
                setSeoTitle(e.target.value);
                setDirty(true);
              }}
              placeholder={`${pageLabel} | EducareUs`}
            />
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                SEO Meta Description
              </label>
              <textarea
                rows={3}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                value={seoDescription}
                onChange={(e) => {
                  setSeoDescription(e.target.value);
                  setDirty(true);
                }}
                placeholder="Search engine description (120–160 characters recommended)"
              />
            </div>
          </Card>

          <Card className="space-y-3 p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <History className="h-4 w-4 text-indigo-600" />
              Revision History
            </h2>
            {(info?.revisions ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">No revisions yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {(info?.revisions ?? []).slice(0, 8).map((rev) => (
                  <li
                    key={rev.id}
                    className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800">
                        {rev.action}
                      </span>
                      <span className="text-slate-400">v{rev.versionNumber}</span>
                    </div>
                    <p className="mt-0.5 text-slate-500">
                      {rev.actorName ?? 'Admin'} ·{' '}
                      {new Date(rev.createdAt).toLocaleString('en-IN')}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={publishConfirmOpen}
        onClose={() => setPublishConfirmOpen(false)}
        onConfirm={() => void handlePublish()}
        title={`Publish ${pageLabel}?`}
        description="Publishing will make the latest draft immediately visible to all public users and update SEO metadata."
        confirmLabel={publishing ? 'Publishing...' : 'Confirm Publish'}
        loading={publishing}
      />

      <Modal
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title={`Delete ${pageLabel} Content`}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Choose what to delete for <strong>{pageLabel}</strong>. Published
            content removed here will no longer be visible to public users.
          </p>
          <div className="space-y-2 text-sm">
            {info?.hasDraft && info?.isPublished && (
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="deleteTarget"
                  checked={deleteTarget === 'DRAFT'}
                  onChange={() => setDeleteTarget('DRAFT')}
                />
                Discard unpublished draft only (keep live published version)
              </label>
            )}
            {info?.isPublished && info?.hasDraft && (
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="deleteTarget"
                  checked={deleteTarget === 'PUBLISHED'}
                  onChange={() => setDeleteTarget('PUBLISHED')}
                />
                Remove published version from public (keep draft)
              </label>
            )}
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="deleteTarget"
                checked={deleteTarget === 'ALL'}
                onChange={() => setDeleteTarget('ALL')}
              />
              Soft-delete entire page (archive &amp; unpublish)
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDeleteConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={deleting}
              onClick={() => void handleDelete()}
            >
              {deleting ? 'Deleting...' : 'Confirm Delete'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`Preview: ${previewData?.title ?? pageLabel}`}
        size="lg"
      >
        <div className="space-y-4">
          {previewData?.isDraftPreview && (
            <Badge variant="warning">Admin Draft Preview (Not Public)</Badge>
          )}
          <h2 className="text-2xl font-bold text-slate-900">
            {previewData?.heading ?? previewData?.title}
          </h2>
          {previewData?.effectiveDate && (
            <p className="text-xs text-slate-500">
              Effective Date:{' '}
              {new Date(previewData.effectiveDate).toLocaleDateString('en-IN')}
            </p>
          )}
          {previewData?.structuredData &&
            Object.keys(previewData.structuredData).length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs text-slate-700">
                <p className="font-semibold uppercase tracking-wide text-slate-500">
                  Structured Details
                </p>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Object.entries(previewData.structuredData)
                    .filter(([, v]) => {
                      if (v === null || v === undefined) return false;
                      if (typeof v === 'string') return v.trim().length > 0;
                      if (Array.isArray(v)) return v.length > 0;
                      return true;
                    })
                    .map(([k, v]) => (
                      <div key={k} className="space-y-0.5">
                        <dt className="font-medium text-slate-500 capitalize">
                          {k.replace(/([A-Z])/g, ' $1').trim()}
                        </dt>
                        <dd className="text-slate-900 break-words">
                          {Array.isArray(v)
                            ? v.join(', ')
                            : typeof v === 'object'
                              ? JSON.stringify(v)
                              : String(v)}
                        </dd>
                      </div>
                    ))}
                </dl>
              </div>
            )}
          <div
            className="prose prose-sm sm:prose max-w-none text-slate-700"
            dangerouslySetInnerHTML={{
              __html: previewData?.contentHtml ?? '',
            }}
          />
        </div>
      </Modal>
    </div>
  );
}
