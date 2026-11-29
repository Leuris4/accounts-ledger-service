import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';

import { Account } from '../accounts/entities/account.entity';
import { AccountStatus } from '../accounts/enums/account-status.enum';
import { Transaction } from './entities/transaction.entity';
import { TransactionType } from './enums/transaction-type.enum';

import { CreateTransactionInput } from './dto/create-transaction.input';
import { TransactionsInput } from './dto/transactions.input';
import { PaginatedTransactionsModel } from './models/paginated-transactions.model';
import { AccountBalanceModel } from './models/account-balance.model';

import { MAX_MONEY, MoneyDecimal, parseMoney } from '../../common/utils/money.util';

@Injectable()
export class LedgerService {
  constructor(private readonly dataSource: DataSource) {}

  async create(userId: string, input: CreateTransactionInput): Promise<Transaction> {
    const amount = parseMoney(input.amount);
    const description = input.description?.trim() || null;

    return this.dataSource.transaction('READ COMMITTED', async (manager) => {
      const account = await manager.findOne(Account, {
        where: {
          id: input.accountId,
          userId,
        },
        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!account) {
        throw new NotFoundException('Account not found');
      }

      const existing = await manager.findOneBy(Transaction, {
        accountId: account.id,
        idempotencyKey: input.idempotencyKey,
      });

      if (existing) {
        const samePayload =
          new MoneyDecimal(existing.amount).eq(amount) &&
          existing.type === input.type &&
          existing.description === description;

        if (!samePayload) {
          throw new ConflictException(
            'Idempotency key already used with different transaction data',
          );
        }

        return existing;
      }

      if (account.status !== AccountStatus.ACTIVE) {
        throw new ConflictException('Account is not active');
      }

      const currentBalance = new MoneyDecimal(account.balance);

      let nextBalance: MoneyDecimalInstance;

      if (input.type === TransactionType.CREDIT) {
        nextBalance = currentBalance.plus(amount);
      } else if (input.type === TransactionType.DEBIT) {
        nextBalance = currentBalance.minus(amount);
      } else {
        throw new BadRequestException('Invalid transaction type');
      }

      if (nextBalance.isNegative()) {
        throw new BadRequestException('Insufficient balance');
      }

      if (nextBalance.gt(MAX_MONEY)) {
        throw new BadRequestException('Account balance limit exceeded');
      }

      const transaction = manager.create(Transaction, {
        accountId: account.id,
        amount: amount.toFixed(2),
        type: input.type,
        description,
        idempotencyKey: input.idempotencyKey,
      });

      const savedTransaction = await manager.save(Transaction, transaction);

      account.balance = nextBalance.toFixed(2);

      await manager.save(Account, account);

      return savedTransaction;
    });
  }

  async findAll(userId: string, input: TransactionsInput): Promise<PaginatedTransactionsModel> {
    const { accountId, type, page = 1, limit = 10 } = input;

    const fromDate = input.fromDate ? new Date(input.fromDate) : null;

    const toDate = input.toDate ? new Date(input.toDate) : null;

    if (
      (fromDate && !Number.isFinite(fromDate.getTime())) ||
      (toDate && !Number.isFinite(toDate.getTime()))
    ) {
      throw new BadRequestException('Invalid date');
    }

    if (fromDate && toDate && fromDate >= toDate) {
      throw new BadRequestException('fromDate must be earlier than toDate');
    }

    return this.dataSource.transaction('REPEATABLE READ', async (manager) => {
      const account = await manager.findOneBy(Account, {
        id: accountId,
        userId,
      });

      if (!account) {
        throw new NotFoundException('Account not found');
      }

      const query = manager
        .getRepository(Transaction)
        .createQueryBuilder('movement')
        .where('movement.accountId = :accountId', {
          accountId,
        });

      if (type) {
        query.andWhere('movement.type = :type', {
          type,
        });
      }

      if (fromDate) {
        query.andWhere('movement.createdAt >= :fromDate', {
          fromDate,
        });
      }

      if (toDate) {
        query.andWhere('movement.createdAt < :toDate', {
          toDate,
        });
      }

      const [items, total] = await query
        .orderBy('movement.createdAt', 'DESC')
        .addOrderBy('movement.id', 'DESC')
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      const totalPages = Math.ceil(total / limit);

      return {
        items,
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      };
    });
  }

  async getAccountBalance(userId: string, accountId: string): Promise<AccountBalanceModel> {
    const result = await this.dataSource
      .getRepository(Account)
      .createQueryBuilder('account')
      .leftJoin(Transaction, 'movement', 'movement.accountId = account.id')
      .select('account.id', 'accountId')
      .addSelect('account.balance', 'balance')
      .addSelect(
        `COALESCE(SUM(
          CASE
            WHEN movement.type = :credit
            THEN movement.amount
            ELSE 0
          END
        ), 0)`,
        'totalCredits',
      )
      .addSelect(
        `COALESCE(SUM(
          CASE
            WHEN movement.type = :debit
            THEN movement.amount
            ELSE 0
          END
        ), 0)`,
        'totalDebits',
      )
      .where('account.id = :accountId', { accountId })
      .andWhere('account.userId = :userId', { userId })
      .setParameters({
        credit: TransactionType.CREDIT,
        debit: TransactionType.DEBIT,
      })
      .groupBy('account.id')
      .addGroupBy('account.balance')
      .getRawOne<AccountBalanceModel>();

    if (!result) {
      throw new NotFoundException('Account not found');
    }

    return {
      accountId: result.accountId,
      balance: new MoneyDecimal(result.balance).toFixed(2),
      totalCredits: new MoneyDecimal(result.totalCredits).toFixed(2),
      totalDebits: new MoneyDecimal(result.totalDebits).toFixed(2),
    };
  }
}

type MoneyDecimalInstance = InstanceType<typeof MoneyDecimal>;
