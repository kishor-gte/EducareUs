'use client';

import React, { Suspense, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import {
  StudentShell,
  type ShellRouteMeta,
  type StudentNavGroup,
} from '@/components/layout/student-shell';
import { Skeleton } from '@/components/ui/states';
import {
  useAdminMessageSocket,
  useMessageSocket,
} from '@/hooks/use-message-socket';
import { useAuth } from '@/providers/auth-provider';
import { counselorService } from '@/services/counselor.service';
import { counselorAdminMessagesService } from '@/services/staff-messages.service';

const COUNSELOR_NAV: StudentNavGroup[] = [
  {
    title: 'Overview',
    items: [
      {
        label: 'Dashboard',
        href: '/counselor/dashboard',
        icon: LayoutDashboard,
      },
      {
        label: 'Information Hub',
        href: '/counselor/catalog',
        icon: BookOpen,
      },
    ],
  },
  {
    title: 'Guidance',
    items: [
      {
        label: 'Messages',
        href: '/counselor/messages',
        icon: MessageSquare,
      },
      {
        label: 'Admin Messages',
        href: '/counselor/admin-messages',
        icon: ShieldCheck,
      },
      {
        label: 'Scholarship Result',
        href: '/counselor/scholarship-results',
        icon: Trophy,
      },
    ],
  },
];

const COUNSELOR_ROUTE_META: ShellRouteMeta[] = [
  {
    match: '/counselor/dashboard',
    group: 'Overview',
    title: 'Counselor Dashboard',
    subtitle: 'Manage assigned students and view academic summaries',
  },
  {
    match: '/counselor/catalog',
    group: 'Overview',
    title: 'Information Hub',
    subtitle: 'Explore verified colleges, universities, courses, and exams',
  },
  {
    match: '/counselor/messages',
    group: 'Guidance',
    title: 'Student Messages',
    subtitle: 'Chat and coordinate guidance with assigned students',
  },
  {
    match: '/counselor/admin-messages',
    group: 'Guidance',
    title: 'Admin Messages',
    subtitle: 'Direct communication with the platform admin team',
  },
  {
    match: '/counselor/scholarship-results',
    group: 'Guidance',
    title: 'Scholarship Result',
    subtitle: 'View all student results across scholarship examinations',
  },
];

function CounselorLayoutInner({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isLoading } = useAuth();

  const unreadQuery = useQuery({
    queryKey: ['counselor-unread-messages-count'],
    queryFn: () => counselorService.getUnreadMessagesCount(),
    enabled: Boolean(user && user.role === 'COUNSELOR'),
    refetchInterval: 30000,
  });

  const adminUnreadQuery = useQuery({
    queryKey: ['counselor-admin-unread-messages-count'],
    queryFn: () => counselorAdminMessagesService.getUnreadCount(),
    enabled: Boolean(user && user.role === 'COUNSELOR'),
    refetchInterval: 30000,
  });

  useMessageSocket(
    () => {
      void queryClient.invalidateQueries({
        queryKey: ['counselor-unread-messages-count'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['counselor-message-threads'],
      });
    },
    () => {
      void queryClient.invalidateQueries({
        queryKey: ['counselor-unread-messages-count'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['counselor-message-threads'],
      });
    },
  );

  useAdminMessageSocket(
    () => {
      void queryClient.invalidateQueries({
        queryKey: ['counselor-admin-unread-messages-count'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['staff-threads', 'counselor-to-admin'],
      });
    },
    () => {
      void queryClient.invalidateQueries({
        queryKey: ['counselor-admin-unread-messages-count'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['staff-threads', 'counselor-to-admin'],
      });
    },
  );

  const navGroups = useMemo(() => {
    const unread = unreadQuery.data?.unreadCount ?? 0;
    const adminUnread = adminUnreadQuery.data?.unreadCount ?? 0;
    return COUNSELOR_NAV.map((group) => ({
      ...group,
      items: group.items.map((item) => {
        if (item.href === '/counselor/messages') {
          return { ...item, badge: unread };
        }
        if (item.href === '/counselor/admin-messages') {
          return { ...item, badge: adminUnread };
        }
        return item;
      }),
    }));
  }, [unreadQuery.data?.unreadCount, adminUnreadQuery.data?.unreadCount]);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace('/login');
    } else if (user.role === 'ADMIN') {
      router.replace('/admin/dashboard');
    } else if (user.role !== 'COUNSELOR') {
      router.replace('/student/dashboard');
    }
  }, [user, isLoading, router]);

  if (isLoading || !user || user.role !== 'COUNSELOR') {
    return (
      <div className="min-h-screen p-6 bg-[var(--color-bg)] space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full" />
        <div className="hidden" aria-hidden="true">
          <Suspense fallback={null}>{children}</Suspense>
        </div>
      </div>
    );
  }

  return (
    <StudentShell
      groups={navGroups}
      routeMeta={COUNSELOR_ROUTE_META}
      defaultMeta={{
        group: 'Counselor Portal',
        title: 'Counselor Workspace',
        subtitle: 'EducarrUs Guidance & Admissions Portal',
      }}
      accountLabel="Verified Counselor"
      dashboardHref="/counselor/dashboard"
      navAriaLabel="Counselor navigation"
      showAccountMenuLinks={false}
      isCounselor
    >
      <Suspense
        fallback={
          <div className="space-y-4 p-2">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-40 w-full" />
          </div>
        }
      >
        {children}
      </Suspense>
    </StudentShell>
  );
}

export default function CounselorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen p-6 bg-[var(--color-bg)]">
          <Skeleton className="h-10 w-64" />
        </div>
      }
    >
      <CounselorLayoutInner>{children}</CounselorLayoutInner>
    </Suspense>
  );
}
