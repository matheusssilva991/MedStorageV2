import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'node:crypto';
import { AuditAction } from '../../common/enums/audit-action.enum';
import type { SessionUser } from '../../common/types/session-user';
import { BCRYPT_ROUNDS } from '../../common/validation/validation.helpers';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PUBLIC_USER_SELECT } from '../user/user.constants';
import { UserService } from '../user/user.service';

const DUMMY_PASSWORD_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKcEe.9E7f8nH6E5T8u2S2oQ0wS3L5F2L9v2q';

export interface RequestMeta {
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly auditService: AuditService,
  ) {}

  async login(email: string, password: string, meta: RequestMeta = {}) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.userService.findCredentialsByEmail(normalizedEmail);
    const passwordMatches = await bcrypt.compare(
      password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );

    if (!user || !passwordMatches) {
      await this.auditService.log({
        actorId: user?.id ?? null,
        actorEmail: normalizedEmail,
        action: AuditAction.LOGIN_FAILED,
        entityType: 'auth',
        entityId: user?.id ?? null,
        ipAddress: meta.ipAddress,
      });
      throw new UnauthorizedException('E-mail ou senha incorretos.');
    }

    const { passwordHash: _passwordHash, tokenVersion, ...sessionUser } = user;
    const tokens = await this.issueTokenPair(user.id, tokenVersion, meta);

    await this.auditService.log({
      actorId: user.id,
      actorEmail: user.email,
      action: AuditAction.LOGIN_SUCCESS,
      entityType: 'auth',
      entityId: user.id,
      ipAddress: meta.ipAddress,
    });

    return {
      ...tokens,
      user: sessionUser,
    };
  }

  async refresh(rawRefreshToken: string | undefined, meta: RequestMeta = {}) {
    if (!rawRefreshToken) {
      throw new UnauthorizedException('Sessão expirada ou ausente.');
    }

    const tokenHash = this.hashToken(rawRefreshToken);
    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            ...PUBLIC_USER_SELECT,
            tokenVersion: true,
          },
        },
      },
    });

    if (!existing) {
      throw new UnauthorizedException('Refresh token inválido.');
    }

    if (existing.revokedAt !== null) {
      // Detecção de reuso: revoga toda a família de sessões do usuário.
      await this.revokeAllUserSessions(existing.userId);
      throw new UnauthorizedException(
        'Sessão invalidada por reutilização de token.',
      );
    }

    if (existing.expiresAt <= new Date()) {
      await this.prisma.refreshToken.update({
        where: { id: existing.id },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Refresh token expirado.');
    }

    const newRawToken = this.generateRawRefreshToken();
    const newTokenHash = this.hashToken(newRawToken);
    const refreshExpiresAt = this.computeRefreshExpiration();

    await this.prisma.$transaction([
      this.prisma.refreshToken.update({
        where: { id: existing.id },
        data: { revokedAt: new Date() },
      }),
      this.prisma.refreshToken.create({
        data: {
          tokenHash: newTokenHash,
          userId: existing.userId,
          expiresAt: refreshExpiresAt,
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
      }),
    ]);

    const accessToken = await this.signAccessToken(
      existing.user.id,
      existing.user.tokenVersion,
    );
    const { tokenVersion: _tv, ...publicUser } = existing.user;

    return {
      accessToken,
      refreshToken: newRawToken,
      refreshExpiresAt,
      user: publicUser,
    };
  }

  async logout(
    rawRefreshToken: string | undefined,
    actor?: SessionUser,
    meta: RequestMeta = {},
  ) {
    let actorId = actor?.id ?? null;
    let actorEmail = actor?.email ?? null;

    if (rawRefreshToken) {
      const tokenHash = this.hashToken(rawRefreshToken);
      const tokenRecord = await this.prisma.refreshToken.findUnique({
        where: { tokenHash },
        include: { user: { select: { id: true, email: true } } },
      });

      if (tokenRecord) {
        actorId ??= tokenRecord.user.id;
        actorEmail ??= tokenRecord.user.email;
        if (tokenRecord.revokedAt === null) {
          await this.prisma.refreshToken.update({
            where: { id: tokenRecord.id },
            data: { revokedAt: new Date() },
          });
        }
      }
    }

    if (actorId || actorEmail) {
      await this.auditService.log({
        actorId,
        actorEmail,
        action: AuditAction.LOGOUT,
        entityType: 'auth',
        entityId: actorId,
        ipAddress: meta.ipAddress,
      });
    }

    return { ok: true };
  }

  async logoutAll(actor: SessionUser, meta: RequestMeta = {}) {
    await this.revokeAllUserSessions(actor.id);

    await this.auditService.log({
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.LOGOUT_ALL,
      entityType: 'auth',
      entityId: actor.id,
      ipAddress: meta.ipAddress,
    });

    return { ok: true };
  }

  async changePassword(
    actor: SessionUser,
    currentPassword: string,
    newPassword: string,
    meta: RequestMeta = {},
  ) {
    if (currentPassword === newPassword) {
      throw new BadRequestException(
        'A nova senha deve ser diferente da senha atual.',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: actor.id },
      select: { id: true, email: true, passwordHash: true },
    });
    if (!user) {
      throw new UnauthorizedException('Usuário não encontrado.');
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      throw new BadRequestException('Senha atual incorreta.');
    }

    const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    const newRawToken = this.generateRawRefreshToken();
    const newTokenHash = this.hashToken(newRawToken);
    const refreshExpiresAt = this.computeRefreshExpiration();

    const updatedUser = await this.prisma.$transaction(async (tx) => {
      await tx.refreshToken.updateMany({
        where: { userId: actor.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      const updated = await tx.user.update({
        where: { id: actor.id },
        data: {
          passwordHash: newHash,
          tokenVersion: { increment: 1 },
        },
        select: {
          ...PUBLIC_USER_SELECT,
          tokenVersion: true,
        },
      });

      await tx.refreshToken.create({
        data: {
          tokenHash: newTokenHash,
          userId: actor.id,
          expiresAt: refreshExpiresAt,
          ipAddress: meta.ipAddress ?? null,
          userAgent: meta.userAgent ?? null,
        },
      });

      return updated;
    });

    const accessToken = await this.signAccessToken(
      updatedUser.id,
      updatedUser.tokenVersion,
    );

    await this.auditService.log({
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.PASSWORD_CHANGED,
      entityType: 'auth',
      entityId: actor.id,
      ipAddress: meta.ipAddress,
    });

    const { tokenVersion: _tv, ...publicUser } = updatedUser;
    return {
      accessToken,
      refreshToken: newRawToken,
      refreshExpiresAt,
      user: publicUser,
    };
  }

  private async issueTokenPair(
    userId: string,
    tokenVersion: number,
    meta: RequestMeta,
  ) {
    const refreshToken = this.generateRawRefreshToken();
    const tokenHash = this.hashToken(refreshToken);
    const refreshExpiresAt = this.computeRefreshExpiration();

    await this.prisma.refreshToken.create({
      data: {
        tokenHash,
        userId,
        expiresAt: refreshExpiresAt,
        ipAddress: meta.ipAddress ?? null,
        userAgent: meta.userAgent ?? null,
      },
    });

    const accessToken = await this.signAccessToken(userId, tokenVersion);
    return { accessToken, refreshToken, refreshExpiresAt };
  }

  private async revokeAllUserSessions(userId: string) {
    await this.prisma.$transaction([
      this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      this.prisma.user.update({
        where: { id: userId },
        data: { tokenVersion: { increment: 1 } },
      }),
    ]);
  }

  private signAccessToken(userId: string, tokenVersion: number) {
    return this.jwtService.signAsync({ sub: userId, tv: tokenVersion });
  }

  private generateRawRefreshToken(): string {
    return randomBytes(48).toString('hex');
  }

  private hashToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  private computeRefreshExpiration(): Date {
    const days = this.config.get<number>('REFRESH_TOKEN_EXPIRATION_DAYS') ?? 7;
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }
}
