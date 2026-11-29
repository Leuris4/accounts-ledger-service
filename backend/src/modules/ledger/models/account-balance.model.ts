import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class AccountBalanceModel {
  @Field(() => ID)
  accountId!: string;

  @Field()
  balance!: string;

  @Field()
  totalCredits!: string;

  @Field()
  totalDebits!: string;
}
