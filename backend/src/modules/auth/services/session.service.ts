import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes, randomUUID } from 'node:crypto';

import { RedisService } from '../../../common/redis/redis.service';

interface SessionRecord {
  userId: string;
  refreshHash: string;
  absoluteExpiresAt: number;
}

interface SessionResult {
  sessionId: string;
  userId: string;
  refreshToken: string;
  absoluteExpiresAt: number;
}

@Injectable()
export class SessionService {
  private readonly idleTtl: number;
  private readonly sessionTtl: number;

  constructor(
    private readonly redis: RedisService,
    config: ConfigService,
  ) {
    this.idleTtl = Number(config.getOrThrow<string>('AUTH_IDLE_TTL_SECONDS')) * 1000;

    this.sessionTtl = Number(config.getOrThrow<string>('AUTH_SESSION_TTL_SECONDS')) * 1000;

    if (
      !Number.isSafeInteger(this.idleTtl) ||
      !Number.isSafeInteger(this.sessionTtl) ||
      this.idleTtl <= 0 ||
      this.sessionTtl < this.idleTtl
    ) {
      throw new Error('Invalid session configuration');
    }
  }

  private key(sessionId: string): string {
    return `auth:session:${sessionId}`;
  }

  private generateRefreshToken(sessionId: string): string {
    const secret = randomBytes(32).toString('hex');

    return `${sessionId}.${secret}`;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async create(userId: string): Promise<SessionResult> {
    const sessionId = randomUUID();
    const refreshToken = this.generateRefreshToken(sessionId);
    const absoluteExpiresAt = Date.now() + this.sessionTtl;

    const session: SessionRecord = {
      userId,
      refreshHash: this.hashToken(refreshToken),
      absoluteExpiresAt,
    };

    await this.redis.client.set(
      this.key(sessionId),
      JSON.stringify(session),
      'PX',
      Math.min(this.idleTtl, this.sessionTtl),
    );

    return {
      sessionId,
      userId,
      refreshToken,
      absoluteExpiresAt,
    };
  }

  async validateAndTouch(sessionId: string, userId: string): Promise<boolean> {
    const script = `
      local raw = redis.call('GET', KEYS[1])

      if not raw then
        return 0
      end

      local session = cjson.decode(raw)

      if session.userId ~= ARGV[1] then
        return 0
      end

      local remaining =
        session.absoluteExpiresAt - tonumber(ARGV[2])

      if remaining <= 0 then
        redis.call('DEL', KEYS[1])
        return 0
      end

      local ttl = math.min(
        remaining,
        tonumber(ARGV[3])
      )

      redis.call('PEXPIRE', KEYS[1], ttl)

      return 1
    `;

    const result = await this.redis.client.eval(
      script,
      1,
      this.key(sessionId),
      userId,
      Date.now(),
      this.idleTtl,
    );

    return result === 1;
  }

  async rotate(refreshToken: string): Promise<SessionResult> {
    if (
      !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.[a-f0-9]{64}$/.test(
        refreshToken,
      )
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const [sessionId] = refreshToken.split('.');
    const nextToken = this.generateRefreshToken(sessionId);

    const script = `
      local raw = redis.call('GET', KEYS[1])

      if not raw then
        return false
      end

      local session = cjson.decode(raw)

      if session.absoluteExpiresAt <= tonumber(ARGV[3]) then
        redis.call('DEL', KEYS[1])
        return false
      end

      if session.refreshHash ~= ARGV[1] then
        return false
      end

      session.refreshHash = ARGV[2]

      local updated = cjson.encode(session)

      redis.call('SET', KEYS[1], updated, 'KEEPTTL')

      return updated
    `;

    const result = await this.redis.client.eval(
      script,
      1,
      this.key(sessionId),
      this.hashToken(refreshToken),
      this.hashToken(nextToken),
      Date.now(),
    );

    if (typeof result !== 'string') {
      throw new UnauthorizedException('Invalid or expired session');
    }

    const session = JSON.parse(result) as SessionRecord;

    return {
      sessionId,
      userId: session.userId,
      refreshToken: nextToken,
      absoluteExpiresAt: session.absoluteExpiresAt,
    };
  }

  async revoke(sessionId: string): Promise<void> {
    await this.redis.client.del(this.key(sessionId));
  }
}
