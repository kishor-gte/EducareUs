'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React, { Suspense, useState } from 'react';
import { Toaster } from 'sonner';
import { AuthProvider } from './auth-provider';
import { CallProvider } from './call-provider';
import { ComparisonProvider } from './comparison-provider';
import { ComparisonTray } from '@/components/compare/comparison-tray';

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CallProvider>
          <ComparisonProvider>
            {children}
            <Suspense fallback={null}>
              <ComparisonTray />
            </Suspense>
          </ComparisonProvider>
          <Toaster position="top-right" richColors closeButton />
        </CallProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
