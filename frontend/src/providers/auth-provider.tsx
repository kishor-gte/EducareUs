'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  markLoggedOut,
  setAccessToken,
  setUnauthorizedHandler,
} from '@/lib/api-client';
import { authService } from '@/services/auth.service';
import type { AuthSessionResponse, AuthUserSummary } from '@/types/api';

interface AuthContextValue {
  user: AuthUserSummary | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setAuthenticatedSession: (session: AuthSessionResponse) => void;
  refreshUser: () => Promise<AuthUserSummary | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

let restorePromise: Promise<AuthUserSummary | null> | null = null;

const SESSION_HINT_KEY = 'educareus_has_session';

function setSessionHint(active: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (active) {
      window.localStorage.setItem(SESSION_HINT_KEY, '1');
    } else {
      window.localStorage.removeItem(SESSION_HINT_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function hasSessionHint(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

function restoreSessionOnce(): Promise<AuthUserSummary | null> {
  if (!hasSessionHint()) {
    return Promise.resolve(null);
  }
  if (!restorePromise) {
    restorePromise = (async () => {
      try {
        const refreshed = await authService.refresh();
        if (refreshed?.accessToken) {
          return await authService.getMe();
        }
        setSessionHint(false);
        return null;
      } catch {
        setSessionHint(false);
        return null;
      }
    })();
  }
  return restorePromise;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const clearPrivateQueries = useCallback(() => {
    queryClient.removeQueries({
      predicate: (q) => !String(q.queryKey[0] ?? '').startsWith('public'),
    });
  }, [queryClient]);

  const refreshUser = useCallback(async (): Promise<AuthUserSummary | null> => {
    try {
      const me = await authService.getMe();
      setUser(me);
      return me;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      restorePromise = null;
      setSessionHint(false);
      setAccessToken(null);
      setUser(null);
      clearPrivateQueries();
    });

    let active = true;
    void restoreSessionOnce().then((me) => {
      if (active) {
        setUser(me);
        setIsLoading(false);
      }
    });
    return () => {
      active = false;
      setUnauthorizedHandler(null);
    };
  }, [clearPrivateQueries]);

  const setAuthenticatedSession = useCallback(
    (session: AuthSessionResponse) => {
      clearPrivateQueries();
      setSessionHint(true);
      restorePromise = Promise.resolve(session.user);
      setAccessToken(session.accessToken);
      setUser(session.user);
    },
    [clearPrivateQueries],
  );

  const logout = useCallback(async () => {
    markLoggedOut(true);
    setSessionHint(false);
    await queryClient.cancelQueries();
    try {
      await authService.logout();
    } finally {
      restorePromise = null;
      setAccessToken(null);
      setUser(null);
      clearPrivateQueries();
    }
  }, [clearPrivateQueries]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      setAuthenticatedSession,
      refreshUser,
      logout,
    }),
    [user, isLoading, setAuthenticatedSession, refreshUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
