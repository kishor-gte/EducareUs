import { HttpStatus } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { ErrorCode } from '../enums/error-code.enum';
import { AppException } from '../exceptions/app.exception';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_MOBILE_10_DIGIT_REGEX = /^[6-9]\d{9}$/;

const SENSITIVE_KEY_PATTERNS = [
  'password',
  'passwordhash',
  'otp',
  'token',
  'accesstoken',
  'refreshtoken',
  'secret',
  'mfasecret',
  'recoverycode',
  'authorization',
  'cookie',
];

export function normalizeEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  if (!normalized || normalized.length > 255 || !EMAIL_REGEX.test(normalized)) {
    throw new AppException('Invalid email address format', {
      statusCode: HttpStatus.BAD_REQUEST,
      code: ErrorCode.VALIDATION_ERROR,
      errors: [{ field: 'email', messages: ['Invalid email address format'] }],
    });
  }
  return normalized;
}

export function normalizeIndianMobile(rawMobile: string): string {
  const cleaned = rawMobile.replace(/[\s()-]/g, '').trim();
  let digits10 = cleaned;

  if (cleaned.startsWith('+91')) {
    digits10 = cleaned.slice(3);
  } else if (cleaned.startsWith('91') && cleaned.length === 12) {
    digits10 = cleaned.slice(2);
  } else if (cleaned.startsWith('0') && cleaned.length === 11) {
    digits10 = cleaned.slice(1);
  }

  if (!INDIAN_MOBILE_10_DIGIT_REGEX.test(digits10)) {
    throw new AppException(
      'Invalid Indian mobile number. Provide a valid 10-digit Indian mobile number.',
      {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
        errors: [
          {
            field: 'mobileNumber',
            messages: [
              'Must be a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9',
            ],
          },
        ],
      },
    );
  }

  return `+91${digits10}`;
}

export function validatePasswordPolicy(
  password: string,
  field = 'password',
): void {
  const violations: string[] = [];

  if (typeof password !== 'string' || password.length < 8) {
    violations.push('Password must be at least 8 characters long');
  }
  if (typeof password === 'string' && password.length > 128) {
    violations.push('Password must not exceed 128 characters');
  }
  if (!/[A-Z]/.test(password)) {
    violations.push('Password must contain at least one uppercase letter');
  }
  if (!/[a-z]/.test(password)) {
    violations.push('Password must contain at least one lowercase letter');
  }
  if (!/\d/.test(password)) {
    violations.push('Password must contain at least one digit');
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    violations.push('Password must contain at least one special character');
  }

  if (violations.length > 0) {
    throw new AppException(
      'Password does not meet security policy requirements',
      {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
        errors: [{ field, messages: violations }],
      },
    );
  }
}

export function hashIdentifier(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function maskMobileNumber(
  mobileNumber: string | null | undefined,
): string | null {
  if (!mobileNumber || mobileNumber.length < 4) {
    return null;
  }
  return `${'*'.repeat(Math.max(0, mobileNumber.length - 4))}${mobileNumber.slice(-4)}`;
}

export function parseDurationToMs(duration: string, defaultMs: number): number {
  const trimmed = duration.trim().toLowerCase();
  const match = /^(\d+)(ms|s|m|h|d)$/.exec(trimmed);
  if (!match) {
    return defaultMs;
  }

  const amount = Number(match[1]);
  const unit = match[2];

  switch (unit) {
    case 'ms':
      return amount;
    case 's':
      return amount * 1000;
    case 'm':
      return amount * 60 * 1000;
    case 'h':
      return amount * 60 * 60 * 1000;
    case 'd':
      return amount * 24 * 60 * 60 * 1000;
    default:
      return defaultMs;
  }
}

export function redactSensitiveMetadata(
  input: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
  if (!input) {
    return undefined;
  }

  const sanitize = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      return value.map(sanitize);
    }
    if (value && typeof value === 'object' && !(value instanceof Date)) {
      const output: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        const lowerKey = k.toLowerCase();
        const isSensitive = SENSITIVE_KEY_PATTERNS.some((pattern) =>
          lowerKey.includes(pattern),
        );
        output[k] = isSensitive ? '[REDACTED]' : sanitize(v);
      }
      return output;
    }
    return value;
  };

  return sanitize(input) as Record<string, unknown>;
}
