import { existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

process.env.NODE_ENV = 'test';
process.env.DB_DATABASE = 'accounts_ledger_test';
process.env.REDIS_DB = '15';

process.env.JWT_ACCESS_SECRET = randomBytes(64).toString('hex');
process.env.AUTH_ACCESS_TTL_SECONDS = '300';
process.env.AUTH_IDLE_TTL_SECONDS = '300';
process.env.AUTH_SESSION_TTL_SECONDS = '1800';
