'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Eye, GitCompare, MessageSquare, RefreshCw, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states';
import { useAuth } from '@/providers/auth-provider';
import {
  type ComparisonContextParams,
  type ComparisonMode,
  comparisonService,
} from '@/services/comparison.service';
import { counselorService } from '@/services/counselor.service';

export default function CounselorDashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const isCounselorReady = !authLoading && Boolean(user && user.role === 'COUNSELOR');

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleCode, setRoleCode] = useState('');
  const [accountStatus, setAccountStatus] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedComparison, setSelectedComparison] = useState<{
    id: string;
    name: string;
    mode: ComparisonMode;
    entityIds: string[];
    context?: Record<string, unknown>;
  } | null>(null);

  const comparisonDetailQuery = useQuery({
    queryKey: [
      'counselor-saved-comparison-detail',
      selectedComparison?.id,
      selectedComparison?.mode,
      selectedComparison?.entityIds,
    ],
    queryFn: () => {
      const ctx = (selectedComparison?.context ?? {}) as ComparisonContextParams;
      return comparisonService.comparePublic({
        mode: selectedComparison!.mode,
        entityIds: selectedComparison!.entityIds,
        academicSessionId: ctx.academicSessionId || undefined,
        programmeId: ctx.programmeId || undefined,
        examinationId: ctx.examinationId || undefined,
        quotaId: ctx.quotaId || undefined,
        reservationCategoryId: ctx.reservationCategoryId || undefined,
        counsellingRoundId: ctx.counsellingRoundId || undefined,
        feePeriod: ctx.feePeriod || 'ALL',
      });
    },
    enabled: Boolean(
      selectedComparison && selectedComparison.entityIds.length >= 2,
    ),
  });

  const usersQuery = useQuery({
    queryKey: ['counselor-users', page, search, roleCode, accountStatus],
    queryFn: () =>
      counselorService.listUsers({
        page,
        limit: 20,
        search: search.trim() || undefined,
        roleCode: roleCode || undefined,
        accountStatus: accountStatus || undefined,
      }),
    enabled: isCounselorReady,
  });

  const detailQuery = useQuery({
    queryKey: ['counselor-user-detail', selectedUserId],
    queryFn: () => counselorService.getUserDetail(selectedUserId!),
    enabled: isCounselorReady && Boolean(selectedUserId),
  });

  const rows = usersQuery.data?.data ?? [];
  const meta = usersQuery.data?.meta;

  return (
    <div className="space-y-5 max-w-7xl">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/50 p-5 sm:p-6 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--color-text)]">
            Assigned Students (Read-Only)
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
            Signed in as{' '}
            <span className="font-semibold text-[var(--color-text)]">
              {user?.profile?.fullName || user?.email || 'Counselor'}
            </span>
            . Only students matched to you are shown here. Editing or deleting
            accounts is restricted.
          </p>
        </div>
        <Badge variant="primary">VIEW ONLY</Badge>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
          <div className="md:col-span-2">
            <label className="block text-[13px] font-medium text-[var(--color-text)] mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-2.5 text-[var(--color-text-muted)]" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Name, email, or phone number..."
                className="edu-input w-full h-10 pl-9 pr-3 text-sm bg-white border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)]"
              />
            </div>
          </div>

          <Select
            label="Role"
            value={roleCode}
            onChange={(e) => {
              setRoleCode(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Roles</option>
            <option value="STUDENT">Student</option>
            <option value="COUNSELOR">Counselor</option>
            <option value="ADMIN">Admin</option>
          </Select>

          <Select
            label="Status"
            value={accountStatus}
            onChange={(e) => {
              setAccountStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING_VERIFICATION">Pending Verification</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="DEACTIVATED">Deactivated</option>
          </Select>

          <div className="flex justify-end">
            <Button
              variant="outline"
              className="w-full md:w-auto"
              onClick={() => void usersQuery.refetch()}
              loading={usersQuery.isFetching}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
          </div>
        </div>
      </Card>

      {/* Users Table */}
      <Card className="overflow-hidden">
        {usersQuery.isLoading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : usersQuery.isError ? (
          <div className="p-5">
            <ErrorState
              message="Failed to fetch users."
              onRetry={() => void usersQuery.refetch()}
            />
          </div>
        ) : rows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No users found"
              description="Try adjusting your search or filter criteria."
            />
          </div>
        ) : (
          <>
            {/* Mobile Card View */}
            <div className="md:hidden divide-y divide-[var(--color-border)]">
              {rows.map((item) => (
                <div key={item.userId} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--color-text)] truncate">
                        {item.fullName || 'Unnamed User'}
                      </p>
                      <p className="text-xs text-[var(--color-text-muted)] font-mono">
                        {item.userId.slice(0, 8)}...
                      </p>
                    </div>
                    <Badge
                      variant={
                        item.accountStatus === 'ACTIVE'
                          ? 'success'
                          : item.accountStatus === 'SUSPENDED'
                            ? 'error'
                            : 'warning'
                      }
                    >
                      {item.accountStatus}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 gap-1 text-xs text-[var(--color-text-secondary)]">
                    <p className="truncate">
                      <span className="font-medium text-[var(--color-text)]">
                        Email:
                      </span>{' '}
                      {item.email || '—'}
                    </p>
                    <p>
                      <span className="font-medium text-[var(--color-text)]">
                        Phone:
                      </span>{' '}
                      {item.mobileNumber || '—'}
                    </p>
                    <p>
                      <span className="font-medium text-[var(--color-text)]">
                        Academic / State:
                      </span>{' '}
                      {[item.currentEducationLevel?.name, item.state?.name]
                        .filter(Boolean)
                        .join(' • ') || '—'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Link
                      href={`/counselor/messages?studentId=${item.userId}`}
                      aria-label={`Message ${item.fullName || 'student'}`}
                      className="flex-1 inline-flex items-center justify-center h-9 px-3 rounded-md border border-[var(--color-border-strong)] bg-white text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)] transition-colors"
                    >
                      <MessageSquare className="h-3.5 w-3.5 mr-1.5 text-[var(--color-primary)]" />
                      Message
                    </Link>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 h-9"
                      onClick={() => setSelectedUserId(item.userId)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
              <thead className="bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] text-xs uppercase border-b border-[var(--color-border)]">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">User</th>
                  <th className="text-left px-4 py-3 font-semibold">Contact</th>
                  <th className="text-left px-4 py-3 font-semibold">Role</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-left px-4 py-3 font-semibold">
                    Academic / Location
                  </th>
                  <th className="text-right px-4 py-3 font-semibold">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {rows.map((item) => (
                  <tr
                    key={item.userId}
                    className="hover:bg-[var(--color-surface-secondary)]/50"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--color-text)]">
                        {item.fullName || 'Unnamed User'}
                      </p>
                      <p className="text-xs text-[var(--color-text-muted)] font-mono">
                        {item.userId.slice(0, 8)}...
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs text-[var(--color-text)]">
                        {item.email || '—'}
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        {item.mobileNumber || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge>{item.role.name}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          item.accountStatus === 'ACTIVE'
                            ? 'success'
                            : item.accountStatus === 'SUSPENDED'
                              ? 'error'
                              : 'warning'
                        }
                      >
                        {item.accountStatus}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--color-text-secondary)]">
                      <p>{item.currentEducationLevel?.name || '—'}</p>
                      <p>{item.state?.name || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/counselor/messages?studentId=${item.userId}`}
                          aria-label={`Message ${item.fullName || 'student'}`}
                          className="inline-flex items-center justify-center h-8 px-2.5 rounded-md border border-[var(--color-border-strong)] bg-white text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-secondary)] transition-colors"
                        >
                          <MessageSquare className="h-3.5 w-3.5 mr-1 text-[var(--color-primary)]" />
                          Message
                        </Link>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedUserId(item.userId)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}

        {meta && meta.totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-4 py-3 border-t border-[var(--color-border)] text-xs text-[var(--color-text-secondary)]">
            <span>
              Page {meta.page} of {meta.totalPages} ({meta.total} total)
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Read-Only User Details Modal */}
      <Modal
        open={Boolean(selectedUserId)}
        onClose={() => setSelectedUserId(null)}
        title="User Details (Read-Only)"
        description="Full profile and academic summary. Editing or deleting is disabled."
      >
        {detailQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : detailQuery.isError || !detailQuery.data ? (
          <ErrorState
            message="Failed to load user details."
            onRetry={() => void detailQuery.refetch()}
          />
        ) : (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-md bg-[var(--color-surface-secondary)]">
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Name</p>
                <p className="font-medium text-[var(--color-text)]">
                  {detailQuery.data.profile?.fullName || '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Role</p>
                <p className="font-medium text-[var(--color-text)]">
                  {detailQuery.data.role.name}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Email</p>
                <p className="text-[var(--color-text)] break-all">
                  {detailQuery.data.email || '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Phone</p>
                <p className="text-[var(--color-text)]">
                  {detailQuery.data.mobileNumber || '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Status</p>
                <p className="text-[var(--color-text)]">
                  {detailQuery.data.accountStatus}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Location
                </p>
                <p className="text-[var(--color-text)]">
                  {[
                    detailQuery.data.profile?.cityName,
                    detailQuery.data.profile?.district?.name,
                    detailQuery.data.profile?.state?.name,
                  ]
                    .filter(Boolean)
                    .join(', ') || '—'}
                </p>
              </div>
            </div>

            {detailQuery.data.studentProfile && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase text-[var(--color-text-secondary)]">
                    Student Academic Summary
                  </span>
                  <Badge variant="primary">
                    {detailQuery.data.studentProfile.profileCompletionPercentage}
                    % Complete
                  </Badge>
                </div>

                {detailQuery.data.studentProfile.educationHistories.length >
                  0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[var(--color-text)]">
                      Education History
                    </p>
                    {detailQuery.data.studentProfile.educationHistories.map(
                      (edu) => (
                        <div
                          key={edu.id}
                          className="p-2.5 rounded border border-[var(--color-border)] text-xs"
                        >
                          <p className="font-medium text-[var(--color-text)]">
                            {edu.educationLevel?.name || 'Education'}{' '}
                            {edu.passingYear ? `(${edu.passingYear})` : ''}
                          </p>
                          <p className="text-[var(--color-text-secondary)]">
                            {edu.institutionName ||
                              edu.boardOrUniversityName ||
                              '—'}
                          </p>
                        </div>
                      ),
                    )}
                  </div>
                )}

                {detailQuery.data.studentProfile.examinationRecords.length >
                  0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-[var(--color-text)]">
                      Examinations
                    </p>
                    {detailQuery.data.studentProfile.examinationRecords.map(
                      (ex) => (
                        <div
                          key={ex.id}
                          className="p-2.5 rounded border border-[var(--color-border)] text-xs"
                        >
                          <p className="font-medium text-[var(--color-text)]">
                            {ex.examName || 'Exam'}{' '}
                            {ex.examYear ? `(${ex.examYear})` : ''}
                          </p>
                          <p className="text-[var(--color-text-secondary)]">
                            Status: {ex.qualificationStatus || '—'}
                            {ex.scoreValue !== null
                              ? ` • Score: ${ex.scoreValue}`
                              : ''}
                            {ex.rankValue !== null
                              ? ` • Rank: ${ex.rankValue}`
                              : ''}
                          </p>
                        </div>
                      ),
                    )}
                  </div>
                )}

                {detailQuery.data.studentProfile.preferences && (
                  <div className="space-y-1.5 pt-2 border-t border-[var(--color-border)]">
                    <p className="text-xs font-semibold uppercase text-[var(--color-text-secondary)]">
                      Student Preferences
                    </p>
                    <div className="p-2.5 rounded border border-[var(--color-border)] bg-slate-50/70 space-y-1 text-xs text-[var(--color-text-secondary)]">
                      {detailQuery.data.studentProfile.preferences
                        .desiredEducationLevel && (
                        <p>
                          <span className="font-medium text-[var(--color-text)]">
                            Target Level:
                          </span>{' '}
                          {
                            detailQuery.data.studentProfile.preferences
                              .desiredEducationLevel
                          }
                        </p>
                      )}
                      {(detailQuery.data.studentProfile.preferences
                        .minAnnualBudget !== null ||
                        detailQuery.data.studentProfile.preferences
                          .maxAnnualBudget !== null) && (
                        <p>
                          <span className="font-medium text-[var(--color-text)]">
                            Annual Budget:
                          </span>{' '}
                          ₹
                          {(
                            detailQuery.data.studentProfile.preferences
                              .minAnnualBudget ?? 0
                          ).toLocaleString('en-IN')}{' '}
                          – ₹
                          {(
                            detailQuery.data.studentProfile.preferences
                              .maxAnnualBudget ?? 0
                          ).toLocaleString('en-IN')}
                        </p>
                      )}
                      {detailQuery.data.studentProfile.preferences
                        .preferredStates.length > 0 && (
                        <p>
                          <span className="font-medium text-[var(--color-text)]">
                            Preferred States:
                          </span>{' '}
                          {detailQuery.data.studentProfile.preferences.preferredStates.join(
                            ', ',
                          )}
                        </p>
                      )}
                      {detailQuery.data.studentProfile.preferences
                        .preferredStreams.length > 0 && (
                        <p>
                          <span className="font-medium text-[var(--color-text)]">
                            Preferred Streams:
                          </span>{' '}
                          {detailQuery.data.studentProfile.preferences.preferredStreams.join(
                            ', ',
                          )}
                        </p>
                      )}
                      {detailQuery.data.studentProfile.preferences
                        .preferredProgrammes.length > 0 && (
                        <p>
                          <span className="font-medium text-[var(--color-text)]">
                            Preferred Courses:
                          </span>{' '}
                          {detailQuery.data.studentProfile.preferences.preferredProgrammes.join(
                            ', ',
                          )}
                        </p>
                      )}
                      {detailQuery.data.studentProfile.preferences
                        .preferredInstitutions.length > 0 && (
                        <p>
                          <span className="font-medium text-[var(--color-text)]">
                            Preferred Colleges:
                          </span>{' '}
                          {detailQuery.data.studentProfile.preferences.preferredInstitutions.join(
                            ', ',
                          )}
                        </p>
                      )}
                      <p>
                        <span className="font-medium text-[var(--color-text)]">
                          Hostel Required:
                        </span>{' '}
                        {detailQuery.data.studentProfile.preferences
                          .hostelRequired
                          ? 'Yes'
                          : 'No'}
                      </p>
                      {detailQuery.data.studentProfile.preferences.notes && (
                        <p>
                          <span className="font-medium text-[var(--color-text)]">
                            Notes:
                          </span>{' '}
                          {detailQuery.data.studentProfile.preferences.notes}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {detailQuery.data.studentProfile.shortlistItems &&
                  detailQuery.data.studentProfile.shortlistItems.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-[var(--color-border)]">
                      <p className="text-xs font-semibold uppercase text-[var(--color-text-secondary)]">
                        Shortlisted Items (
                        {detailQuery.data.studentProfile.shortlistItems.length})
                      </p>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto">
                        {detailQuery.data.studentProfile.shortlistItems.map(
                          (item) => (
                            <div
                              key={item.id}
                              className="p-2.5 rounded border border-[var(--color-border)] text-xs flex items-start justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="font-medium text-[var(--color-text)] truncate">
                                  {item.label}
                                </p>
                                {item.notes && (
                                  <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
                                    {item.notes}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <Badge>
                                  {item.entityType.replace(/_/g, ' ')}
                                </Badge>
                                {item.priority && (
                                  <Badge variant="primary">
                                    {item.priority}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          ),
                        )}
                      </div>
                    </div>
                  )}

                {detailQuery.data.studentProfile.comparisonSets &&
                  detailQuery.data.studentProfile.comparisonSets.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-[var(--color-border)]">
                      <p className="text-xs font-semibold uppercase text-[var(--color-text-secondary)]">
                        Saved Comparisons (
                        {detailQuery.data.studentProfile.comparisonSets.length})
                      </p>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto">
                        {detailQuery.data.studentProfile.comparisonSets.map(
                          (cs) => {
                            const compareHref = `/compare?mode=${encodeURIComponent(cs.mode)}&ids=${encodeURIComponent(cs.entityIds.join(','))}`;
                            return (
                              <div
                                key={cs.id}
                                className="p-2.5 rounded border border-[var(--color-border)] text-xs space-y-2"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="font-medium text-[var(--color-text)] truncate">
                                      {cs.name}
                                    </p>
                                    <p className="text-[11px] text-[var(--color-text-secondary)]">
                                      {cs.items.map((it) => it.label).join(' vs ')}
                                    </p>
                                  </div>
                                  <Badge>{cs.mode.replace(/_/g, ' ')}</Badge>
                                </div>
                                {cs.entityIds.length >= 2 && (
                                  <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-7 px-2.5 text-[11px]"
                                      onClick={() =>
                                        setSelectedComparison({
                                          id: cs.id,
                                          name: cs.name,
                                          mode: cs.mode as ComparisonMode,
                                          entityIds: cs.entityIds,
                                          context: cs.context,
                                        })
                                      }
                                    >
                                      <GitCompare className="h-3 w-3" />
                                      View Full Comparison
                                    </Button>
                                    <Link
                                      href={compareHref}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-primary)] hover:underline"
                                    >
                                      Open Page
                                      <ExternalLink className="h-3 w-3" />
                                    </Link>
                                  </div>
                                )}
                              </div>
                            );
                          },
                        )}
                      </div>
                    </div>
                  )}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button
                variant="outline"
                onClick={() => setSelectedUserId(null)}
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Full Comparison Details Modal (Read-Only) */}
      <Modal
        open={Boolean(selectedComparison)}
        onClose={() => setSelectedComparison(null)}
        title={selectedComparison?.name ?? 'Comparison Details'}
        description={
          selectedComparison
            ? `Full side-by-side ${selectedComparison.mode.replace(/_/g, ' ').toLowerCase()} comparison saved by this student.`
            : undefined
        }
        size="xl"
      >
        {comparisonDetailQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        ) : comparisonDetailQuery.isError || !comparisonDetailQuery.data ? (
          <ErrorState
            message="Failed to load full comparison details."
            onRetry={() => void comparisonDetailQuery.refetch()}
          />
        ) : (
          <div className="space-y-3">
            <div className="max-h-[65vh] overflow-auto rounded-lg border border-slate-200 bg-white">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="min-w-[180px] border-r border-slate-200 px-3 py-2.5 font-semibold uppercase tracking-wide text-slate-600">
                      Parameter
                    </th>
                    {comparisonDetailQuery.data.entities.map((entity) => (
                      <th
                        key={entity.id}
                        className="min-w-[190px] border-r last:border-r-0 border-slate-200 px-3 py-2.5 align-top"
                      >
                        <p className="font-bold text-slate-900">
                          {entity.shortTitle || entity.title}
                        </p>
                        {entity.subtitle && (
                          <p className="font-normal text-[11px] text-slate-500 mt-0.5">
                            {entity.subtitle}
                          </p>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {comparisonDetailQuery.data.sections
                    .map((sec) => ({
                      ...sec,
                      rows: sec.rows.filter((r) =>
                        r.cells.some((c) => {
                          if (
                            c.status !== 'AVAILABLE' &&
                            c.status !== 'NOT_COMPARABLE'
                          ) {
                            return false;
                          }
                          const v = (c.display ?? '').trim().toLowerCase();
                          return (
                            v !== '' &&
                            v !== '-' &&
                            v !== '—' &&
                            v !== 'not available' &&
                            v !== 'not applicable'
                          );
                        }),
                      ),
                    }))
                    .filter((sec) => sec.rows.length > 0)
                    .map((sec) => (
                      <React.Fragment key={sec.id}>
                        <tr className="bg-indigo-50/70 border-y border-indigo-100">
                          <th
                            colSpan={
                              comparisonDetailQuery.data!.entities.length + 1
                            }
                            className="px-3 py-2 font-bold uppercase tracking-wide text-indigo-900"
                          >
                            {sec.title}
                          </th>
                        </tr>
                        {sec.rows.map((row) => (
                          <tr
                            key={row.key}
                            className="border-b border-slate-100 hover:bg-slate-50/50"
                          >
                            <th className="border-r border-slate-200 bg-slate-50/80 px-3 py-2.5 font-semibold text-slate-800 align-top">
                              <div>{row.label}</div>
                              {row.hint && (
                                <div className="mt-0.5 text-[10px] font-normal text-slate-500">
                                  {row.hint}
                                </div>
                              )}
                            </th>
                            {row.cells.map((cell, idx) => (
                              <td
                                key={`${row.key}-${idx}`}
                                className="border-r last:border-r-0 border-slate-100 px-3 py-2.5 align-top"
                              >
                                <div
                                  className={
                                    cell.status === 'AVAILABLE'
                                      ? 'font-medium text-slate-900'
                                      : 'text-slate-500'
                                  }
                                >
                                  {cell.display}
                                </div>
                                {cell.status === 'NOT_COMPARABLE' && (
                                  <span className="mt-1 inline-flex rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                    Not Comparable
                                  </span>
                                )}
                                {cell.note && (
                                  <p className="mt-1 text-[10px] text-slate-500 leading-snug">
                                    {cell.note}
                                  </p>
                                )}
                                {cell.sourceUrl && (
                                  <a
                                    href={cell.sourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-indigo-600 hover:underline"
                                  >
                                    Source
                                    <ExternalLink className="h-2.5 w-2.5" />
                                  </a>
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </React.Fragment>
                    ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-1">
              {selectedComparison && selectedComparison.entityIds.length >= 2 && (
                <Link
                  href={`/compare?mode=${encodeURIComponent(selectedComparison.mode)}&ids=${encodeURIComponent(selectedComparison.entityIds.join(','))}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)] hover:underline"
                >
                  Open in Full Compare Workspace
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
              <Button
                variant="outline"
                onClick={() => setSelectedComparison(null)}
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
