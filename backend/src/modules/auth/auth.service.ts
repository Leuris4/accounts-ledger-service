import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { QueryFailedError } from 'typeorm';

import { UsersService } from '../users/users.service';
import { RegisterInput } from './dto/register.input';
import { LoginInput } from './dto/login.input';
import { UserModel } from './models/user.model';
import { AuthPayload } from './models/auth-payload.model';
import { PasswordService } from './services/password.service';
import { SessionService } from './services/session.service';
import { AccessTokenPayload } from './interfaces/access-token-payload.interface';

@Injectable()
export class AuthService {
  private readonly accessTtl: number;

  constructor(
    private readonly usersService: UsersService,
    private readonly passwordService: PasswordService,
    private readonly sessionService: SessionService,
    private readonly jwtService: JwtService,
    config: ConfigService,
  ) {
    this.accessTtl = Number(config.getOrThrow<string>('AUTH_ACCESS_TTL_SECONDS'));

    if (!Number.isSafeInteger(this.accessTtl) || this.accessTtl <= 0) {
      throw new Error('Invalid access token TTL');
    }
  }

  async register(input: RegisterInput): Promise<UserModel> {
    const email = input.email.trim().toLowerCase();

    this.validateAge(input.birthDate);

    const existingUser = await this.usersService.findByEmail(email);

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    const passwordHash = await this.passwordService.hash(input.password);

    try {
      const user = await this.usersService.create({
        firstName: input.firstName,
        lastName: input.lastName,
        email,
        passwordHash,
        birthDate: input.birthDate,
      });

      return {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        birthDate: user.birthDate,
        createdAt: user.createdAt,
      };
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === '23505'
      ) {
        throw new ConflictException('Email already registered');
      }

      throw error;
    }
  }

  async login(input: LoginInput): Promise<AuthPayload> {
    const email = input.email.trim().toLowerCase();

    const user = await this.usersService.findByEmailWithPassword(email);

    const dummyHash = `scrypt:${'0'.repeat(32)}:${'0'.repeat(128)}`;

    const valid = await this.passwordService.verify(
      input.password,
      user?.passwordHash ?? dummyHash,
    );

    if (!user || !valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const session = await this.sessionService.create(user.id);

    return this.issueTokens(session);
  }

  async refresh(refreshToken: string): Promise<AuthPayload> {
    const session = await this.sessionService.rotate(refreshToken);

    return this.issueTokens(session);
  }

  async logout(sessionId: string): Promise<boolean> {
    await this.sessionService.revoke(sessionId);

    return true;
  }

  async me(userId: string): Promise<UserModel> {
    const user = await this.usersService.findById(userId);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return user;
  }

  private async issueTokens(session: {
    sessionId: string;
    userId: string;
    refreshToken: string;
    absoluteExpiresAt: number;
  }): Promise<AuthPayload> {
    const remaining = Math.floor((session.absoluteExpiresAt - Date.now()) / 1000);

    if (remaining <= 0) {
      throw new UnauthorizedException('Session expired');
    }

    const payload: AccessTokenPayload = {
      sub: session.userId,
      sid: session.sessionId,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      expiresIn: Math.min(this.accessTtl, remaining),
    });

    return {
      accessToken,
      refreshToken: session.refreshToken,
    };
  }

  private validateAge(birthDate: string): void {
    const [year, month, day] = birthDate.split('-').map(Number);
    const now = new Date();

    let age = now.getUTCFullYear() - year;

    if (
      now.getUTCMonth() + 1 < month ||
      (now.getUTCMonth() + 1 === month && now.getUTCDate() < day)
    ) {
      age--;
    }

    if (age < 18) {
      throw new BadRequestException('User must be at least 18 years old');
    }
  }
}
