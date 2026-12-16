const configuredApiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';
const configuredSocketUrl = process.env.NEXT_PUBLIC_SOCKET_URL ?? '';

export const publicEnv = {
  apiBaseUrl: configuredApiBaseUrl,
} as const;

function isLoopbackHostname(hostname: string): boolean {
  return (
    hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1'
  );
}

function pointsToLocalhost(url: string): boolean {
  try {
    return isLoopbackHostname(new URL(url).hostname);
  } catch {
    return false;
  }
}

export function getApiBaseUrl(): string {
  if (
    typeof window !== 'undefined' &&
    !isLoopbackHostname(window.location.hostname) &&
    pointsToLocalhost(configuredApiBaseUrl)
  ) {
    return '/api/v1';
  }
  return configuredApiBaseUrl;
}

export function getApiOrigin(): string {
  if (
    typeof window !== 'undefined' &&
    !isLoopbackHostname(window.location.hostname) &&
    pointsToLocalhost(configuredApiBaseUrl)
  ) {
    return '';
  }
  return configuredApiBaseUrl.replace(/\/api\/v1\/?$/, '');
}

export function getSocketOrigin(): string {
  if (configuredSocketUrl) {
    return configuredSocketUrl.replace(/\/+$/, '');
  }
  if (
    typeof window !== 'undefined' &&
    !isLoopbackHostname(window.location.hostname) &&
    pointsToLocalhost(configuredApiBaseUrl)
  ) {
    return window.location.origin;
  }
  try {
    return new URL(configuredApiBaseUrl).origin;
  } catch {
    return 'http://localhost:4000';
  }
}
