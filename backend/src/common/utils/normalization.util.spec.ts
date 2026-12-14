import {
  normalizeEmail,
  normalizeIndianMobile,
  redactSensitiveMetadata,
  validatePasswordPolicy,
} from './normalization.util';

describe('normalization.util', () => {
  describe('normalizeEmail', () => {
    it('trims and lowercases valid email addresses', () => {
      expect(normalizeEmail('  Student.Name@Example.IN  ')).toBe(
        'student.name@example.in',
      );
    });

    it('rejects malformed email addresses', () => {
      expect(() => normalizeEmail('not-an-email')).toThrow();
      expect(() => normalizeEmail('')).toThrow();
    });
  });

  describe('normalizeIndianMobile', () => {
    it('normalises 10-digit, +91, 91, and 0-prefixed Indian mobile numbers to E.164', () => {
      expect(normalizeIndianMobile('9876543210')).toBe('+919876543210');
      expect(normalizeIndianMobile('+91 98765-43210')).toBe('+919876543210');
      expect(normalizeIndianMobile('919876543210')).toBe('+919876543210');
      expect(normalizeIndianMobile('08765432109')).toBe('+918765432109');
    });

    it('rejects invalid prefixes and incorrect lengths', () => {
      expect(() => normalizeIndianMobile('5876543210')).toThrow();
      expect(() => normalizeIndianMobile('98765432')).toThrow();
      expect(() => normalizeIndianMobile('1234567890')).toThrow();
    });
  });

  describe('validatePasswordPolicy', () => {
    it('accepts strong passphrases meeting policy', () => {
      expect(() =>
        validatePasswordPolicy('EducareUs@2026!Secure'),
      ).not.toThrow();
    });

    it('rejects weak passwords without uppercase, digit, or symbol', () => {
      expect(() => validatePasswordPolicy('weakpass')).toThrow();
      expect(() => validatePasswordPolicy('Short1!')).toThrow();
      expect(() => validatePasswordPolicy('a'.repeat(129) + 'A1!')).toThrow();
    });
  });

  describe('redactSensitiveMetadata', () => {
    it('redacts secret/otp/token/password keys recursively', () => {
      const sanitized = redactSensitiveMetadata({
        userId: 'u-1',
        otp: '123456',
        nested: {
          refreshToken: 'secret-jwt',
          action: 'LOGIN',
        },
      });
      expect(sanitized).toEqual({
        userId: 'u-1',
        otp: '[REDACTED]',
        nested: {
          refreshToken: '[REDACTED]',
          action: 'LOGIN',
        },
      });
    });
  });
});
