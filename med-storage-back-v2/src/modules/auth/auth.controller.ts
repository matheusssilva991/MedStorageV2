import { Body, Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { ClientIp } from '../../common/decorators/client-ip.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import type { SessionUser } from '../../common/types/session-user';
import { ApiAuthenticated, ApiEndpoint } from '../../docs/api-endpoint';
import {
  AuthTokensResponse,
  OkResponse,
  UserResponse,
} from '../../docs/api-responses';
import { AuthService } from './auth.service';
import { AuthLoginDto } from './dto/auth-login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

export const REFRESH_COOKIE_NAME = 'medstorage_refresh';

function authThrottleLimit() {
  const value = Number(process.env.AUTH_THROTTLE_LIMIT ?? 10);
  return Number.isSafeInteger(value) && value > 0 ? value : 10;
}

@ApiTags('Autenticação')
@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Post('login')
  @Throttle({ default: { limit: authThrottleLimit, ttl: 60_000 } })
  @ApiEndpoint('Autenticar e emitir tokens de sessão', AuthTokensResponse, {
    created: true,
    errors: {
      400: 'E-mail ou senha em formato inválido.',
      401: 'Credenciais incorretas.',
      429: 'Muitas tentativas. Aguarde alguns instantes.',
    },
  })
  async login(
    @Body() { email, password }: AuthLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @ClientIp() ipAddress?: string,
  ) {
    const result = await this.authService.login(email, password, {
      ipAddress,
      userAgent: req.get('user-agent'),
    });

    this.setRefreshCookie(res, req, result.refreshToken, result.refreshExpiresAt);
    return { accessToken: result.accessToken, user: result.user };
  }

  @Post('refresh')
  @Throttle({ default: { limit: authThrottleLimit, ttl: 60_000 } })
  @ApiEndpoint('Renovar access token via cookie HttpOnly', AuthTokensResponse, {
    created: true,
    errors: {
      401: 'Refresh token ausente, inválido ou expirado.',
    },
  })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @ClientIp() ipAddress?: string,
  ) {
    const rawCookie = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    try {
      const result = await this.authService.refresh(rawCookie, {
        ipAddress,
        userAgent: req.get('user-agent'),
      });
      this.setRefreshCookie(
        res,
        req,
        result.refreshToken,
        result.refreshExpiresAt,
      );
      return { accessToken: result.accessToken, user: result.user };
    } catch (error) {
      this.clearRefreshCookie(res, req);
      throw error;
    }
  }

  @Post('logout')
  @ApiEndpoint('Encerrar sessão atual', OkResponse, { created: true })
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @ClientIp() ipAddress?: string,
  ) {
    const rawCookie = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    const result = await this.authService.logout(rawCookie, undefined, {
      ipAddress,
      userAgent: req.get('user-agent'),
    });
    this.clearRefreshCookie(res, req);
    return result;
  }

  @Post('logout-all')
  @UseGuards(JwtAuthGuard)
  @ApiEndpoint('Encerrar todas as sessões do usuário', OkResponse, {
    created: true,
  })
  @ApiAuthenticated()
  async logoutAll(
    @CurrentUser() user: SessionUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @ClientIp() ipAddress?: string,
  ) {
    const result = await this.authService.logoutAll(user, {
      ipAddress,
      userAgent: req.get('user-agent'),
    });
    this.clearRefreshCookie(res, req);
    return result;
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiEndpoint('Consultar perfil da sessão autenticada', UserResponse)
  @ApiAuthenticated()
  me(@CurrentUser() user: SessionUser) {
    return user;
  }

  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: authThrottleLimit, ttl: 60_000 } })
  @ApiEndpoint('Alterar senha da conta autenticada', AuthTokensResponse, {
    created: true,
    errors: {
      400: 'Senha atual incorreta ou nova senha inválida.',
    },
  })
  @ApiAuthenticated()
  async changePassword(
    @CurrentUser() user: SessionUser,
    @Body() dto: ChangePasswordDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @ClientIp() ipAddress?: string,
  ) {
    const result = await this.authService.changePassword(
      user,
      dto.currentPassword,
      dto.newPassword,
      {
        ipAddress,
        userAgent: req.get('user-agent'),
      },
    );
    this.setRefreshCookie(res, req, result.refreshToken, result.refreshExpiresAt);
    return { accessToken: result.accessToken, user: result.user };
  }

  private setRefreshCookie(
    res: Response,
    req: Request,
    token: string,
    expires: Date,
  ) {
    res.cookie(REFRESH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/api/auth',
      secure: this.isCookieSecure(req),
      expires,
    });
  }

  private clearRefreshCookie(res: Response, req: Request) {
    res.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/api/auth',
      secure: this.isCookieSecure(req),
    });
  }

  private isCookieSecure(req: Request): boolean {
    if (this.config.get<boolean>('COOKIE_SECURE')) return true;
    const forwardedProto = req.headers['x-forwarded-proto'];
    return req.secure || forwardedProto === 'https';
  }
}
