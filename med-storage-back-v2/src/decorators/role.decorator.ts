import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiAuthenticated } from '../docs/api-endpoint';
import { UserRole } from '../enum/userRole.enum';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: UserRole[]) =>
  applyDecorators(SetMetadata(ROLES_KEY, roles), ApiAuthenticated(roles));
