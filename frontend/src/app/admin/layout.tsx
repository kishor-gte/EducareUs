'use client';

import React, { Suspense, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Award,
  BookOpen,
  Building2,
  Database,
  FileCheck2,
  FileText,
  KeyRound,
  LayoutDashboard,
  ShieldAlert,
  User,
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
      { label: 'Roles & Permissions', href: '/admin/roles', icon: KeyRound },
    ],
  },
  {
    title: 'Education & Data',
    items: [
      {
        label: 'Institutions & Boards',
        href: '/admin/upcoming?module=institutions',
        icon: Building2,
        upcoming: true,
      },
      {
        label: 'Academic Taxonomy',
        href: '/admin/upcoming?module=academics',
        icon: BookOpen,
        upcoming: true,
      },
      {
        label: 'Examinations',
        href: '/admin/upcoming?module=examinations',
        icon: FileCheck2,
        upcoming: true,
      },
      {
        label: 'Admissions & Cutoffs',
        href: '/admin/upcoming?module=admissions',
        icon: Award,
        upcoming: true,
      },
      {
        label: 'Official Data Imports',
        href: '/admin/upcoming?module=imports',
        icon: Database,
        upcoming: true,
      },
    ],
  },
  {
    title: 'System',
    items: [
      { label: 'Audit Logs', href: '/admin/audit-logs', icon: FileText },
      {
        label: 'Security Events',
        href: '/admin/audit-logs?tab=security',
        icon: ShieldAlert,
      },
      { label: 'My Profile', href: '/admin/profile', icon: User },
      { label: 'System Health', href: '/admin/dashboard', icon: Activity },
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
