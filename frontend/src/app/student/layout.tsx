'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Award,
  Bookmark,
  BookOpen,
  Building2,
  Calculator,
  Compass,
  FileCheck2,
  GitCompare,
  LayoutDashboard,
  MessageSquare,
  Shield,
  User,
} from 'lucide-react';
import {
  StudentShell,
  type StudentNavGroup,
} from '@/components/layout/student-shell';
import { Skeleton } from '@/components/ui/states';
import { useAuth } from '@/providers/auth-provider';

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
      { label: 'Messages', href: '/student/messages', icon: MessageSquare },
      { label: 'My Shortlist', href: '/student/shortlist', icon: Bookmark },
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
        label: 'Compare Tools',
        href: '/compare',
        icon: GitCompare,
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
    } else if (user.role === 'COUNSELOR') {
      router.replace('/counselor/dashboard');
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

  return <StudentShell groups={STUDENT_NAV}>{children}</StudentShell>;
}
