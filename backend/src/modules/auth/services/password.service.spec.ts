import { PasswordService } from './password.service';

describe('PasswordService', () => {
  const service = new PasswordService();
  const password = 'TestPassword2026!';

  jest.setTimeout(30000);

  it('hashes passwords without storing plaintext', async () => {
    const hash = await service.hash(password);

    expect(hash).not.toBe(password);
    expect(hash).toMatch(/^scrypt:/);
  });

  it('verifies a correct password', async () => {
    const hash = await service.hash(password);

    await expect(service.verify(password, hash)).resolves.toBe(true);
  });

  it('rejects an incorrect password', async () => {
    const hash = await service.hash(password);

    await expect(service.verify('WrongPassword', hash)).resolves.toBe(false);
  });

  it('generates different hashes for identical passwords', async () => {
    const first = await service.hash(password);
    const second = await service.hash(password);

    expect(first).not.toBe(second);
  });

  it('rejects malformed hashes', async () => {
    await expect(service.verify(password, 'invalid-hash')).resolves.toBe(false);
  });
});
