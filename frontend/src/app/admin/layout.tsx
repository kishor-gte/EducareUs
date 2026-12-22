'use client';

import React, { Suspense, useEffect, useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Award,
  BookOpen,
  Building2,
  CreditCard,
  Database,
  FileCheck2,
  FileText,
  HelpCircle,
  KeyRound,
  Layers,
  LayoutDashboard,
  MessageSquare,
  Newspaper,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  DashboardShell,
  type SidebarNavGroup,
} from '@/components/layout/dashboard-shell';
import { Skeleton } from '@/components/ui/states';
import { useAdminMessageSocket } from '@/hooks/use-message-socket';
import { useAuth } from '@/providers/auth-provider';
import { adminCounselorMessagesService } from '@/services/staff-messages.service';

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
      {
        label: 'Counselor Messages',
        href: '/admin/messages',
        icon: MessageSquare,
      },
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
        label: 'Prediction',
        href: '/admin/predictors',
        icon: Sparkles,
      },
      {
        label: 'Official Data Imports',
        href: '/admin/imports',
        icon: Database,
      },
    ],
  },
  {
    title: 'Content Management',
    items: [
      { label: 'CMS Dashboard', href: '/admin/content', icon: Layers },
      {
        label: 'Terms & Conditions',
        href: '/admin/content/terms-and-conditions',
        icon: FileText,
      },
      {
        label: 'Privacy Policy',
        href: '/admin/content/privacy-policy',
        icon: ShieldCheck,
      },
      {
        label: 'Contact Us',
        href: '/admin/content/contact-us',
        icon: MessageSquare,
      },
      {
        label: 'Blogs',
        href: '/admin/content/blogs',
        icon: Newspaper,
      },
      {
        label: 'Refund & Cancellation',
        href: '/admin/content/refund-cancellation-policy',
        icon: RotateCcw,
      },
      { label: 'FAQs', href: '/admin/content/faqs', icon: HelpCircle },
      { label: 'About Us', href: '/admin/content/about-us', icon: User },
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
  const queryClient = useQueryClient();
  const { user, isLoading } = useAuth();

  const isLoginRoute = pathname === '/admin/login';

  const unreadQuery = useQuery({
    queryKey: ['admin-unread-messages-count'],
    queryFn: () => adminCounselorMessagesService.getUnreadCount(),
    enabled: Boolean(!isLoginRoute && user && user.role === 'ADMIN'),
    refetchInterval: 30000,
  });

  useAdminMessageSocket(
    () => {
      void queryClient.invalidateQueries({
        queryKey: ['admin-unread-messages-count'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['staff-threads', 'admin-to-counselor'],
      });
    },
    () => {
      void queryClient.invalidateQueries({
        queryKey: ['admin-unread-messages-count'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['staff-threads', 'admin-to-counselor'],
      });
    },
  );

  const navGroups = useMemo(() => {
    const unread = unreadQuery.data?.unreadCount ?? 0;
    return ADMIN_NAV.map((group) => ({
      ...group,
      items: group.items.map((item) =>
        item.href === '/admin/messages' ? { ...item, badge: unread } : item,
      ),
    }));
  }, [unreadQuery.data?.unreadCount]);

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
        <div className="hidden" aria-hidden="true">
          <Suspense fallback={null}>{children}</Suspense>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell
      title="Administrator Console"
      groups={navGroups}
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
