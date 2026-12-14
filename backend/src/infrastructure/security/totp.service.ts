import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function encodeBase32(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = '';

  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

function decodeBase32(encoded: string): Buffer {
  const cleaned = encoded.toUpperCase().replace(/=+$/g, '').replace(/\s+/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const char of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) {
      throw new Error('Invalid Base32 character in TOTP secret');
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

@Injectable()
export class TotpService {
  private readonly stepSeconds = 30;
  private readonly digits = 6;

  generateSecret(byteLength = 20): string {
    return encodeBase32(randomBytes(byteLength));
  }

  buildOtpAuthUri(
    accountLabel: string,
    secret: string,
    issuer = 'EducareUs',
  ): string {
    const encodedIssuer = encodeURIComponent(issuer);
    const encodedLabel = encodeURIComponent(`${issuer}:${accountLabel}`);
    return `otpauth://totp/${encodedLabel}?secret=${secret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=${this.digits}&period=${this.stepSeconds}`;
  }

  generateTokenAtCounter(secret: string, counter: number): string {
    const key = decodeBase32(secret);
    const counterBuf = Buffer.alloc(8);
    counterBuf.writeBigUInt64BE(BigInt(counter));

    const hmac = createHmac('sha1', key).update(counterBuf).digest();
    const offset = hmac[hmac.length - 1] & 0x0f;
    const binaryCode =
      ((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff);

    const otp = binaryCode % 10 ** this.digits;
    return otp.toString().padStart(this.digits, '0');
  }

  verifyToken(
    secret: string,
    token: string,
    window = 1,
    nowMs = Date.now(),
  ): { valid: boolean; matchedCounter?: number } {
    if (!/^\d{6}$/.test(token)) {
      return { valid: false };
    }

    const currentCounter = Math.floor(nowMs / 1000 / this.stepSeconds);

    for (let offset = -window; offset <= window; offset += 1) {
      const counter = currentCounter + offset;
      const expected = this.generateTokenAtCounter(secret, counter);
      const a = Buffer.from(expected, 'utf8');
      const b = Buffer.from(token, 'utf8');
      if (a.length === b.length && timingSafeEqual(a, b)) {
        return { valid: true, matchedCounter: counter };
      }
    }

    return { valid: false };
  }

  generateRecoveryCodes(count = 8): string[] {
    const codes: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const raw = randomBytes(5).toString('hex').toUpperCase();
      codes.push(`${raw.slice(0, 5)}-${raw.slice(5, 10)}`);
    }
    return codes;
  }
}
