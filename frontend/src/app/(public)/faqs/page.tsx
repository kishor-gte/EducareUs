'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, HelpCircle, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { paginateItems, PaginationBar } from '@/components/ui/pagination';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { cmsPublicService } from '@/services/cms.service';

export default function FaqsPage() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const [page, setPage] = useState(1);

  const faqsQuery = useQuery({
    queryKey: ['public-cms-faqs'],
    queryFn: () => cmsPublicService.listFaqs(),
  });

  const faqs = useMemo(() => faqsQuery.data ?? [], [faqsQuery.data]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    faqs.forEach((f) => set.add(f.category));
    return Array.from(set);
  }, [faqs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faqs.filter((f) => {
      if (selectedCategory && f.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        f.question.toLowerCase().includes(q) ||
        f.answerHtml.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
  }, [faqs, selectedCategory, search]);

  const toggle = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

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
            <span className="font-medium text-slate-800">FAQs</span>
          </nav>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <HelpCircle className="h-4 w-4" />
            Help Centre
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Frequently Asked Questions
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Find answers about registration, college discovery, predictors,
            counselling, and payments.
          </p>
        </div>
      </div>

      <div className="mx-auto mt-6 max-w-4xl space-y-5 px-4 sm:px-6 lg:px-8">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search FAQs..."
            className="pl-9"
          />
        </div>

        {categories.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <Button
              size="sm"
              variant={selectedCategory === '' ? 'primary' : 'secondary'}
              onClick={() => {
                setSelectedCategory('');
                setPage(1);
              }}
            >
              All Categories
            </Button>
            {categories.map((cat) => (
              <Button
                key={cat}
                size="sm"
                variant={selectedCategory === cat ? 'primary' : 'secondary'}
                onClick={() => {
                  setSelectedCategory(cat);
                  setPage(1);
                }}
              >
                {cat}
              </Button>
            ))}
          </div>
        )}

        {faqsQuery.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : faqsQuery.isError ? (
          <ErrorState
            message="Unable to load FAQs."
            onRetry={() => void faqsQuery.refetch()}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No matching FAQs"
            description="No published FAQs match your search criteria."
          />
        ) : (
          <div className="space-y-2.5">
            {paginateItems(filtered, page, 10).items.map((faq) => {
              const isOpen = Boolean(openIds[faq.id]);
              return (
                <Card key={faq.id} className="overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggle(faq.id)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
                  >
                    <div className="space-y-1">
                      <Badge variant="info">{faq.category}</Badge>
                      <p className="text-sm font-semibold text-slate-900">
                        {faq.question}
                      </p>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-4">
                      <div
                        className="prose prose-sm max-w-none text-slate-700"
                        dangerouslySetInnerHTML={{ __html: faq.answerHtml }}
                      />
                    </div>
                  )}
                </Card>
              );
            })}
            <PaginationBar
              className="mt-4"
              {...paginateItems(filtered, page, 10)}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>
    </div>
  );
}
