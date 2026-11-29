import { Injectable } from '@nestjs/common';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

@Injectable()
export class PasswordService {
  private deriveKey(password: string, salt: Buffer): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      scrypt(
        password,
        salt,
        64,
        {
          N: 2 ** 17,
          r: 8,
          p: 1,
          maxmem: 256 * 1024 * 1024,
        },
        (error, key) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(key);
        },
      );
    });
  }

  async hash(password: string): Promise<string> {
    const salt = randomBytes(16);
    const key = await this.deriveKey(password, salt);

    return ['scrypt', salt.toString('hex'), key.toString('hex')].join(':');
  }

  async verify(password: string, storedHash: string): Promise<boolean> {
    const [algorithm, saltHex, hashHex] = storedHash.split(':');

    if (
      algorithm !== 'scrypt' ||
      !saltHex ||
      !hashHex ||
      !/^[a-f0-9]{32}$/.test(saltHex) ||
      !/^[a-f0-9]{128}$/.test(hashHex)
    ) {
      return false;
    }

    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(hashHex, 'hex');
    const actual = await this.deriveKey(password, salt);

    return timingSafeEqual(actual, expected);
  }
}
