import { PasswordService } from './password.service';

describe('PasswordService', () => {
  const service = new PasswordService();

  it('hashes strong passwords using Argon2id and verifies accurately', async () => {
    const hash = await service.hash('EducareUs@2026Strong');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    await expect(service.verify(hash, 'EducareUs@2026Strong')).resolves.toBe(
      true,
    );
    await expect(service.verify(hash, 'WrongPassword@2026')).resolves.toBe(
      false,
    );
  });

  it('rejects weak passwords during hashing and rejects overlong verification inputs without silent truncation', async () => {
    await expect(service.hash('weak')).rejects.toThrow();
    const hash = await service.hash('EducareUs@2026Strong');
    await expect(service.verify(hash, 'A'.repeat(129))).rejects.toThrow();
  });
});
