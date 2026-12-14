'use client';

import { useEffect, useState } from 'react';
import { getAccessToken } from '@/lib/api-client';
import { publicEnv } from '@/lib/env';

export function useAuthenticatedPhoto(rawUrl?: string | null): string | null {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!rawUrl) {
      queueMicrotask(() => setBlobUrl(null));
      return;
    }

    const apiOrigin = publicEnv.apiBaseUrl.replace(/\/api\/v1\/?$/, '');
    const fullUrl = rawUrl.startsWith('/api/') ? `${apiOrigin}${rawUrl}` : rawUrl;
    if (!fullUrl.includes('/students/me/profile-photo')) {
      queueMicrotask(() => setBlobUrl(fullUrl));
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;
    const token = getAccessToken();

    void fetch(fullUrl, {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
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
  }, [rawUrl]);

  return blobUrl;
}
