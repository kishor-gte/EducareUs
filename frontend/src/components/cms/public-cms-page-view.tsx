'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Calendar, ChevronRight, FileText } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/states';
import { cmsPublicService } from '@/services/cms.service';

export function PublicCmsPageView({
  slug,
  fallbackTitle,
  extraContent,
}: {
  slug: string;
  fallbackTitle: string;
  extraContent?: (structuredData?: Record<string, unknown> | null) => React.ReactNode;
}) {
  const pageQuery = useQuery({
    queryKey: ['public-cms-page', slug],
    queryFn: () => cmsPublicService.getPage(slug),
    retry: false,
  });

  // BUG-053: apply published SEO title & description to HTML <head>
  React.useEffect(() => {
    const p = pageQuery.data;
    if (!p) return;
    const nextTitle = p.seoTitle || p.title || fallbackTitle;
    if (nextTitle) {
      document.title = nextTitle;
    }
    if (p.seoDescription) {
      let meta = document.querySelector<HTMLMetaElement>(
        'meta[name="description"]',
      );
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'description';
        document.head.appendChild(meta);
      }
      meta.content = p.seoDescription;
    }
  }, [pageQuery.data, fallbackTitle]);

  if (pageQuery.isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (pageQuery.isError || !pageQuery.data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <Card className="p-8 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <FileText className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">{fallbackTitle}</h1>
          <p className="text-sm text-slate-600">
            This page is currently unavailable or has not been published yet.
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="text-sm font-semibold text-indigo-600 hover:underline"
            >
              Return to Home
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const page = pageQuery.data;
  const sd = (page.structuredData ?? {}) as Record<string, unknown>;

  return (
    <div className="edu-enhanced edu-page-enter min-h-screen bg-slate-50/60 pb-16">
      <div className="edu-hero-band">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-3 flex items-center gap-1.5 text-xs text-slate-500"
          >
            <Link href="/" className="hover:text-indigo-600">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-slate-800">{page.title}</span>
          </nav>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {page.heading || page.title}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500">
            {page.effectiveDate && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Effective:{' '}
                {new Date(page.effectiveDate).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            )}
            {page.publishedAt && (
              <span>
                Last Published:{' '}
                {new Date(page.publishedAt).toLocaleDateString('en-IN', {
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
        {extraContent?.(sd)}

        {page.contentHtml && (
          <Card className="p-6 sm:p-8">
            <div
              className="prose prose-sm sm:prose max-w-none text-slate-700"
              dangerouslySetInnerHTML={{ __html: page.contentHtml }}
            />
          </Card>
        )}
      </div>
    </div>
  );
}
