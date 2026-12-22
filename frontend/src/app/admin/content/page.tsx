'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  Edit2,
  ExternalLink,
  Eye,
  FileText,
  Layers,
  MessageSquare,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { ConfirmDialog, Modal } from '@/components/ui/modal';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  cmsAdminService,
  type CmsDashboardCategory,
  type CmsPageCategory,
} from '@/services/cms.service';

export default function AdminContentDashboardPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<
    'ALL' | 'PUBLISHED' | 'DRAFT' | 'NOT_CREATED'
  >('ALL');
  const [deleteTarget, setDeleteTarget] =
    useState<CmsDashboardCategory | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [previewModal, setPreviewModal] = useState<{
    title: string;
    contentHtml: string;
    isDraftPreview: boolean;
    structuredData?: Record<string, unknown> | null;
  } | null>(null);

  const overviewQuery = useQuery({
    queryKey: ['admin-cms-overview'],
    queryFn: () => cmsAdminService.getOverview(),
  });

  const categories = useMemo(() => {
    const all = overviewQuery.data?.categories ?? [];
    if (filter === 'ALL') return all;
    return all.filter((c) => c.publicationStatus === filter);
  }, [overviewQuery.data, filter]);

  const handlePreview = async (cat: CmsDashboardCategory) => {
    if (cat.key === 'BLOGS' || cat.key === 'FAQS') {
      window.open(cat.publicRoute, '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      const data = await cmsAdminService.getPagePreview(
        cat.key as CmsPageCategory,
      );
      setPreviewModal({
        title: data.title,
        contentHtml: data.contentHtml,
        isDraftPreview: data.isDraftPreview,
        structuredData: (data.structuredData ?? null) as Record<
          string,
          unknown
        > | null,
      });
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'No content saved yet to preview.',
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.key === 'BLOGS' || deleteTarget.key === 'FAQS') {
      toast.info('Manage individual items inside the dedicated section.');
      setDeleteTarget(null);
      return;
    }
    setDeleting(true);
    try {
      await cmsAdminService.deletePage(
        deleteTarget.key as CmsPageCategory,
        'ALL',
      );
      toast.success(`${deleteTarget.title} deleted.`);
      setDeleteTarget(null);
      await queryClient.invalidateQueries({ queryKey: ['admin-cms-overview'] });
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Delete failed.',
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6">
        <div>
          <h1 className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Layers className="h-4.5 w-4.5" />
            </span>
            Content Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage all 7 public information pages, blogs, FAQs, and contact
            enquiries with draft/published version control.
          </p>
        </div>

        <Link href="/admin/content/contact-us">
          <Button variant="secondary">
            <MessageSquare className="mr-1.5 h-4 w-4" />
            Enquiries ({overviewQuery.data?.newEnquiriesCount ?? 0} New)
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['ALL', 'PUBLISHED', 'DRAFT', 'NOT_CREATED'] as const).map((f) => (
          <Button
            key={f}
            size="sm"
            variant={filter === f ? 'primary' : 'secondary'}
            onClick={() => setFilter(f)}
          >
            {f === 'ALL'
              ? 'All Categories'
              : f === 'NOT_CREATED'
                ? 'Not Created'
                : f === 'PUBLISHED'
                  ? 'Published'
                  : 'Draft'}
          </Button>
        ))}
      </div>

      {overviewQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-2xl" />
          ))}
        </div>
      ) : overviewQuery.isError ? (
        <ErrorState
          message="Unable to load CMS dashboard."
          onRetry={() => void overviewQuery.refetch()}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {categories.map((cat) => (
            <Card
              key={cat.key}
              className="flex flex-col justify-between gap-4 p-5"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-indigo-600" />
                    <h2 className="text-base font-bold text-slate-900">
                      {cat.title}
                    </h2>
                  </div>
                  {cat.publicationStatus === 'PUBLISHED' ? (
                    <Badge variant="success">
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                      Published
                    </Badge>
                  ) : cat.publicationStatus === 'DRAFT' ? (
                    <Badge variant="warning">
                      <Clock className="mr-1 h-3 w-3" />
                      Draft
                    </Badge>
                  ) : (
                    <Badge variant="info">Not Created</Badge>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-500">
                  <div>
                    <span className="font-medium text-slate-700">
                      Last Updated:
                    </span>{' '}
                    {cat.updatedAt
                      ? new Date(cat.updatedAt).toLocaleDateString('en-IN')
                      : '—'}
                  </div>
                  <div>
                    <span className="font-medium text-slate-700">
                      Published:
                    </span>{' '}
                    {cat.publishedAt
                      ? new Date(cat.publishedAt).toLocaleDateString('en-IN')
                      : '—'}
                  </div>
                  <div className="col-span-2">
                    <span className="font-medium text-slate-700">
                      Last Modified By:
                    </span>{' '}
                    {cat.lastModifiedBy ?? '—'}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2">
                  <Link href={cat.adminRoute}>
                    <Button size="sm">
                      <Edit2 className="mr-1.5 h-3.5 w-3.5" />
                      Edit
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void handlePreview(cat)}
                  >
                    <Eye className="mr-1.5 h-3.5 w-3.5" />
                    Preview
                  </Button>
                  {cat.key !== 'BLOGS' &&
                    cat.key !== 'FAQS' &&
                    cat.publicationStatus !== 'NOT_CREATED' && (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setDeleteTarget(cat)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                </div>
                {cat.isPublished && (
                  <Link
                    href={cat.publicRoute}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                  >
                    Live <ExternalLink className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title={`Delete ${deleteTarget?.title ?? ''}?`}
        description="This will soft-delete the content and remove it from public visibility."
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        danger
        loading={deleting}
      />

      <Modal
        open={Boolean(previewModal)}
        onClose={() => setPreviewModal(null)}
        title={`Preview: ${previewModal?.title ?? ''}`}
        size="lg"
      >
        <div className="space-y-3">
          {previewModal?.isDraftPreview && (
            <Badge variant="warning">Admin Draft Preview</Badge>
          )}
          {previewModal?.structuredData &&
            Object.keys(previewModal.structuredData).length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs text-slate-700">
                <p className="font-semibold uppercase tracking-wide text-slate-500">
                  Structured Details
                </p>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Object.entries(previewModal.structuredData)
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
              __html: previewModal?.contentHtml ?? '',
            }}
          />
        </div>
      </Modal>
    </div>
  );
}
