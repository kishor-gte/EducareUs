'use client';

import React, { Suspense, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LayoutDashboard, MessageSquare } from 'lucide-react';
import {
  DashboardShell,
  type SidebarNavGroup,
} from '@/components/layout/dashboard-shell';
import { Skeleton } from '@/components/ui/states';
import { useAuth } from '@/providers/auth-provider';

const COUNSELOR_NAV: SidebarNavGroup[] = [
  {
    title: 'Overview',
    items: [
      {
        label: 'Users Directory',
        href: '/counselor/dashboard',
        icon: LayoutDashboard,
      },
      {
        label: 'Messages',
        href: '/counselor/messages',
        icon: MessageSquare,
      },
    ],
  },
];

function CounselorLayoutInner({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, isLoading } = useAuth();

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
      </div>
    );
  }

  return (
    <DashboardShell
      title="Counselor Workspace"
      groups={COUNSELOR_NAV}
      roleLabel="COUNSELOR"
    >
      {children}
    </DashboardShell>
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
