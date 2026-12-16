import { z } from 'zod';

export const INDIAN_MOBILE_REGEX = /^[6-9][0-9]{9}$/;

/**
 * Sanitizes raw user or pasted input into at most 10 numeric digits.
 * Handles pasted +91 / 91 / leading-0 prefixes cleanly.
 */
export function sanitizeIndianMobileInput(rawValue: string): string {
  const digitsOnly = rawValue.replace(/\D/g, '');
  if (digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
    return digitsOnly.slice(2, 12);
  }
  if (digitsOnly.length === 11 && digitsOnly.startsWith('0')) {
    return digitsOnly.slice(1, 11);
  }
  return digitsOnly.slice(0, 10);
}

/**
 * Returns an exact user-facing validation message or null when valid.
 */
export function validateIndianMobile(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Mobile number is required.';
  }
  if (!/^\d{10}$/.test(trimmed)) {
    return 'Enter a valid 10-digit Indian mobile number.';
  }
  if (!INDIAN_MOBILE_REGEX.test(trimmed)) {
    return 'Mobile number must start with 6, 7, 8 or 9.';
  }
  return null;
}

export const indianMobileSchema = z
  .string()
  .trim()
  .superRefine((val, ctx) => {
    const error = validateIndianMobile(val);
    if (error) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: error,
      });
    }
  });
