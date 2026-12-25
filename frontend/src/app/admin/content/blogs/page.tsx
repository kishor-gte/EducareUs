'use client';

import React, { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  Edit2,
  Eye,
  ImagePlus,
  Newspaper,
  Plus,
  Save,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { BlogImageCarousel } from '@/components/cms/blog-image-carousel';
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
  resolveCmsMediaUrl,
  type CmsAdminBlogItem,
} from '@/services/cms.service';

export default function AdminBlogsPage() {
  const queryClient = useQueryClient();
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<CmsAdminBlogItem | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [contentHtml, setContentHtml] = useState('');
  const [featuredImages, setFeaturedImages] = useState<string[]>([]);
  const [authorName, setAuthorName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  const [publishTarget, setPublishTarget] = useState<CmsAdminBlogItem | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<CmsAdminBlogItem | null>(
    null,
  );
  const [previewBlog, setPreviewBlog] = useState<CmsAdminBlogItem | null>(null);

  const blogsQuery = useQuery({
    queryKey: ['admin-cms-blogs', statusFilter],
    queryFn: () => cmsAdminService.listBlogs(statusFilter || undefined),
  });

  const categoriesQuery = useQuery({
    queryKey: ['admin-cms-blog-categories'],
    queryFn: () => cmsAdminService.listBlogCategories(),
  });

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-cms-blogs'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-cms-blog-categories'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-cms-overview'] }),
    ]);
  };

  const openNewBlog = () => {
    setEditing(null);
    setTitle('');
    setShortDescription('');
    setContentHtml('');
    setFeaturedImages([]);
    setAuthorName('');
    setCategoryId(categoriesQuery.data?.[0]?.id ?? '');
    setTagsInput('');
    setSeoTitle('');
    setSeoDescription('');
    setEditorOpen(true);
  };

  const openEditBlog = (post: CmsAdminBlogItem) => {
    setEditing(post);
    setTitle(post.draftTitle ?? post.publishedTitle ?? '');
    setShortDescription(post.draftShortDescription ?? '');
    setContentHtml(post.draftContentHtml ?? '');
    const initialImgs =
      post.draftImages && post.draftImages.length > 0
        ? post.draftImages
        : post.draftFeaturedImageUrl
          ? [post.draftFeaturedImageUrl]
          : [];
    setFeaturedImages(initialImgs);
    setAuthorName(post.draftAuthorName ?? '');
    setCategoryId(post.draftCategoryId ?? '');
    setTagsInput((post.draftTags ?? []).join(', '));
    setSeoTitle(post.draftSeoTitle ?? '');
    setSeoDescription(post.draftSeoDescription ?? '');
    setEditorOpen(true);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setUploadingCover(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const uploaded = await cmsAdminService.uploadMedia(file);
        uploadedUrls.push(uploaded.publicUrl);
      }
      setFeaturedImages((prev) => [...prev, ...uploadedUrls].slice(0, 12));
      toast.success(
        uploadedUrls.length > 1
          ? `${uploadedUrls.length} images uploaded.`
          : 'Image uploaded.',
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingCover(false);
      if (coverInputRef.current) coverInputRef.current.value = '';
    }
  };

  const removeImage = (idx: number) => {
    setFeaturedImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= featuredImages.length) return;
    setFeaturedImages((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleSaveDraft = async (): Promise<CmsAdminBlogItem | null> => {
    if (title.trim().length < 3) {
      toast.error('Blog title must be at least 3 characters.');
      return null;
    }
    if (contentHtml.replace(/<[^>]+>/g, '').trim().length < 10) {
      toast.error('Blog content must be at least 10 characters.');
      return null;
    }
    setSaving(true);
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const saved = await cmsAdminService.saveBlogDraft({
        id: editing?.id,
        title: title.trim(),
        shortDescription: shortDescription.trim() || undefined,
        contentHtml,
        featuredImageUrl: featuredImages[0] ?? undefined,
        featuredImageUrls: featuredImages,
        authorName: authorName.trim() || undefined,
        categoryId: categoryId || undefined,
        tags,
        seoTitle: seoTitle.trim() || undefined,
        seoDescription: seoDescription.trim() || undefined,
      });
      setEditing(saved);
      toast.success('Blog draft saved.');
      await refreshAll();
      return saved;
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Failed to save draft.',
      );
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async (target: CmsAdminBlogItem) => {
    try {
      await cmsAdminService.publishBlog(target.id);
      toast.success('Blog published and live on /blogs.');
      setPublishTarget(null);
      setEditorOpen(false);
      await refreshAll();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Publish failed.',
      );
    }
  };

  const handleUnpublish = async (target: CmsAdminBlogItem) => {
    try {
      await cmsAdminService.unpublishBlog(target.id);
      toast.success('Blog unpublished.');
      await refreshAll();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Unpublish failed.',
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await cmsAdminService.deleteBlog(deleteTarget.id);
      toast.success('Blog deleted.');
      setDeleteTarget(null);
      await refreshAll();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Delete failed.',
      );
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newCatName.trim().length < 2) {
      toast.error('Category name must be at least 2 characters.');
      return;
    }
    try {
      const cat = await cmsAdminService.createBlogCategory({
        name: newCatName.trim(),
        description: newCatDesc.trim() || undefined,
      });
      toast.success('Category created.');
      setCategoryId(cat.id);
      setNewCatName('');
      setNewCatDesc('');
      setCatModalOpen(false);
      await refreshAll();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : 'Category failed.',
      );
    }
  };

  const posts = blogsQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6">
        <div>
          <h1 className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Newspaper className="h-4.5 w-4.5" />
            </span>
            Blogs Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, edit, preview, publish, unpublish, and organize blog posts.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setCatModalOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            New Category
          </Button>
          <Button onClick={openNewBlog}>
            <Plus className="mr-1.5 h-4 w-4" />
            New Blog Post
          </Button>
        </div>
      </div>

      <div className="flex gap-2">
        {(['', 'PUBLISHED', 'DRAFT'] as const).map((st) => (
          <Button
            key={st || 'ALL'}
            size="sm"
            variant={statusFilter === st ? 'primary' : 'secondary'}
            onClick={() => setStatusFilter(st)}
          >
            {st === '' ? 'All Posts' : st === 'PUBLISHED' ? 'Published' : 'Drafts'}
          </Button>
        ))}
      </div>

      {blogsQuery.isLoading ? (
        <Skeleton className="h-48 w-full rounded-2xl" />
      ) : blogsQuery.isError ? (
        <ErrorState
          message="Unable to load blogs."
          onRetry={() => void blogsQuery.refetch()}
        />
      ) : posts.length === 0 ? (
        <EmptyState
          title="No blog posts yet"
          description="Create your first blog post to publish articles on /blogs."
        />
      ) : (
        <>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {paginateItems(posts, page, 10).items.map((post) => (
            <Card
              key={post.id}
              className="flex flex-col justify-between gap-4 p-5"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {post.isPublished ? (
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
                    {post.hasDraft && post.isPublished && (
                      <Badge variant="warning">Draft Changes</Badge>
                    )}
                    {post.draftCategory?.name && (
                      <Badge variant="info">{post.draftCategory.name}</Badge>
                    )}
                  </div>
                  <span className="text-xs text-slate-400">/{post.slug}</span>
                </div>
                <h2 className="text-base font-bold text-slate-900">
                  {post.draftTitle ?? post.publishedTitle}
                </h2>
                {post.draftShortDescription && (
                  <p className="line-clamp-2 text-xs text-slate-600">
                    {post.draftShortDescription}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" onClick={() => openEditBlog(post)}>
                    <Edit2 className="mr-1 h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setPreviewBlog(post)}
                  >
                    <Eye className="mr-1 h-3.5 w-3.5" />
                    Preview
                  </Button>
                  {!post.isPublished || post.hasDraft ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setPublishTarget(post)}
                    >
                      <Send className="mr-1 h-3.5 w-3.5" />
                      Publish
                    </Button>
                  ) : null}
                  {post.isPublished && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void handleUnpublish(post)}
                    >
                      Unpublish
                    </Button>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => setDeleteTarget(post)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
        <PaginationBar
          {...paginateItems(posts, page, 10)}
          onPageChange={setPage}
        />
        </>
      )}

      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editing ? 'Edit Blog Post' : 'New Blog Post'}
        size="xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Blog Title *"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <Input
              label="Author Name"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="EducarrUs Editorial"
            />
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Category
              </label>
              <select
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                <option value="">Uncategorized</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Tags (comma-separated)"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="admissions, neet, counselling"
            />
          </div>

          <Input
            label="Short Description"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="Brief summary shown on the blog listing page"
          />

          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-700">
                  Blog Gallery Images (Auto-scrolls every 5s on public page)
                </p>
                <p className="text-[11px] text-slate-500">
                  Select one or multiple images (PNG, JPEG, WebP, GIF, max 5 MB each).
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={uploadingCover}
                onClick={() => coverInputRef.current?.click()}
              >
                <ImagePlus className="mr-1.5 h-4 w-4" />
                {uploadingCover ? 'Uploading...' : 'Add Photos'}
              </Button>
              <input
                ref={coverInputRef}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={handleCoverUpload}
              />
            </div>

            {featuredImages.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {featuredImages.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveCmsMediaUrl(imgUrl)}
                      alt={`Blog photo ${idx + 1}`}
                      className="aspect-[16/10] w-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute left-1.5 top-1.5 rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        Cover
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      aria-label="Remove image"
                      className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/70 text-white hover:bg-rose-600 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                    {featuredImages.length > 1 && (
                      <div className="flex justify-between border-t border-slate-100 px-2 py-1 text-[10px] text-slate-500">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveImage(idx, -1)}
                          className="hover:text-indigo-600 disabled:opacity-30 cursor-pointer"
                        >
                          ← Left
                        </button>
                        <button
                          type="button"
                          disabled={idx === featuredImages.length - 1}
                          onClick={() => moveImage(idx, 1)}
                          className="hover:text-indigo-600 disabled:opacity-30 cursor-pointer"
                        >
                          Right →
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Blog Content *
            </label>
            <RichTextEditor value={contentHtml} onChange={setContentHtml} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="SEO Title"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
            />
            <Input
              label="SEO Description"
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setEditorOpen(false)}
            >
              Close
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
                if (saved) setPublishTarget(saved);
              }}
            >
              <Send className="mr-1.5 h-4 w-4" />
              Save &amp; Publish
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title="New Blog Category"
      >
        <form onSubmit={handleCreateCategory} className="space-y-4">
          <Input
            label="Category Name *"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            required
          />
          <Input
            label="Description"
            value={newCatDesc}
            onChange={(e) => setNewCatDesc(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCatModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Create Category</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(publishTarget)}
        onClose={() => setPublishTarget(null)}
        onConfirm={() => publishTarget && void handlePublish(publishTarget)}
        title="Publish Blog Post?"
        description={`"${publishTarget?.draftTitle ?? publishTarget?.publishedTitle ?? ''}" will become publicly visible at /blogs/${publishTarget?.slug ?? ''}.`}
        confirmLabel="Confirm Publish"
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title="Delete Blog Post?"
        description={`"${deleteTarget?.draftTitle ?? deleteTarget?.publishedTitle ?? ''}" will be soft-deleted and removed from public visibility.`}
        confirmLabel="Delete"
        danger
      />

      <Modal
        open={Boolean(previewBlog)}
        onClose={() => setPreviewBlog(null)}
        title={`Preview: ${previewBlog?.draftTitle ?? previewBlog?.publishedTitle ?? ''}`}
        size="lg"
      >
        {previewBlog && (
          <div className="space-y-4">
            <BlogImageCarousel
              images={
                previewBlog.draftImages && previewBlog.draftImages.length > 0
                  ? previewBlog.draftImages
                  : previewBlog.draftFeaturedImageUrl
                    ? [previewBlog.draftFeaturedImageUrl]
                    : []
              }
              alt={previewBlog.draftTitle ?? 'Blog cover'}
              roundedClass="rounded-xl"
            />
            <h2 className="text-2xl font-bold text-slate-900">
              {previewBlog.draftTitle ?? previewBlog.publishedTitle}
            </h2>
            <p className="text-xs text-slate-500">
              By {previewBlog.draftAuthorName ?? 'EducarrUs'}
            </p>
            <div
              className="prose prose-sm sm:prose max-w-none text-slate-700"
              dangerouslySetInnerHTML={{
                __html: previewBlog.draftContentHtml ?? '',
              }}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
