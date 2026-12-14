import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from 'node:crypto';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CryptoService {
  sha256(value: string): string {
    return createHash('sha256').update(value, 'utf8').digest('hex');
  }

  hmacSha256(value: string, secret: string): string {
    return createHmac('sha256', secret).update(value, 'utf8').digest('hex');
  }

  timingSafeEqualHex(hexA: string, hexB: string): boolean {
    if (hexA.length !== hexB.length) {
      return false;
    }
    const bufA = Buffer.from(hexA, 'hex');
    const bufB = Buffer.from(hexB, 'hex');
    if (bufA.length !== bufB.length) {
      return false;
    }
    return timingSafeEqual(bufA, bufB);
  }

  generateSecureToken(byteLength = 32): string {
    return randomBytes(byteLength).toString('base64url');
  }

  generateNumericOtp(digits = 6): string {
    let result = '';
    for (let i = 0; i < digits; i += 1) {
      result += randomInt(0, 10).toString();
    }
    return result;
  }

  encryptAesGcm(plaintext: string, keyMaterial: string): string {
    const key = createHash('sha256').update(keyMaterial, 'utf8').digest();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
  }

  decryptAesGcm(encodedCiphertext: string, keyMaterial: string): string {
    const parts = encodedCiphertext.split(':');
    if (parts.length !== 3) {
      throw new Error('Malformed encrypted payload');
    }
    const [ivHex, authTagHex, cipherHex] = parts;
    const key = createHash('sha256').update(keyMaterial, 'utf8').digest();
    const decipher = createDecipheriv(
      'aes-256-gcm',
      key,
      Buffer.from(ivHex, 'hex'),
    );
    decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(cipherHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  }
}
