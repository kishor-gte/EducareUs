'use client';

import { useMemo, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import {
  type ShortlistEntityType,
  shortlistService,
} from '@/services/shortlist.service';

export function useShortlistSummary() {
  const { user, isAuthenticated } = useAuth();
  const isStudent = isAuthenticated && user?.role === 'STUDENT';

  const query = useQuery({
    queryKey: ['shortlist', 'summary', user?.id ?? 'anon'],
    queryFn: () => shortlistService.getSummary(),
    enabled: isStudent,
    staleTime: 30 * 1000,
  });

  const savedKeySet = useMemo(
    () => new Set(query.data?.savedKeys ?? []),
    [query.data?.savedKeys],
  );

  return {
    ...query,
    isStudent,
    savedKeySet,
    isSaved: (entityType: ShortlistEntityType, entityId: string) =>
      isStudent && savedKeySet.has(`${entityType}:${entityId}`),
  };
}

export function useToggleShortlist() {
  const queryClient = useQueryClient();
  const inFlightKeys = useRef<Set<string>>(new Set());

  return useMutation({
    mutationFn: async (vars: {
      entityType: ShortlistEntityType;
      entityId: string;
      currentlySaved: boolean;
      label?: string;
    }) => {
      const key = `${vars.entityType}:${vars.entityId}`;
      if (inFlightKeys.current.has(key)) {
        return { skipped: true as const };
      }
      inFlightKeys.current.add(key);
      try {
        if (vars.currentlySaved) {
          await shortlistService.removeByEntity(vars.entityType, vars.entityId);
          return { skipped: false as const, action: 'removed' as const };
        }
        const res = await shortlistService.saveItem({
          entityType: vars.entityType,
          entityId: vars.entityId,
        });
        return {
          skipped: false as const,
          action: 'saved' as const,
          created: res.created,
        };
      } finally {
        inFlightKeys.current.delete(key);
      }
    },
    onSuccess: async (res, vars) => {
      if (res.skipped) return;
      await queryClient.invalidateQueries({ queryKey: ['shortlist'] });
      const label = vars.label ?? 'Opportunity';
      if (res.action === 'saved') {
        toast.success(
          res.created
            ? `${label} saved to My Shortlist.`
            : `${label} is already in My Shortlist.`,
        );
      } else {
        toast.success(`${label} removed from My Shortlist.`);
      }
    },
    onError: (err) => {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to update shortlist right now.';
      toast.error(message);
    },
  });
}
