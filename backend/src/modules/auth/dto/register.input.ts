import { Field, InputType } from '@nestjs/graphql';
import { IsDateString, IsEmail, IsString, Length, Matches } from 'class-validator';
import { Transform } from 'class-transformer';

@InputType()
export class RegisterInput {
  @Field()
  @IsString()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @Length(1, 100)
  firstName!: string;

  @Field()
  @IsString()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @Length(1, 100)
  lastName!: string;

  @Field()
  @IsEmail()
  @Length(3, 254)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email!: string;

  @Field()
  @IsString()
  @Length(12, 128)
  password!: string;

  @Field()
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  birthDate!: string;
}
