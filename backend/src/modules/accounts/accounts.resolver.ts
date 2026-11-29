import { ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';

import { AccountsService } from './accounts.service';
import { AccountModel } from './models/account.model';
import { CreateAccountInput } from './dto/create-account.input';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AccessTokenPayload } from '../auth/interfaces/access-token-payload.interface';

@Resolver(() => AccountModel)
@UseGuards(JwtAuthGuard)
export class AccountsResolver {
  constructor(private readonly accountsService: AccountsService) {}

  @Mutation(() => AccountModel)
  createAccount(
    @CurrentUser() user: AccessTokenPayload,
    @Args('input') input: CreateAccountInput,
  ): Promise<AccountModel> {
    return this.accountsService.create(user.sub, input);
  }

  @Query(() => [AccountModel])
  accounts(@CurrentUser() user: AccessTokenPayload): Promise<AccountModel[]> {
    return this.accountsService.findAll(user.sub);
  }

  @Query(() => AccountModel)
  account(
    @CurrentUser() user: AccessTokenPayload,
    @Args('accountId', { type: () => ID }, ParseUUIDPipe)
    accountId: string,
  ): Promise<AccountModel> {
    return this.accountsService.findOne(user.sub, accountId);
  }
}
