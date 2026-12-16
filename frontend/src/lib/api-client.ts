import { getApiBaseUrl } from '@/lib/env';
import type {
  ApiErrorResponse,
  ApiPaginatedResponse,
  ApiSuccessResponse,
} from '@/types/api';

export class ApiClientError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly errors?: ApiErrorResponse['errors'];
  readonly correlationId?: string;

  constructor(payload: ApiErrorResponse) {
    super(payload.message);
    this.name = 'ApiClientError';
    this.statusCode = payload.statusCode;
    this.code = payload.code;
    this.errors = payload.errors;
    this.correlationId = payload.correlationId;
  }
}

let inMemoryAccessToken: string | null = null;
let refreshInFlight: Promise<string | null> | null = null;
let unauthorizedHandler: (() => void) | null = null;
let explicitlyLoggedOut = false;
const accessTokenListeners = new Set<(token: string | null) => void>();

export function markLoggedOut(loggedOut: boolean): void {
  explicitlyLoggedOut = loggedOut;
}

export function setAccessToken(token: string | null): void {
  if (token) {
    explicitlyLoggedOut = false;
  }
  inMemoryAccessToken = token;
  accessTokenListeners.forEach((listener) => {
    try {
      listener(token);
    } catch {
      // ignore subscriber errors
    }
  });
}

export function subscribeAccessToken(
  listener: (token: string | null) => void,
): () => void {
  accessTokenListeners.add(listener);
  return () => {
    accessTokenListeners.delete(listener);
  };
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

const NO_REFRESH_PATHS = [
  '/auth/refresh',
  '/auth/student/login',
  '/auth/student/login/otp',
  '/auth/counselor/login',
  '/auth/admin/login',
  '/auth/admin/mfa/verify',
  '/auth/register/student',
  '/auth/otp/verify',
];

export async function refreshAccessToken(): Promise<string | null> {
  if (explicitlyLoggedOut) {
    return null;
  }
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    try {
      const response = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      if (!response.ok) {
        setAccessToken(null);
        return null;
      }

      const json = (await response.json()) as ApiSuccessResponse<{
        accessToken: string;
      }>;
      const nextToken = json.data?.accessToken ?? null;
      setAccessToken(nextToken);
      return nextToken;
    } catch {
      setAccessToken(null);
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuthRefresh?: boolean } = {},
): Promise<T> {
  const { skipAuthRefresh = false, headers, ...rest } = options;

  const buildHeaders = (): HeadersInit => ({
    'Content-Type': 'application/json',
    ...(inMemoryAccessToken
      ? { Authorization: `Bearer ${inMemoryAccessToken}` }
      : {}),
    ...(headers ?? {}),
  });

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...rest,
      credentials: 'include',
      headers: buildHeaders(),
    });
  } catch {
    throw new ApiClientError({
      success: false,
      statusCode: 0,
      code: 'NETWORK_ERROR',
      message:
        'Unable to reach EducareUs API. Please check your connection and try again.',
    });
  }

  const canAttemptRefresh =
    !skipAuthRefresh &&
    !explicitlyLoggedOut &&
    response.status === 401 &&
    !NO_REFRESH_PATHS.some((p) => path.startsWith(p));

  if (canAttemptRefresh) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      response = await fetch(`${getApiBaseUrl()}${path}`, {
        ...rest,
        credentials: 'include',
        headers: buildHeaders(),
      });
    } else if (unauthorizedHandler) {
      unauthorizedHandler();
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    const errPayload = parsed as Partial<ApiErrorResponse> | null;
    throw new ApiClientError({
      success: false,
      statusCode: errPayload?.statusCode ?? response.status,
      code: errPayload?.code ?? 'HTTP_ERROR',
      message:
        errPayload?.message ?? `Request failed with status ${response.status}`,
      errors: errPayload?.errors,
      correlationId: errPayload?.correlationId,
    });
  }

  return parsed as T;
}

export async function apiData<T>(
  path: string,
  options?: RequestInit & { skipAuthRefresh?: boolean },
): Promise<T> {
  const res = await apiRequest<ApiSuccessResponse<T>>(path, options);
  return res.data;
}

export async function apiPaginated<T>(
  path: string,
  options?: RequestInit & { skipAuthRefresh?: boolean },
): Promise<ApiPaginatedResponse<T>> {
  return apiRequest<ApiPaginatedResponse<T>>(path, options);
}
