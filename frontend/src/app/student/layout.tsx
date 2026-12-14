'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Award,
  BookOpen,
  Building2,
  Calculator,
  Compass,
  FileCheck2,
  GitCompare,
  GraduationCap,
  LayoutDashboard,
  Shield,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import {
  DashboardShell,
  type SidebarNavGroup,
} from '@/components/layout/dashboard-shell';
import { Skeleton } from '@/components/ui/states';
import { useAuth } from '@/providers/auth-provider';

const STUDENT_NAV: SidebarNavGroup[] = [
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
      {
        label: 'Academic History',
        href: '/student/education',
        icon: GraduationCap,
      },
      {
        label: 'Examination Records',
        href: '/student/examinations',
        icon: FileCheck2,
      },
      {
        label: 'Education Preferences',
        href: '/student/preferences',
        icon: SlidersHorizontal,
      },
    ],
  },
  {
    title: 'Discover',
    items: [
      {
        label: 'Explore Colleges',
        href: '/colleges',
        icon: Building2,
        upcoming: true,
      },
      {
        label: 'Explore Courses',
        href: '/courses',
        icon: BookOpen,
        upcoming: true,
      },
      {
        label: 'Explore Exams',
        href: '/exams',
        icon: FileCheck2,
        upcoming: true,
      },
      {
        label: 'Career Pathways',
        href: '/careers',
        icon: Compass,
        upcoming: true,
      },
      {
        label: 'Scholarships',
        href: '/scholarships',
        icon: Award,
        upcoming: true,
      },
    ],
  },
  {
    title: 'Admission Tools',
    items: [
      {
        label: 'Compare Colleges',
        href: '/compare',
        icon: GitCompare,
        upcoming: true,
      },
      {
        label: 'College Predictor',
        href: '/predictors',
        icon: Calculator,
        upcoming: true,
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
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace('/login');
    } else if (user.role === 'ADMIN') {
      router.replace('/admin/dashboard');
    }
  }, [user, isLoading, router]);

  if (isLoading || !user || user.role !== 'STUDENT') {
    return (
      <div className="min-h-screen p-6 bg-[var(--color-bg)] space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <DashboardShell
      title="Student Workspace"
      groups={STUDENT_NAV}
      roleLabel="STUDENT"
    >
      {children}
    </DashboardShell>
  );
}
