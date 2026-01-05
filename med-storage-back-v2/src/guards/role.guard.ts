import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from 'src/decorators/role.decorator';
import { UserRole } from 'src/enum/userRole.enum';

/**
 * Guard de autorização por papel (role)
 *
 * Verifica se o usuário autenticado possui um dos papéis necessários
 * para acessar uma rota específica. Trabalha em conjunto com o
 * decorator @Roles() para definir os papéis permitidos.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  /**
   * Valida se o usuário possui um dos papéis necessários
   *
   * @param context - Contexto de execução da requisição
   * @returns true se o usuário tiver permissão
   * @throws UnauthorizedException se o usuário não tiver permissão
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Obtém os papéis necessários definidos no decorator @Roles()
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Se não há papéis definidos, permite o acesso
    if (!requiredRoles) {
      return true;
    }

    // Obtém o usuário da requisição (adicionado pelo AuthGuard)
    const { user } = context.switchToHttp().getRequest();

    // Verifica se o papel do usuário está entre os papéis permitidos
    const rolesFilted = requiredRoles.filter((role) => role === user.role);

    if (rolesFilted.length === 0) {
      throw new UnauthorizedException(
        'Você não tem permissão para acessar este recurso',
      );
    }

    return rolesFilted.length > 0;
  }
}
