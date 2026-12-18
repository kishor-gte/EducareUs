import { apiData, getAccessToken } from '@/lib/api-client';
import { getApiBaseUrl } from '@/lib/env';

export type CmsPageCategory =
  | 'TERMS_AND_CONDITIONS'
  | 'PRIVACY_POLICY'
  | 'CONTACT_US'
  | 'REFUND_CANCELLATION_POLICY'
  | 'ABOUT_US';

export type CmsEnquiryStatus = 'NEW' | 'IN_PROGRESS' | 'RESOLVED';

export interface CmsDashboardCategory {
  key: string;
  title: string;
  publicationStatus: 'NOT_CREATED' | 'DRAFT' | 'PUBLISHED';
  hasDraft: boolean;
  isPublished: boolean;
  updatedAt: string | null;
  publishedAt: string | null;
  lastModifiedBy: string | null;
  adminRoute: string;
  publicRoute: string;
  slug: string;
}

export interface CmsRevisionItem {
  id: string;
  entityType: string;
  action: string;
  versionNumber: number;
  title?: string | null;
  actorName?: string | null;
  createdAt: string;
}

export interface CmsAdminPageResponse {
  category: CmsPageCategory;
  slug: string;
  defaultTitle: string;
  exists: boolean;
  hasDraft: boolean;
  isPublished: boolean;
  publicationStatus: 'NOT_CREATED' | 'DRAFT' | 'PUBLISHED';
  page: {
    id: string;
    category: CmsPageCategory;
    slug: string;
    hasDraft: boolean;
    draftTitle?: string | null;
    draftHeading?: string | null;
    draftContentHtml?: string | null;
    draftStructuredData?: Record<string, unknown> | null;
    draftEffectiveDate?: string | null;
    draftSeoTitle?: string | null;
    draftSeoDescription?: string | null;
    isPublished: boolean;
    publishedVersion: number;
    publishedTitle?: string | null;
    publishedHeading?: string | null;
    publishedContentHtml?: string | null;
    publishedStructuredData?: Record<string, unknown> | null;
    publishedEffectiveDate?: string | null;
    publishedSeoTitle?: string | null;
    publishedSeoDescription?: string | null;
    publishedAt?: string | null;
    lastModifiedByName?: string | null;
    updatedAt: string;
  } | null;
  revisions: CmsRevisionItem[];
}

export interface CmsPublicPage {
  id: string;
  category: CmsPageCategory;
  slug: string;
  version: number;
  title: string;
  heading: string;
  contentHtml: string;
  structuredData?: Record<string, unknown> | null;
  effectiveDate?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  publishedAt?: string | null;
  updatedAt: string;
}

export interface CmsBlogCategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  _count?: { draftPosts: number; publishedPosts: number };
}

export interface CmsAdminBlogItem {
  id: string;
  slug: string;
  hasDraft: boolean;
  draftTitle?: string | null;
  draftShortDescription?: string | null;
  draftContentHtml?: string | null;
  draftFeaturedImageUrl?: string | null;
  draftImages?: string[];
  draftAuthorName?: string | null;
  draftCategoryId?: string | null;
  draftTags: string[];
  draftSeoTitle?: string | null;
  draftSeoDescription?: string | null;
  isPublished: boolean;
  publishedVersion: number;
  publishedTitle?: string | null;
  publishedAt?: string | null;
  lastModifiedByName?: string | null;
  updatedAt: string;
  draftCategory?: { id: string; name: string; slug: string } | null;
  publishedCategory?: { id: string; name: string; slug: string } | null;
}

export interface CmsPublicBlogSummary {
  id: string;
  slug: string;
  title: string;
  shortDescription?: string | null;
  featuredImageUrl?: string | null;
  images?: string[];
  authorName?: string | null;
  tags: string[];
  publishedAt?: string | null;
  category?: { id: string; name: string; slug: string } | null;
}

export interface CmsPublicBlogDetail extends CmsPublicBlogSummary {
  contentHtml: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
  updatedAt: string;
}

export interface CmsAdminFaqItem {
  id: string;
  hasDraft: boolean;
  draftQuestion?: string | null;
  draftAnswerHtml?: string | null;
  draftCategory?: string | null;
  draftDisplayOrder: number;
  isPublished: boolean;
  publishedQuestion?: string | null;
  publishedAnswerHtml?: string | null;
  publishedCategory?: string | null;
  publishedDisplayOrder: number;
  publishedAt?: string | null;
  lastModifiedByName?: string | null;
  updatedAt: string;
}

export interface CmsPublicFaqItem {
  id: string;
  question: string;
  answerHtml: string;
  category: string;
  displayOrder: number;
  publishedAt?: string | null;
}

export interface CmsContactEnquiryItem {
  id: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  subject: string;
  message: string;
  status: CmsEnquiryStatus;
  adminNotes?: string | null;
  createdAt: string;
  resolvedAt?: string | null;
}

export function resolveCmsMediaUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('/api/v1/')) return url;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return url;
}

