import { Field, ID, ObjectType, registerEnumType } from '@nestjs/graphql';

import { AccountStatus } from '../enums/account-status.enum';

registerEnumType(AccountStatus, {
  name: 'AccountStatus',
});

@ObjectType('Account')
export class AccountModel {
  @Field(() => ID)
  id!: string;

  @Field()
  accountNumber!: string;

  @Field()
  balance!: string;

  @Field(() => AccountStatus)
  status!: AccountStatus;

  @Field(() => Date)
  createdAt!: Date;

  @Field(() => Date)
  updatedAt!: Date;
}
