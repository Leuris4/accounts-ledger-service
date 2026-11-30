import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module';
import { RedisService } from '../src/common/redis/redis.service';
import { AccountsService } from '../src/modules/accounts/accounts.service';
import { Account } from '../src/modules/accounts/entities/account.entity';
import { createValidationPipe } from '../src/common/pipes/validation.pipe';

interface GraphQLResponse<T> {
  data?: T | null;
  errors?: {
    message: string;
  }[];
}

interface Tokens {
  accessToken: string;
  refreshToken: string;
}

interface Balance {
  balance: string;
  totalCredits: string;
  totalDebits: string;
}

interface Movement {
  id: string;
  amount: string;
  type: 'CREDIT' | 'DEBIT';
}

interface TransactionPage {
  items: Movement[];
  total: number;
  totalPages: number;
  hasNextPage: boolean;
}

describe('Accounts & Ledger Service (e2e)', () => {
  jest.setTimeout(60000);

  let app: INestApplication<App>;
  let dataSource: DataSource;

  let owner: Tokens;
  let otherUser: Tokens;

  const password = 'TestPassword2026!';
  const ownerEmail = `${randomUUID()}@example.com`;
  const otherEmail = `${randomUUID()}@example.com`;

  async function graphql<T = Record<string, unknown>>(
    query: string,
    variables: Record<string, unknown> = {},
    token?: string,
  ): Promise<GraphQLResponse<T>> {
    const httpRequest = request(app.getHttpServer())
      .post('/graphql')
      .set('Content-Type', 'application/json');

    if (token) {
      httpRequest.set('Authorization', `Bearer ${token}`);
    }

    const response = await httpRequest.send({
      query,
      variables,
    });

    expect(response.status).toBe(200);

    return response.body as GraphQLResponse<T>;
  }

  function success<T>(response: GraphQLResponse<T>): T {
    if (response.errors?.length || !response.data) {
      throw new Error(
        response.errors?.map((error) => error.message).join(', ') ??
          'Missing GraphQL response data',
      );
    }

    return response.data;
  }

  async function register(email: string) {
    return graphql(
      `
        mutation Register($input: RegisterInput!) {
          register(input: $input) {
            id
            email
            firstName
          }
        }
      `,
      {
        input: {
          firstName: 'Test',
          lastName: 'User',
          email,
          password,
          birthDate: '1998-05-20',
        },
      },
    );
  }

  async function login(email: string): Promise<Tokens> {
    const response = await graphql<{ login: Tokens }>(
      `
        mutation Login($input: LoginInput!) {
          login(input: $input) {
            accessToken
            refreshToken
          }
        }
      `,
      {
        input: { email, password },
      },
    );

    return success(response).login;
  }

  async function createAccount(token: string, initialDeposit = '0.00'): Promise<string> {
    const response = await graphql<{
      createAccount: { id: string; balance: string };
    }>(
      `
        mutation Create($input: CreateAccountInput!) {
          createAccount(input: $input) {
            id
            balance
          }
        }
      `,
      {
        input: { initialDeposit },
      },
      token,
    );

    return success(response).createAccount.id;
  }

  async function movement(
    token: string,
    accountId: string,
    amount: string,
    type: 'CREDIT' | 'DEBIT',
    idempotencyKey = randomUUID(),
  ) {
    return graphql<{ createTransaction: Movement }>(
      `
        mutation Move($input: CreateTransactionInput!) {
          createTransaction(input: $input) {
            id
            amount
            type
          }
        }
      `,
      {
        input: {
          accountId,
          amount,
          type,
          idempotencyKey,
        },
      },
      token,
    );
  }

  async function getBalance(token: string, accountId: string): Promise<Balance> {
    const response = await graphql<{ accountBalance: Balance }>(
      `
        query Balance($accountId: ID!) {
          accountBalance(accountId: $accountId) {
            balance
            totalCredits
            totalDebits
          }
        }
      `,
      { accountId },
      token,
    );

    return success(response).accountBalance;
  }

  async function listTransactions(
    token: string,
    accountId: string,
    filters: Record<string, unknown> = {},
  ) {
    return graphql<{ transactions: TransactionPage }>(
      `
        query Transactions($input: TransactionsInput!) {
          transactions(input: $input) {
            items {
              id
              amount
              type
            }
            total
            totalPages
            hasNextPage
          }
        }
      `,
      {
        input: { ...filters, accountId },
      },
      token,
    );
  }

  async function refresh(refreshToken: string) {
    return graphql<{ refreshToken: Tokens }>(
      `
        mutation Refresh($token: String!) {
          refreshToken(refreshToken: $token) {
            accessToken
            refreshToken
          }
        }
      `,
      { token: refreshToken },
    );
  }

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<INestApplication<App>>();

    app.useGlobalPipes(createValidationPipe());

    dataSource = app.get(DataSource);

    // Prevent accidentally running against the development database.
    if (
      dataSource.options.type !== 'postgres' ||
      dataSource.options.database !== 'accounts_ledger_test'
    ) {
      throw new Error('Unsafe test database configuration');
    }

    await dataSource.runMigrations();
    await app.listen(0, '127.0.0.1');

    success(await register(ownerEmail));
    success(await register(otherEmail));

    owner = await login(ownerEmail);
    otherUser = await login(otherEmail);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('Authentication', () => {
    it('rejects duplicate registrations', async () => {
      const result = await register(ownerEmail);

      expect(result.errors?.[0]?.message).toContain('Email already registered');
    });

    it('rejects invalid credentials', async () => {
      const result = await graphql(
        `
          mutation Login($input: LoginInput!) {
            login(input: $input) {
              accessToken
            }
          }
        `,
        {
          input: {
            email: ownerEmail,
            password: 'WrongPassword',
          },
        },
      );

      expect(result.errors?.[0]?.message).toContain('Invalid credentials');
    });

    it('rejects protected requests without authentication', async () => {
      const result = await graphql(`
        query {
          me {
            id
          }
        }
      `);

      expect(result.errors).toBeDefined();
    });

    it('returns the authenticated user', async () => {
      const result = await graphql<{
        me: { email: string };
      }>(
        `
          query {
            me {
              email
            }
          }
        `,
        {},
        owner.accessToken,
      );

      expect(success(result).me.email).toBe(ownerEmail);
    });

    it('rotates refresh tokens and rejects reuse', async () => {
      const original = await login(ownerEmail);

      const rotated = success(await refresh(original.refreshToken)).refreshToken;

      expect(rotated.refreshToken).not.toBe(original.refreshToken);

      const reused = await refresh(original.refreshToken);

      expect(reused.errors).toBeDefined();
    });

    it('revokes access tokens after logout', async () => {
      const tokens = await login(ownerEmail);

      const result = await graphql<{ logout: boolean }>(
        `
          mutation {
            logout
          }
        `,
        {},
        tokens.accessToken,
      );

      expect(success(result).logout).toBe(true);

      const me = await graphql(
        `
          query {
            me {
              id
            }
          }
        `,
        {},
        tokens.accessToken,
      );

      expect(me.errors).toBeDefined();
    });

    it('rejects access after the Redis session expires', async () => {
      const tokens = await login(ownerEmail);

      const sessionId = tokens.refreshToken.split('.')[0];

      const redis = app.get(RedisService).client;

      await redis.pexpire(`auth:session:${sessionId}`, 10);

      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(await redis.pttl(`auth:session:${sessionId}`)).toBe(-2);

      const result = await graphql(
        `
          query {
            me {
              id
            }
          }
        `,
        {},
        tokens.accessToken,
      );

      expect(result.errors).toBeDefined();
    });
  });

  describe('Accounts', () => {
    it('creates an account without an initial deposit', async () => {
      const accountId = await createAccount(owner.accessToken);

      expect(await getBalance(owner.accessToken, accountId)).toEqual({
        balance: '0.00',
        totalCredits: '0.00',
        totalDebits: '0.00',
      });
    });

    it('records the initial deposit in the ledger', async () => {
      const accountId = await createAccount(owner.accessToken, '1000.25');

      expect(await getBalance(owner.accessToken, accountId)).toEqual({
        balance: '1000.25',
        totalCredits: '1000.25',
        totalDebits: '0.00',
      });

      const result = success(await listTransactions(owner.accessToken, accountId)).transactions;

      expect(result.total).toBe(1);
      expect(result.items[0].type).toBe('CREDIT');
      expect(result.items[0].amount).toBe('1000.25');
    });

    it('prevents access to another user account', async () => {
      const accountId = await createAccount(owner.accessToken);

      const result = await graphql(
        `
          query Account($id: ID!) {
            account(accountId: $id) {
              id
            }
          }
        `,
        { id: accountId },
        otherUser.accessToken,
      );

      expect(result.errors?.[0]?.message).toContain('Account not found');

      const foreignMovement = await movement(otherUser.accessToken, accountId, '100.00', 'CREDIT');

      expect(foreignMovement.errors?.[0]?.message).toContain('Account not found');

      const foreignList = await listTransactions(otherUser.accessToken, accountId);

      expect(foreignList.errors?.[0]?.message).toContain('Account not found');

      const ownAccounts = success(
        await graphql<{ accounts: { id: string }[] }>(
          `
            query {
              accounts {
                id
              }
            }
          `,
          {},
          otherUser.accessToken,
        ),
      ).accounts;

      expect(ownAccounts.some((account) => account.id === accountId)).toBe(false);
    });
    it('retries account creation after an account number collision', async () => {
      const existingId = await createAccount(owner.accessToken);

      const existing = await dataSource.getRepository(Account).findOneByOrFail({ id: existingId });

      const service = app.get(AccountsService);

      const generator = service as unknown as {
        generateAccountNumber(): string;
      };

      const spy = jest
        .spyOn(generator, 'generateAccountNumber')
        .mockReturnValueOnce(existing.accountNumber);

      try {
        const newId = await createAccount(owner.accessToken, '100.00');

        const created = await dataSource.getRepository(Account).findOneByOrFail({ id: newId });

        expect(spy).toHaveBeenCalledTimes(2);
        expect(created.accountNumber).not.toBe(existing.accountNumber);

        expect(await getBalance(owner.accessToken, newId)).toEqual({
          balance: '100.00',
          totalCredits: '100.00',
          totalDebits: '0.00',
        });
      } finally {
        spy.mockRestore();
      }
    });
  });

  describe('Ledger', () => {
    it('processes credits and debits with consistent balances', async () => {
      const accountId = await createAccount(owner.accessToken, '1000.00');

      success(await movement(owner.accessToken, accountId, '250.25', 'CREDIT'));

      success(await movement(owner.accessToken, accountId, '100.10', 'DEBIT'));

      expect(await getBalance(owner.accessToken, accountId)).toEqual({
        balance: '1150.15',
        totalCredits: '1250.25',
        totalDebits: '100.10',
      });
    });

    it('rejects insufficient balance without changing the ledger', async () => {
      const accountId = await createAccount(owner.accessToken, '100.00');

      const result = await movement(owner.accessToken, accountId, '200.00', 'DEBIT');

      expect(result.errors?.[0]?.message).toContain('Insufficient balance');

      expect(await getBalance(owner.accessToken, accountId)).toEqual({
        balance: '100.00',
        totalCredits: '100.00',
        totalDebits: '0.00',
      });

      expect(success(await listTransactions(owner.accessToken, accountId)).transactions.total).toBe(
        1,
      );
    });

    it.each(['0', '-10', '100.123', 'NaN'])(
      'rejects invalid transaction amount %s',
      async (amount) => {
        const accountId = await createAccount(owner.accessToken);

        const result = await movement(owner.accessToken, accountId, amount, 'CREDIT');

        expect(result.errors).toBeDefined();

        expect(await getBalance(owner.accessToken, accountId)).toEqual({
          balance: '0.00',
          totalCredits: '0.00',
          totalDebits: '0.00',
        });
      },
    );

    it('prevents duplicate operations using idempotency keys', async () => {
      const accountId = await createAccount(owner.accessToken);
      const key = randomUUID();

      const first = success(
        await movement(owner.accessToken, accountId, '100.00', 'CREDIT', key),
      ).createTransaction;

      const repeated = success(
        await movement(owner.accessToken, accountId, '100', 'CREDIT', key),
      ).createTransaction;

      expect(repeated.id).toBe(first.id);

      const conflicting = await movement(owner.accessToken, accountId, '200.00', 'CREDIT', key);

      expect(conflicting.errors?.[0]?.message).toContain('Idempotency key');

      expect(await getBalance(owner.accessToken, accountId)).toEqual({
        balance: '100.00',
        totalCredits: '100.00',
        totalDebits: '0.00',
      });
    });

    it('prevents overdrafts during concurrent debits', async () => {
      const accountId = await createAccount(owner.accessToken, '1000.00');

      const results = await Promise.all([
        movement(owner.accessToken, accountId, '800.00', 'DEBIT'),
        movement(owner.accessToken, accountId, '800.00', 'DEBIT'),
      ]);

      const successful = results.filter((result) => result.data?.createTransaction);

      const rejected = results.filter((result) =>
        result.errors?.some((error) => error.message.includes('Insufficient balance')),
      );

      expect(successful).toHaveLength(1);
      expect(rejected).toHaveLength(1);

      expect(await getBalance(owner.accessToken, accountId)).toEqual({
        balance: '200.00',
        totalCredits: '1000.00',
        totalDebits: '800.00',
      });
    });

    it('prevents duplicate concurrent credits', async () => {
      const accountId = await createAccount(owner.accessToken);
      const key = randomUUID();

      const results = await Promise.all([
        movement(owner.accessToken, accountId, '500.00', 'CREDIT', key),
        movement(owner.accessToken, accountId, '500.00', 'CREDIT', key),
      ]);

      const first = success(results[0]).createTransaction;
      const second = success(results[1]).createTransaction;

      expect(first.id).toBe(second.id);

      expect(await getBalance(owner.accessToken, accountId)).toEqual({
        balance: '500.00',
        totalCredits: '500.00',
        totalDebits: '0.00',
      });

      expect(success(await listTransactions(owner.accessToken, accountId)).transactions.total).toBe(
        1,
      );
    });

    it('rolls back a transaction when the balance update fails', async () => {
      const accountId = await createAccount(owner.accessToken, '1000.00');

      const constraint = `test_rollback_${randomUUID().replace(/-/g, '')}`;

      // Test-only constraint: deliberately force the UPDATE to fail.
      await dataSource.query(`
        ALTER TABLE accounts
        ADD CONSTRAINT "${constraint}"
        CHECK ("id" <> '${accountId}'::uuid OR balance <= 1000)
      `);

      try {
        const result = await movement(owner.accessToken, accountId, '100.00', 'CREDIT');

        expect(result.errors).toBeDefined();

        expect(await getBalance(owner.accessToken, accountId)).toEqual({
          balance: '1000.00',
          totalCredits: '1000.00',
          totalDebits: '0.00',
        });

        const transactions = success(
          await listTransactions(owner.accessToken, accountId),
        ).transactions;

        expect(transactions.total).toBe(1);
      } finally {
        await dataSource.query(`
          ALTER TABLE accounts
          DROP CONSTRAINT "${constraint}"
        `);
      }
    });

    it('filters and paginates transaction history', async () => {
      const fromDate = new Date(Date.now() - 60000).toISOString();
      const accountId = await createAccount(owner.accessToken, '1000.00');

      success(await movement(owner.accessToken, accountId, '100.00', 'CREDIT'));

      success(await movement(owner.accessToken, accountId, '50.00', 'DEBIT'));

      const toDate = new Date(Date.now() + 60000).toISOString();

      const firstPage = success(
        await listTransactions(owner.accessToken, accountId, {
          page: 1,
          limit: 1,
        }),
      ).transactions;

      expect(firstPage.items).toHaveLength(1);
      expect(firstPage.total).toBe(3);
      expect(firstPage.totalPages).toBe(3);
      expect(firstPage.hasNextPage).toBe(true);

      const secondPage = success(
        await listTransactions(owner.accessToken, accountId, {
          page: 2,
          limit: 1,
        }),
      ).transactions;

      expect(secondPage.items).toHaveLength(1);
      expect(secondPage.items[0].id).not.toBe(firstPage.items[0].id);

      const credits = success(
        await listTransactions(owner.accessToken, accountId, {
          type: 'CREDIT',
          fromDate,
          toDate,
        }),
      ).transactions;

      expect(credits.total).toBe(2);
      expect(credits.items.every((item) => item.type === 'CREDIT')).toBe(true);

      const future = success(
        await listTransactions(owner.accessToken, accountId, {
          fromDate: new Date(Date.now() + 86400000).toISOString(),
        }),
      ).transactions;

      expect(future.total).toBe(0);
    });
  });
});
