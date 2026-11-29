import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

import { SessionService } from '../services/session.service';
import { AccessTokenPayload } from '../interfaces/access-token-payload.interface';

export interface AuthRequest extends Request {
  auth?: AccessTokenPayload;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly sessionService: SessionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const gqlContext = GqlExecutionContext.create(context);

    const { req } = gqlContext.getContext<{
      req: AuthRequest;
    }>();

    const authorization = req.headers.authorization;
    const [type, token] = authorization?.split(' ') ?? [];

    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException('Missing access token');
    }

    let payload: AccessTokenPayload;

    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string') {
      throw new UnauthorizedException('Invalid access token');
    }

    const validSession = await this.sessionService.validateAndTouch(payload.sid, payload.sub);

    if (!validSession) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    req.auth = payload;

    return true;
  }
}
