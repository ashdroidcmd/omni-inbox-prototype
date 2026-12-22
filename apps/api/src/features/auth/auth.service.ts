import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon from 'argon2';
import { CookieOptions, Request, Response } from 'express';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CurrentUserData, PUBLIC_USER_SELECT } from '../users/user.types';
import { SignInDto } from './dto/sign-in.dto';

const SESSION_HOURS = 16;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  /** Checks the password and stores the session in an httpOnly cookie. */
  async signIn(
    { workspace, username, password }: SignInDto,
    response: Response,
  ): Promise<CurrentUserData> {
    // Usernames are only unique within a workspace, so both are needed.
    const user = await this.prisma.user.findFirst({
      where: {
        username: username.trim().toLowerCase(),
        tenant: { slug: workspace.trim().toLowerCase() },
      },
      select: { ...PUBLIC_USER_SELECT, hashedPassword: true },
    });

    // The same message for every case, so it does not reveal which accounts exist.
    if (!user || !(await argon.verify(user.hashedPassword, password))) {
      throw new UnauthorizedException('The workspace, username or password is wrong.');
    }
    if (!user.isActive) throw new ForbiddenException('This account has been turned off.');

    const token = await this.jwt.signAsync({ userId: user.id });
    response.cookie(this.cookieName, token, {
      ...this.cookieOptions,
      maxAge: SESSION_HOURS * 60 * 60 * 1000,
    });

    const { hashedPassword: _, ...publicUser } = user;
    return publicUser;
  }

  signOut(response: Response) {
    response.clearCookie(this.cookieName, this.cookieOptions);
  }

  /**
   * Reads the user fresh each time, so role and away changes apply immediately.
   * The tenant always comes from this record, never from the request itself.
   */
  async getUserFromRequest(request: Request): Promise<CurrentUserData | null> {
    const token = request.cookies?.[this.cookieName];
    if (!token) return null;

    try {
      const { userId } = await this.jwt.verifyAsync<{ userId: string }>(token);
      return await this.prisma.user.findUnique({
        where: { id: userId, isActive: true },
        select: PUBLIC_USER_SELECT,
      });
    } catch (error) {
      if (isJwtError(error)) return null;
      throw error;
    }
  }

  private get cookieName() {
    return this.config.getOrThrow<string>('TOKEN_NAME');
  }

  private get cookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.config.get('COOKIE_SECURE') === 'true',
    };
  }
}

function isJwtError(error: unknown) {
  return (
    error instanceof Error &&
    ['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)
  );
}
