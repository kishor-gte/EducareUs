import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '../../../common';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  'metadata.google.internal',
  '169.254.169.254',
]);

export function isPrivateOrReservedIp(ip: string): boolean {
  if (ip === '::1' || ip === '::') return true;
  if (ip.toLowerCase().startsWith('fe80:')) return true; // IPv6 link-local
  if (ip.toLowerCase().startsWith('fc') || ip.toLowerCase().startsWith('fd')) {
    return true; // IPv6 ULA
  }

  const normalized = ip.startsWith('::ffff:') ? ip.slice(7) : ip;
  const parts = normalized.split('.').map(Number);
  if (
    parts.length !== 4 ||
    parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)
  ) {
    return false;
  }

  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT

  return false;
}

@Injectable()
export class UrlSecurityService {
  async assertSafePublicUrl(rawUrl: string): Promise<URL> {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl.trim());
    } catch {
      throw new AppException('Invalid URL format', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new AppException('Only HTTP and HTTPS URLs are permitted', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    const hostname = parsed.hostname.toLowerCase();
    if (
      BLOCKED_HOSTNAMES.has(hostname) ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.internal')
    ) {
      throw new AppException(
        'Access to local or internal network hosts is forbidden',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    if (isIP(hostname) && isPrivateOrReservedIp(hostname)) {
      throw new AppException('Access to private IP addresses is forbidden', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    try {
      const resolved = await lookup(hostname, { all: true });
      for (const entry of resolved) {
        if (isPrivateOrReservedIp(entry.address)) {
          throw new AppException(
            'URL resolves to a restricted private or internal IP address',
            {
              statusCode: HttpStatus.BAD_REQUEST,
              code: ErrorCode.BAD_REQUEST,
            },
          );
        }
      }
    } catch (err) {
      if (err instanceof AppException) throw err;
      throw new AppException('Unable to resolve target URL hostname', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    return parsed;
  }

  extractDomain(rawUrl: string): string {
    try {
      return new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, '');
    } catch {
      return '';
    }
  }
}
