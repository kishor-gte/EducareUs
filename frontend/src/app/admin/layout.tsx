'use client';

import React, { Suspense, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Award,
  BookOpen,
  Building2,
  CreditCard,
  Database,
  FileCheck2,
  FileText,
  KeyRound,
  LayoutDashboard,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  DashboardShell,
  type SidebarNavGroup,
} from '@/components/layout/dashboard-shell';
import { Skeleton } from '@/components/ui/states';
import { useAuth } from '@/providers/auth-provider';

const ADMIN_NAV: SidebarNavGroup[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
    ],
  },
  {
    title: 'User Management',
    items: [
      { label: 'Students', href: '/admin/students', icon: Users },
      { label: 'Counselor', href: '/admin/counselors', icon: UserCheck },
      { label: 'Subscription', href: '/admin/subscriptions', icon: CreditCard },
      { label: 'Roles & Permissions', href: '/admin/roles', icon: KeyRound },
    ],
  },
  {
    title: 'Education & Data',
    items: [
      {
        label: 'Institutions & Boards',
        href: '/admin/institutions',
        icon: Building2,
      },
      {
        label: 'Academic Taxonomy',
        href: '/admin/academics',
        icon: BookOpen,
      },
      {
        label: 'Examinations',
        href: '/admin/examinations',
        icon: FileCheck2,
      },
      {
        label: 'Admissions & Cutoffs',
        href: '/admin/admissions',
        icon: Award,
      },
      {
        label: 'Official Data Imports',
        href: '/admin/imports',
        icon: Database,
      },
    ],
  },
  {
    title: 'System',
    items: [
      { label: 'Audit Logs', href: '/admin/audit-logs', icon: FileText },
      { label: 'My Profile', href: '/admin/profile', icon: User },
      { label: 'System Health', href: '/admin/system-health', icon: Activity },
    ],
  },
];

function AdminLayoutInner({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading } = useAuth();

  const isLoginRoute = pathname === '/admin/login';

  useEffect(() => {
    if (isLoginRoute || isLoading) return;
    if (!user) {
      router.replace('/admin/login');
    } else if (user.role === 'COUNSELOR') {
      router.replace('/counselor/dashboard');
    } else if (user.role !== 'ADMIN') {
      router.replace('/student/dashboard');
    }
  }, [user, isLoading, isLoginRoute, router]);

  if (isLoginRoute) {
    return <>{children}</>;
  }

  if (isLoading || !user || user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen p-6 bg-[var(--color-bg)] space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <DashboardShell
      title="Administrator Console"
      groups={ADMIN_NAV}
      roleLabel="ADMIN"
    >
      {children}
    </DashboardShell>
  );
}

export default function AdminLayout({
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
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </Suspense>
  );
}