export const cmsAdminService = {
  getOverview() {
    return apiData<{
      categories: CmsDashboardCategory[];
      newEnquiriesCount: number;
    }>('/admin/cms/overview');
  },

  getPage(category: CmsPageCategory) {
    return apiData<CmsAdminPageResponse>(`/admin/cms/pages/${category}`);
  },

  savePageDraft(
    category: CmsPageCategory,
    payload: {
      title: string;
      heading?: string;
      contentHtml?: string;
      structuredData?: Record<string, unknown>;
      effectiveDate?: string;
      seoTitle?: string;
      seoDescription?: string;
    },
  ) {
    return apiData<Record<string, unknown>>(
      `/admin/cms/pages/${category}/draft`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },

  publishPage(category: CmsPageCategory) {
    return apiData<Record<string, unknown>>(
      `/admin/cms/pages/${category}/publish`,
      { method: 'POST' },
    );
  },

  getPagePreview(category: CmsPageCategory) {
    return apiData<CmsPublicPage & { isDraftPreview: boolean }>(
      `/admin/cms/pages/${category}/preview`,
    );
  },

  deletePage(
    category: CmsPageCategory,
    target: 'DRAFT' | 'PUBLISHED' | 'ALL' = 'ALL',
  ) {
    return apiData<Record<string, unknown>>(`/admin/cms/pages/${category}`, {
      method: 'DELETE',
      body: JSON.stringify({ target }),
    });
  },

  listBlogCategories() {
    return apiData<CmsBlogCategoryItem[]>('/admin/cms/blog-categories');
  },

  createBlogCategory(payload: { name: string; description?: string }) {
    return apiData<CmsBlogCategoryItem>('/admin/cms/blog-categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  listBlogs(status?: string) {
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    return apiData<CmsAdminBlogItem[]>(`/admin/cms/blogs${qs}`);
  },

  getBlog(id: string) {
    return apiData<CmsAdminBlogItem & { revisions: CmsRevisionItem[] }>(
      `/admin/cms/blogs/${id}`,
    );
  },

  saveBlogDraft(payload: {
    id?: string;
    title: string;
    slug?: string;
    shortDescription?: string;
    contentHtml: string;
    featuredImageUrl?: string;
    featuredImageUrls?: string[];
    authorName?: string;
    categoryId?: string;
    tags?: string[];
    seoTitle?: string;
    seoDescription?: string;
  }) {
    return apiData<CmsAdminBlogItem>('/admin/cms/blogs/draft', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  publishBlog(id: string) {
    return apiData<CmsAdminBlogItem>(`/admin/cms/blogs/${id}/publish`, {
      method: 'POST',
    });
  },

  unpublishBlog(id: string) {
    return apiData<CmsAdminBlogItem>(`/admin/cms/blogs/${id}/unpublish`, {
      method: 'POST',
    });
  },

  deleteBlog(id: string) {
    return apiData<{ deleted: boolean; id: string }>(`/admin/cms/blogs/${id}`, {
      method: 'DELETE',
    });
  },

  listFaqs() {
    return apiData<CmsAdminFaqItem[]>('/admin/cms/faqs');
  },

  saveFaqDraft(payload: {
    id?: string;
    question: string;
    answerHtml: string;
    category: string;
    displayOrder?: number;
  }) {
    return apiData<CmsAdminFaqItem>('/admin/cms/faqs/draft', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  publishFaq(id: string) {
    return apiData<CmsAdminFaqItem>(`/admin/cms/faqs/${id}/publish`, {
      method: 'POST',
    });
  },

  reorderFaqs(orderedIds: string[]) {
    return apiData<{ reordered: boolean }>('/admin/cms/faqs/reorder', {
      method: 'POST',
      body: JSON.stringify({ orderedIds }),
    });
  },

  deleteFaq(id: string) {
    return apiData<{ deleted: boolean; id: string }>(`/admin/cms/faqs/${id}`, {
      method: 'DELETE',
    });
  },

  listEnquiries(status?: CmsEnquiryStatus, search?: string) {
    const sp = new URLSearchParams();
    if (status) sp.set('status', status);
    if (search) sp.set('search', search);
    const qs = sp.toString();
    return apiData<CmsContactEnquiryItem[]>(
      `/admin/cms/enquiries${qs ? `?${qs}` : ''}`,
    );
  },

  updateEnquiryStatus(
    id: string,
    payload: { status: CmsEnquiryStatus; adminNotes?: string },
  ) {
    return apiData<CmsContactEnquiryItem>(`/admin/cms/enquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async uploadMedia(file: File): Promise<{ id: string; publicUrl: string }> {
    const formData = new FormData();
    formData.append('file', file);
    const token = getAccessToken();
    const res = await fetch(`${getApiBaseUrl()}/admin/cms/media/upload`, {
      method: 'POST',
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });
    const json = await res.json();
    if (!res.ok || !json?.success) {
      throw new Error(json?.message || 'Image upload failed');
    }
    return json.data;
  },
};

export const cmsPublicService = {
  getPage(slug: string) {
    return apiData<CmsPublicPage>(
      `/public/cms/pages/${encodeURIComponent(slug)}`,
    );
  },

  listBlogs(params?: { category?: string; search?: string }) {
    const sp = new URLSearchParams();
    if (params?.category) sp.set('category', params.category);
    if (params?.search) sp.set('search', params.search);
    const qs = sp.toString();
    return apiData<{
      posts: CmsPublicBlogSummary[];
      categories: CmsBlogCategoryItem[];
    }>(`/public/cms/blogs${qs ? `?${qs}` : ''}`);
  },

  getBlog(slug: string) {
    return apiData<CmsPublicBlogDetail>(
      `/public/cms/blogs/${encodeURIComponent(slug)}`,
    );
  },

  listFaqs(params?: { category?: string; search?: string }) {
    const sp = new URLSearchParams();
    if (params?.category) sp.set('category', params.category);
    if (params?.search) sp.set('search', params.search);
    const qs = sp.toString();
    return apiData<CmsPublicFaqItem[]>(
      `/public/cms/faqs${qs ? `?${qs}` : ''}`,
    );
  },

  submitContactEnquiry(payload: {
    fullName: string;
    email: string;
    mobileNumber: string;
    subject: string;
    message: string;
    website?: string;
  }) {
    return apiData<{ submitted: boolean; enquiryId?: string }>(
      '/public/cms/contact-enquiries',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },
};
