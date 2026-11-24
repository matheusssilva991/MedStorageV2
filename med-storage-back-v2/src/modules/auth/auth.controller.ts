import { ApiTags } from '@nestjs/swagger';
import { ApiEndpoint, ApiAuthenticated } from '../../docs/api-endpoint';
import {
  HealthResponse,
  LoginResponse,
  SessionResponse,
} from '../../docs/api-responses';
import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import type { Request } from 'express';
import { Connection } from 'mongoose';
import { JwtAuthGuard } from '../../guards/auth.guard';
import { UserHeader } from '../../types/user-header';
import { AuthService } from './auth.service';
import { AuthLoginDto } from './dto/auth-login.dto';

@ApiTags('Autenticação')
@Controller('api')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  @Get('health')
  @ApiEndpoint(
    'Verificar disponibilidade da API e do MongoDB',
    HealthResponse,
    { errors: { 503: 'MongoDB indisponível.' } },
  )
  async health() {
    try {
      await this.connection.db.admin().command({ ping: 1 });
    } catch {
      throw new ServiceUnavailableException('MongoDB indisponível.');
    }

    return { status: 'ok', timestamp: new Date().toISOString() };
  }

  @Post('login')
  @ApiEndpoint('Autenticar e emitir o JWT de acesso', LoginResponse, {
    created: true,
    errors: {
      400: 'E-mail ou senha em formato inválido.',
      401: 'Credenciais incorretas.',
    },
  })
  async login(@Body() { email, password }: AuthLoginDto) {
    const { accessToken } = await this.authService.login(email, password);
    return { message: 'success', accessToken };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  @ApiEndpoint('Consultar o perfil da sessão', SessionResponse)
  @ApiAuthenticated()
  me(@Req() req: Request & { user: UserHeader }) {
    return { message: 'success', user: req.user };
  }
}
