import { Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { randomInt, randomUUID } from 'node:crypto';

import { Account } from './entities/account.entity';
import { AccountStatus } from './enums/account-status.enum';
import { CreateAccountInput } from './dto/create-account.input';
import { Transaction } from '../ledger/entities/transaction.entity';
import { TransactionType } from '../ledger/enums/transaction-type.enum';
import { parseMoney } from '../../common/utils/money.util';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    private readonly dataSource: DataSource,
  ) {}

  private readonly logger = new Logger(AccountsService.name);
  private readonly maxAccountNumberAttempts = 5;

  async create(userId: string, input: CreateAccountInput): Promise<Account> {
    const initialDeposit = parseMoney(input.initialDeposit ?? '0', true);

    for (let attempt = 1; attempt <= this.maxAccountNumberAttempts; attempt++) {
      try {
        return await this.dataSource.transaction(async (manager) => {
          const account = manager.create(Account, {
            userId,
            accountNumber: this.generateAccountNumber(),
            balance: initialDeposit.toFixed(2),
            status: AccountStatus.ACTIVE,
          });

          const savedAccount = await manager.save(Account, account);

          if (initialDeposit.gt(0)) {
            const transaction = manager.create(Transaction, {
              accountId: savedAccount.id,
              amount: initialDeposit.toFixed(2),
              type: TransactionType.CREDIT,
              description: 'Initial deposit',
              idempotencyKey: randomUUID(),
            });

            await manager.save(Transaction, transaction);
          }

          return savedAccount;
        });
      } catch (error) {
        if (!this.isAccountNumberCollision(error)) {
          throw error;
        }

        this.logger.warn(`Account number collision on attempt ${attempt}`);
      }
    }

    this.logger.error('Account number generation attempts exhausted');

    throw new ServiceUnavailableException('Unable to create account. Please try again later.');
  }

  private isAccountNumberCollision(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) {
      return false;
    }

    const driverError = error.driverError as {
      code?: string;
      constraint?: string;
    };

    return (
      driverError.code === '23505' && driverError.constraint === 'UQ_c57d6a982eeaa1d115687b17b63'
    );
  }

  async findAll(userId: string): Promise<Account[]> {
    return this.accountRepository.find({
      where: { userId },
      order: {
        createdAt: 'DESC',
        id: 'DESC',
      },
    });
  }

  async findOne(userId: string, accountId: string): Promise<Account> {
    const account = await this.accountRepository.findOneBy({
      id: accountId,
      userId,
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    return account;
  }

  private generateAccountNumber(): string {
    return Array.from({ length: 2 }, () =>
      randomInt(0, 1_000_000_000).toString().padStart(9, '0'),
    ).join('');
  }
}
