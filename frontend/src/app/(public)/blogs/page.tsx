'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Calendar, ChevronRight, Newspaper, Search, User } from 'lucide-react';
import { BlogImageCarousel } from '@/components/cms/blog-image-carousel';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { paginateItems, PaginationBar } from '@/components/ui/pagination';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { cmsPublicService } from '@/services/cms.service';

export default function BlogsListPage() {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const blogsQuery = useQuery({
    queryKey: ['public-cms-blogs', selectedCategory, search],
    queryFn: () =>
      cmsPublicService.listBlogs({
        category: selectedCategory || undefined,
        search: search.trim() || undefined,
      }),
  });

  const posts = blogsQuery.data?.posts ?? [];
  const categories = blogsQuery.data?.categories ?? [];

  return (
    <div className="edu-enhanced edu-page-enter min-h-screen bg-slate-50/60 pb-16">
      <div className="edu-hero-band">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-3 flex items-center gap-1.5 text-xs text-slate-500"
          >
            <Link href="/" className="hover:text-indigo-600">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-slate-800">Blogs</span>
          </nav>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <Newspaper className="h-4 w-4" />
            Insights &amp; Guides
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            EducareUs Blogs
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Articles on Indian admissions, entrance examinations, career
            pathways, and counselling.
          </p>
        </div>
      </div>

      <div className="mx-auto mt-6 max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <Button
              size="sm"
              variant={selectedCategory === '' ? 'primary' : 'secondary'}
              onClick={() => {
                setSelectedCategory('');
                setPage(1);
              }}
            >
              All
            </Button>
            {categories.map((cat) => (
              <Button
                key={cat.id}
                size="sm"
                variant={
                  selectedCategory === cat.slug ? 'primary' : 'secondary'
                }
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setPage(1);
                }}
              >
                {cat.name}
              </Button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search articles..."
              className="pl-9"
            />
          </div>
        </div>

        {blogsQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-72 rounded-2xl" />
            ))}
          </div>
        ) : blogsQuery.isError ? (
          <ErrorState
            message="Unable to load blog posts."
            onRetry={() => void blogsQuery.refetch()}
          />
        ) : posts.length === 0 ? (
          <EmptyState
            title="No published blogs yet"
            description="Published articles will appear here as soon as they are released."
          />
        ) : (
          <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {paginateItems(posts, page, 9).items.map((post) => (
              <Link
                key={post.id}
                href={`/blogs/${post.slug}`}
                className="group block h-full"
              >
                <Card
                  interactive
                  className="flex h-full flex-col justify-between overflow-hidden"
                >
                  <div>
                    <BlogImageCarousel
                      images={
                        post.images && post.images.length > 0
                          ? post.images
                          : post.featuredImageUrl
                            ? [post.featuredImageUrl]
                            : []
                      }
                      alt={post.title}
                    />
                    <div className="space-y-2 p-5">
                      {post.category?.name && (
                        <Badge variant="info">{post.category.name}</Badge>
                      )}
                      <h2 className="text-base font-bold text-slate-900 group-hover:text-indigo-700">
                        {post.title}
                      </h2>
                      {post.shortDescription && (
                        <p className="line-clamp-3 text-xs text-slate-600">
                          {post.shortDescription}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <User className="h-3.5 w-3.5" />
                      {post.authorName ?? 'EducareUs'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-indigo-600">
                      {post.publishedAt && (
                        <span className="inline-flex items-center gap-1 font-normal text-slate-500 mr-2">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {new Date(post.publishedAt).toLocaleDateString(
                            'en-IN',
                            {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            },
                          )}
                        </span>
                      )}
                      Read <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
          <PaginationBar
            className="mt-6"
            {...paginateItems(posts, page, 9)}
            onPageChange={setPage}
          />
          </>
        )}
      </div>
    </div>
  );
}
