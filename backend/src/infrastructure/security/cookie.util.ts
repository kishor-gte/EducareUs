import type { CookieOptions, Response } from 'express';
import {
  CSRF_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
} from '../../common/constants/app.constants';

export interface AuthCookieSettings {
  secure: boolean;
  sameSite: 'lax' | 'strict' | 'none';
  maxAgeMs: number;
}

export function setRefreshCookie(
  res: Response,
  refreshToken: string,
  settings: AuthCookieSettings,
): void {
  const options: CookieOptions = {
    httpOnly: true,
    secure: settings.secure,
    sameSite: settings.sameSite,
    path: '/api/v1/auth',
    maxAge: settings.maxAgeMs,
  };
  res.cookie(REFRESH_TOKEN_COOKIE_NAME, refreshToken, options);
}

export function clearRefreshCookie(
  res: Response,
  settings: Omit<AuthCookieSettings, 'maxAgeMs'>,
): void {
  res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, {
    httpOnly: true,
    secure: settings.secure,
    sameSite: settings.sameSite,
    path: '/api/v1/auth',
  });
}

export function setCsrfCookie(
  res: Response,
  csrfToken: string,
  settings: Omit<AuthCookieSettings, 'maxAgeMs'> & { maxAgeMs: number },
): void {
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure: settings.secure,
    sameSite: settings.sameSite,
    path: '/',
    maxAge: settings.maxAgeMs,
  });
}
