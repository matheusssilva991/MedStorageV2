import type { UserRole } from '../enums/user-role.enum';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  institution: string;
  country: string;
  city: string | null;
  lattes: string | null;
}

export interface AuthenticatedSessionUser extends SessionUser {
  tokenVersion: number;
}
