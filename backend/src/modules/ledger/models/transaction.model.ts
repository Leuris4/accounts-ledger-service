import { Field, ID, ObjectType, registerEnumType } from '@nestjs/graphql';

import { TransactionType } from '../enums/transaction-type.enum';

registerEnumType(TransactionType, {
  name: 'TransactionType',
});

@ObjectType('Transaction')
export class TransactionModel {
  @Field(() => ID)
  id!: string;

  @Field(() => ID)
  accountId!: string;

  @Field()
  amount!: string;

  @Field(() => TransactionType)
  type!: TransactionType;

  @Field(() => String, { nullable: true })
  description!: string | null;

  @Field(() => Date)
  createdAt!: Date;
}
