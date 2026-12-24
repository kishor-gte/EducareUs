'use client';

import React, { Suspense, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bookmark,
  BookOpen,
  Building2,
  Calculator,
  FileCheck2,
  GitCompare,
  GraduationCap,
  LayoutDashboard,
  MessageSquare,
  Package,
  Shield,
  User,
} from 'lucide-react';
import {
  StudentShell,
  type StudentNavGroup,
} from '@/components/layout/student-shell';
import { Skeleton } from '@/components/ui/states';
import { useMessageSocket } from '@/hooks/use-message-socket';
import { useShortlistSummary } from '@/hooks/use-shortlist';
import { useAuth } from '@/providers/auth-provider';
import { studentService } from '@/services/student.service';

const STUDENT_NAV: StudentNavGroup[] = [
  {
    title: 'Overview',
    items: [
      {
        label: 'Dashboard',
        href: '/student/dashboard',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: 'My Education',
    items: [
      { label: 'My Profile', href: '/student/profile', icon: User },
      { label: 'Saved', href: '/student/shortlist', icon: Bookmark },
      { label: 'Messages', href: '/student/messages', icon: MessageSquare },
      { label: 'Packages', href: '/student/packages', icon: Package },
    ],
  },
  {
    title: 'Discover',
    items: [
      {
        label: 'Explore Colleges',
        href: '/colleges',
        icon: Building2,
      },
      {
        label: 'Explore Courses',
        href: '/courses',
        icon: BookOpen,
      },
      {
        label: 'Explore Exams',
        href: '/exams',
        icon: FileCheck2,
      },
      {
        label: 'Scholarship Exam',
        href: '/student/scholarship-exams',
        icon: GraduationCap,
      },
    ],
  },
  {
    title: 'Admission Tools',
    items: [
      {
        label: 'Compare Tools',
        href: '/compare',
        icon: GitCompare,
      },
      {
        label: 'College Predictor',
        href: '/predictors',
        icon: Calculator,
      },
    ],
  },
  {
    title: 'Account',
    items: [
      {
        label: 'Security & Privacy',
        href: '/student/security',
        icon: Shield,
      },
    ],
  },
];

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isLoading } = useAuth();

  const unreadQuery = useQuery({
    queryKey: ['student-unread-messages-count'],
    queryFn: () => studentService.getMyUnreadMessagesCount(),
    enabled: Boolean(user && user.role === 'STUDENT'),
    refetchInterval: 30000,
  });

  useMessageSocket(
    () => {
      void queryClient.invalidateQueries({
        queryKey: ['student-unread-messages-count'],
      });
    },
    () => {
      void queryClient.invalidateQueries({
        queryKey: ['student-unread-messages-count'],
      });
    },
  );

  const { savedKeySet } = useShortlistSummary();
  const savedCount = savedKeySet.size;

  const navGroups = useMemo(() => {
    const unread = unreadQuery.data?.unreadCount ?? 0;
    return STUDENT_NAV.map((group) => ({
      ...group,
      items: group.items.map((item) => {
        if (item.href === '/student/messages') {
          return { ...item, badge: unread };
        }
        if (item.href === '/student/shortlist') {
          return { ...item, badge: savedCount };
        }
        return item;
      }),
    }));
  }, [unreadQuery.data?.unreadCount, savedCount]);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace('/login');
    } else if (user.role === 'ADMIN') {
      router.replace('/admin/dashboard');
    } else if (user.role === 'COUNSELOR') {
      router.replace('/counselor/dashboard');
    }
  }, [user, isLoading, router]);

  if (isLoading || !user || user.role !== 'STUDENT') {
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
    <StudentShell groups={navGroups}>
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
