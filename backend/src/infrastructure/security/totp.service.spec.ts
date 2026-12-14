import { TotpService } from './totp.service';

describe('TotpService', () => {
  const service = new TotpService();

  it('generates valid Base32 secret and otpauth URI', () => {
    const secret = service.generateSecret();
    expect(secret).toMatch(/^[A-Z2-7]+$/);
    const uri = service.buildOtpAuthUri('admin@educareus.in', secret);
    expect(uri).toContain('otpauth://totp/');
    expect(uri).toContain(`secret=${secret}`);
    expect(uri).toContain('issuer=EducareUs');
  });

  it('verifies generated tokens within valid window and rejects wrong codes', () => {
    const secret = service.generateSecret();
    const fixedMs = 1765400000000;
    const counter = Math.floor(fixedMs / 1000 / 30);
    const token = service.generateTokenAtCounter(secret, counter);

    const match = service.verifyToken(secret, token, 1, fixedMs);
    expect(match.valid).toBe(true);
    expect(match.matchedCounter).toBe(counter);

    const wrong = service.verifyToken(secret, '000000', 0, fixedMs);
    if (token !== '000000') {
      expect(wrong.valid).toBe(false);
    }

    const malformed = service.verifyToken(secret, 'abc', 1, fixedMs);
    expect(malformed.valid).toBe(false);
  });
});
