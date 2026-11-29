import { ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';

import { LedgerService } from './ledger.service';

import { CreateTransactionInput } from './dto/create-transaction.input';
import { TransactionsInput } from './dto/transactions.input';

import { TransactionModel } from './models/transaction.model';
import { PaginatedTransactionsModel } from './models/paginated-transactions.model';
import { AccountBalanceModel } from './models/account-balance.model';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

import type { AccessTokenPayload } from '../auth/interfaces/access-token-payload.interface';

@Resolver(() => TransactionModel)
@UseGuards(JwtAuthGuard)
export class LedgerResolver {
  constructor(private readonly ledgerService: LedgerService) {}

  @Mutation(() => TransactionModel)
  createTransaction(
    @CurrentUser() user: AccessTokenPayload,
    @Args('input') input: CreateTransactionInput,
  ): Promise<TransactionModel> {
    return this.ledgerService.create(user.sub, input);
  }

  @Query(() => PaginatedTransactionsModel)
  transactions(
    @CurrentUser() user: AccessTokenPayload,
    @Args('input') input: TransactionsInput,
  ): Promise<PaginatedTransactionsModel> {
    return this.ledgerService.findAll(user.sub, input);
  }

  @Query(() => AccountBalanceModel)
  accountBalance(
    @CurrentUser() user: AccessTokenPayload,
    @Args('accountId', { type: () => ID }, ParseUUIDPipe)
    accountId: string,
  ): Promise<AccountBalanceModel> {
    return this.ledgerService.getAccountBalance(user.sub, accountId);
  }
}
