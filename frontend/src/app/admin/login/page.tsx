'use client';

import React from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { AdminLoginForm } from '@/components/auth/admin-login-form';

export default function AdminLoginPage() {
  return (
    <div className="edu-enhanced min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/70 px-4 py-8">
      <Card className="edu-page-enter w-full max-w-md p-6 sm:p-7">
        <AdminLoginForm />

        <div className="mt-5 pt-4 border-t border-[var(--color-border)] text-center text-xs text-[var(--color-text-secondary)]">
          <Link href="/" className="hover:text-[var(--color-primary)]">
            Return to EducarrUs Public Website
          </Link>
        </div>
      </Card>
    </div>
  );
}
