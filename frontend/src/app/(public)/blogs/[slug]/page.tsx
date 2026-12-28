'use client';

import React, { use, useEffect } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Calendar, ChevronRight, Tag, User } from 'lucide-react';
import { BlogImageCarousel } from '@/components/cms/blog-image-carousel';
import { Badge, Card } from '@/components/ui/card';
import { ErrorState, Skeleton } from '@/components/ui/states';
import { cmsPublicService } from '@/services/cms.service';

export default function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);

  const blogQuery = useQuery({
    queryKey: ['public-cms-blog', slug],
    queryFn: () => cmsPublicService.getBlog(slug),
    retry: false,
  });

  // BUG-054: apply published blog SEO title & description to HTML <head>
  useEffect(() => {
    const p = blogQuery.data;
    if (!p) return;
    const nextTitle = p.seoTitle || p.title;
    if (nextTitle) {
      document.title = nextTitle;
    }
    const nextDesc = p.seoDescription || p.shortDescription;
    if (nextDesc) {
      let meta = document.querySelector<HTMLMetaElement>(
        'meta[name="description"]',
      );
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'description';
        document.head.appendChild(meta);
      }
      meta.content = nextDesc;
    }
  }, [blogQuery.data]);

  if (blogQuery.isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (blogQuery.isError || !blogQuery.data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <Link
          href="/blogs"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Blogs
        </Link>
        <ErrorState
          title="Blog post not found"
          message="This article may have been unpublished or removed."
          onRetry={() => void blogQuery.refetch()}
        />
      </div>
    );
  }

  const post = blogQuery.data;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.seoTitle || post.title,
    description: post.seoDescription || post.shortDescription || '',
    author: {
      '@type': 'Person',
      name: post.authorName || 'EducarrUs Editorial',
    },
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
  };

  return (
    <div className="edu-enhanced edu-page-enter min-h-screen bg-slate-50/60 pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="edu-hero-band">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex items-center gap-1.5 text-xs text-slate-500"
          >
            <Link href="/" className="hover:text-indigo-600">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/blogs" className="hover:text-indigo-600">
              Blogs
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="truncate font-medium text-slate-800">
              {post.title}
            </span>
          </nav>

          {post.category?.name && (
            <Badge variant="info" className="mb-2">
              {post.category.name}
            </Badge>
          )}
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {post.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <User className="h-3.5 w-3.5" />
              {post.authorName ?? 'EducarrUs'}
            </span>
            {post.publishedAt && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {new Date(post.publishedAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto mt-6 max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
        <BlogImageCarousel
          images={
            post.images && post.images.length > 0
              ? post.images
              : post.featuredImageUrl
                ? [post.featuredImageUrl]
                : []
          }
          alt={post.title}
          aspectClass="aspect-[16/9] max-h-[420px]"
          roundedClass="rounded-2xl shadow-xs"
        />

        <Card className="p-6 sm:p-8">
          <div
            className="prose prose-sm sm:prose max-w-none text-slate-700"
            dangerouslySetInnerHTML={{ __html: post.contentHtml }}
          />

          {post.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
              <Tag className="h-3.5 w-3.5 text-slate-400" />
              {post.tags.map((t) => (
                <Badge key={t} variant="info">
                  #{t}
                </Badge>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
