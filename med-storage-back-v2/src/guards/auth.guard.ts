import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from 'src/modules/auth/auth.service';
import { UserService } from 'src/modules/user/user.service';

/**
 * Guard de autenticação JWT
 *
 * Verifica se o usuário possui um token JWT válido antes de permitir
 * o acesso a rotas protegidas. Extrai o token do header Authorization
 * e valida sua autenticidade.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
  ) {
    super();
  }

  /**
   * Valida o token JWT e adiciona o usuário ao objeto de requisição
   *
   * @param context - Contexto de execução da requisição
   * @returns true se o token for válido
   * @throws UnauthorizedException se o token estiver ausente ou inválido
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authorizationHeader = request.headers.authorization;

    try {
      // Extrai o token do header 'Bearer <token>'
      const [, token] = authorizationHeader.split(' ');

      // Verifica a validade do token
      const data = await this.authService.checkToken(token);

      // Adiciona o usuário completo ao objeto request
      request.user = await this.userService.findOne(data.sub);

      super.canActivate(context);
      return true;
    } catch (err) {
      throw new UnauthorizedException('Token JWT ausente');
    }
  }
}
