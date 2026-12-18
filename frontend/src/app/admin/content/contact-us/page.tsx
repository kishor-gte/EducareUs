'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Mail, MessageSquare, Phone, Search } from 'lucide-react';
import { toast } from 'sonner';
import { CmsPageEditor } from '@/components/cms/cms-page-editor';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { paginateItems, PaginationBar } from '@/components/ui/pagination';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { ApiClientError } from '@/lib/api-client';
import {
  cmsAdminService,
  type CmsContactEnquiryItem,
  type CmsEnquiryStatus,
} from '@/services/cms.service';

export default function AdminContactUsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<CmsEnquiryStatus | ''>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const enquiriesQuery = useQuery({
    queryKey: ['admin-cms-enquiries', statusFilter, search],
    queryFn: () =>
      cmsAdminService.listEnquiries(
        statusFilter || undefined,
        search.trim() || undefined,
      ),
  });

  const handleStatusChange = async (
    item: CmsContactEnquiryItem,
    nextStatus: CmsEnquiryStatus,
  ) => {
    try {
      await cmsAdminService.updateEnquiryStatus(item.id, {
        status: nextStatus,
      });
      toast.success(`Enquiry marked as ${nextStatus}.`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-cms-enquiries'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-cms-overview'] }),
      ]);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to update enquiry.',
      );
    }
  };

  return (
    <div className="space-y-8">
      <CmsPageEditor
        category="CONTACT_US"
        pageLabel="Contact Us"
        subtitle="Manage organization contact details, office address, working hours, map link, and social media links."
        showEffectiveDate={false}
      />

      <Card className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <MessageSquare className="h-5 w-5 text-indigo-600" />
              Contact Enquiries
            </h2>
            <p className="text-xs text-slate-500">
              View, search, filter, and update status of user-submitted
              enquiries.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, subject..."
                className="pl-9"
              />
            </div>
            {(['', 'NEW', 'IN_PROGRESS', 'RESOLVED'] as const).map((s) => (
              <Button
                key={s || 'ALL'}
                size="sm"
                variant={statusFilter === s ? 'primary' : 'secondary'}
                onClick={() => setStatusFilter(s)}
              >
                {s === ''
                  ? 'All'
                  : s === 'IN_PROGRESS'
                    ? 'In Progress'
                    : s === 'NEW'
                      ? 'New'
                      : 'Resolved'}
              </Button>
            ))}
          </div>
        </div>

        {enquiriesQuery.isLoading ? (
          <Skeleton className="h-40 w-full rounded-xl" />
        ) : enquiriesQuery.isError ? (
          <ErrorState
            message="Unable to load contact enquiries."
            onRetry={() => void enquiriesQuery.refetch()}
          />
        ) : (enquiriesQuery.data ?? []).length === 0 ? (
          <EmptyState
            title="No contact enquiries"
            description="Submitted enquiries from /contact-us will appear here."
          />
        ) : (
          <div className="space-y-3">
            {paginateItems(enquiriesQuery.data ?? [], page, 10).items.map((enq) => (
              <div
                key={enq.id}
                className="rounded-xl border border-slate-200 bg-white p-4 text-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900">
                        {enq.subject}
                      </span>
                      <Badge
                        variant={
                          enq.status === 'RESOLVED'
                            ? 'success'
                            : enq.status === 'IN_PROGRESS'
                              ? 'info'
                              : 'warning'
                        }
                      >
                        {enq.status}
                      </Badge>
                    </div>
                    <p className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">
                        {enq.fullName}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3 w-3" /> {enq.email}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3" /> {enq.mobileNumber}
                      </span>
                      <span>
                        {new Date(enq.createdAt).toLocaleString('en-IN')}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {(['NEW', 'IN_PROGRESS', 'RESOLVED'] as const).map(
                      (st) => (
                        <Button
                          key={st}
                          size="sm"
                          variant={enq.status === st ? 'primary' : 'secondary'}
                          onClick={() => void handleStatusChange(enq, st)}
                        >
                          {st === 'IN_PROGRESS'
                            ? 'In Progress'
                            : st === 'NEW'
                              ? 'New'
                              : 'Resolved'}
                        </Button>
                      ),
                    )}
                  </div>
                </div>
                <p className="mt-2.5 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                  {enq.message}
                </p>
              </div>
            ))}
            <PaginationBar
              {...paginateItems(enquiriesQuery.data ?? [], page, 10)}
              onPageChange={setPage}
            />
          </div>
        )}
      </Card>
    </div>
  );
}
