import { Field, InputType } from '@nestjs/graphql';
import { IsEmail, IsString, Length } from 'class-validator';
import { Transform } from 'class-transformer';

@InputType()
export class LoginInput {
  @Field()
  @IsEmail()
  @Length(3, 254)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email!: string;

  @Field()
  @IsString()
  @Length(1, 128)
  password!: string;
}
