import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../enum/userRole.enum';

/**
 * Chave de metadados para armazenar os papéis necessários
 */
export const ROLES_KEY = 'roles';

/**
 * Decorator para definir os papéis (roles) necessários para acessar uma rota
 *
 * Uso:
 * ```typescript
 * @Roles(UserRole.ADMIN, UserRole.MANAGER)
 * @Get('protected')
 * protectedRoute() {
 *   // apenas usuários com papel ADMIN ou MANAGER podem acessar
 * }
 * ```
 *
 * @param roles - Lista de papéis permitidos para acessar a rota
 * @returns Decorator de metadados com os papéis definidos
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
