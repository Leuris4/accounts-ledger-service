import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';

import type { AuthRequest } from '../guards/jwt-auth.guard';
import type { AccessTokenPayload } from '../interfaces/access-token-payload.interface';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AccessTokenPayload => {
    const gqlContext = GqlExecutionContext.create(context);

    const { req } = gqlContext.getContext<{
      req: AuthRequest;
    }>();

    if (!req.auth) {
      throw new UnauthorizedException();
    }

    return req.auth;
  },
);
