'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { setAccessToken, setUnauthorizedHandler } from '@/lib/api-client';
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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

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
      setAccessToken(null);
      setUser(null);
    });

    let active = true;
    async function restoreSession() {
      try {
        const refreshed = await authService.refresh();
        if (refreshed?.accessToken && active) {
          const me = await authService.getMe();
          if (active) {
            setUser(me);
          }
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();
    return () => {
      active = false;
      setUnauthorizedHandler(null);
    };
  }, []);

  const setAuthenticatedSession = useCallback(
    (session: AuthSessionResponse) => {
      setAccessToken(session.accessToken);
      setUser(session.user);
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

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
