import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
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

  async create(userId: string, input: CreateAccountInput): Promise<Account> {
    const initialDeposit = parseMoney(input.initialDeposit ?? '0', true);

    return this.dataSource.transaction(async (manager) => {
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
