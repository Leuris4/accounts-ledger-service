import { Field, ID, InputType } from '@nestjs/graphql';
import { IsEnum, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

import { TransactionType } from '../enums/transaction-type.enum';
import { MONEY_PATTERN } from '../../../common/utils/money.util';

@InputType()
export class CreateTransactionInput {
  @Field(() => ID)
  @IsUUID()
  accountId!: string;

  @Field()
  @IsString()
  @Matches(MONEY_PATTERN, {
    message: 'Amount must be a valid monetary value with up to two decimal places',
  })
  amount!: string;

  @Field(() => TransactionType)
  @IsEnum(TransactionType)
  type!: TransactionType;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string | null;

  @Field(() => ID)
  @IsUUID('4')
  idempotencyKey!: string;
}
