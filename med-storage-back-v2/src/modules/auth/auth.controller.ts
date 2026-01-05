import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthLoginDto } from './dto/auth-login.dto';
import { Request } from 'express';

/**
 * Controller de autenticação
 *
 * Gerencia as rotas de autenticação e verificação de saúde da API
 */
@Controller('api')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Endpoint de health check para monitoramento
   * Usado pelo Docker e outras ferramentas de orquestração
   */
  @Get('health')
  health() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Realiza o login do usuário
   *
   * @param email - Email do usuário
   * @param password - Senha do usuário
   * @returns Token de acesso JWT
   */
  @Post('login')
  async login(@Body() { email, password }: AuthLoginDto) {
    const token = await this.authService.login(email, password);
    return {
      message: 'success',
      accessToken: token.accessToken,
    };
  }

  /**
   * Retorna informações do usuário autenticado
   *
   * @param req - Objeto de requisição Express
   * @returns Dados do usuário
   */
  @Get('me')
  async me(@Req() req: Request) {
    const token = req.headers.authorization.split(' ')[1];

    const user = await this.authService.me(token);

    return {
      message: 'success',
      user,
    };
  }
}
