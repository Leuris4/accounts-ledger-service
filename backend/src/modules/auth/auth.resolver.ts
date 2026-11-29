import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';

import { AuthService } from './auth.service';
import { RegisterInput } from './dto/register.input';
import { LoginInput } from './dto/login.input';
import { UserModel } from './models/user.model';
import { AuthPayload } from './models/auth-payload.model';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import type { AccessTokenPayload } from './interfaces/access-token-payload.interface';

@Resolver()
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  @Mutation(() => UserModel)
  register(@Args('input') input: RegisterInput): Promise<UserModel> {
    return this.authService.register(input);
  }

  @Mutation(() => AuthPayload)
  login(@Args('input') input: LoginInput): Promise<AuthPayload> {
    return this.authService.login(input);
  }

  @Mutation(() => AuthPayload)
  refreshToken(
    @Args('refreshToken', { type: () => String })
    refreshToken: string,
  ): Promise<AuthPayload> {
    return this.authService.refresh(refreshToken);
  }

  @UseGuards(JwtAuthGuard)
  @Mutation(() => Boolean)
  logout(@CurrentUser() user: AccessTokenPayload): Promise<boolean> {
    return this.authService.logout(user.sid);
  }

  @UseGuards(JwtAuthGuard)
  @Query(() => UserModel)
  me(@CurrentUser() user: AccessTokenPayload): Promise<UserModel> {
    return this.authService.me(user.sub);
  }
}
