import { Field, InputType } from '@nestjs/graphql';
import { IsOptional, IsString, Matches } from 'class-validator';

import { MONEY_PATTERN } from '../../../common/utils/money.util';

@InputType()
export class CreateAccountInput {
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  @Matches(MONEY_PATTERN, {
    message: 'Initial deposit must have up to two decimal places',
  })
  initialDeposit?: string | null;
}
