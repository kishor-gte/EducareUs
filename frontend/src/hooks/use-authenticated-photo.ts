'use client';

import { useEffect, useState } from 'react';
import { getAccessToken, subscribeAccessToken } from '@/lib/api-client';
import { getApiOrigin } from '@/lib/env';

export function useAuthenticatedPhoto(rawUrl?: string | null): string | null {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(() => getAccessToken());

  useEffect(() => {
    return subscribeAccessToken((nextToken) => {
      setToken(nextToken);
    });
  }, []);

  useEffect(() => {
    if (!rawUrl) {
      queueMicrotask(() => setBlobUrl(null));
      return;
    }

    const apiOrigin = getApiOrigin();
    const fullUrl = rawUrl.startsWith('/api/') ? `${apiOrigin}${rawUrl}` : rawUrl;
    const requiresAuth =
      fullUrl.includes('/students/me/profile-photo') ||
      /\/counselor\/users\/[^/]+\/photo/.test(fullUrl);
    if (!requiresAuth) {
      queueMicrotask(() => setBlobUrl(fullUrl));
      return;
    }

    if (!token) {
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;

    void fetch(fullUrl, {
      credentials: 'include',
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (!res.ok) return null;
        return res.blob();
      })
      .then((blob) => {
        if (cancelled || !blob) return;
        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
      })
      .catch(() => {
        if (!cancelled) setBlobUrl(null);
      });

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [rawUrl, token]);

  return blobUrl;
}
