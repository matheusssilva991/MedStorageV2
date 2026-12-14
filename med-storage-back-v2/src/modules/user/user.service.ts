import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { AuditAction } from '../../common/enums/audit-action.enum';
import { UserRole } from '../../common/enums/user-role.enum';
import {
  buildPaginatedResponse,
  getPaginationParams,
  parseSort,
} from '../../common/pagination/list-query';
import type { SessionUser } from '../../common/types/session-user';
import { BCRYPT_ROUNDS } from '../../common/validation/validation.helpers';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserFilterDto } from './dto/user-filter.dto';
import { PUBLIC_USER_SELECT, SESSION_USER_SELECT } from './user.constants';

export interface AuditContext {
  actor?: SessionUser;
  ipAddress?: string;
}

@Injectable()
export class UserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async create(data: CreateUserDto, context: AuditContext = {}) {
    const email = data.email.trim().toLowerCase();
    await this.assertEmailAvailable(email);

    const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);
    const created = await this.prisma.user.create({
      data: {
        name: data.name,
        email,
        passwordHash,
        institution: data.institution,
        country: data.country,
        city: data.city ?? null,
        lattes: data.lattes ?? null,
        role: data.role ?? UserRole.user,
      },
      select: PUBLIC_USER_SELECT,
    });

    await this.auditService.log({
      actorId: context.actor?.id ?? null,
      actorEmail: context.actor?.email ?? null,
      action: AuditAction.USER_CREATED,
      entityType: 'user',
      entityId: created.id,
      details: { email: created.email, role: created.role },
      ipAddress: context.ipAddress,
    });

    return created;
  }

  async provisionFirstAdmin(data: CreateUserDto) {
    const email = data.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);

    return this.prisma.$transaction(async (tx) => {
      const existingAdmin = await tx.user.findFirst({
        where: { role: UserRole.admin },
        select: { id: true },
      });
      if (existingAdmin) {
        throw new BadRequestException(
          'Já existe um administrador. Use a gestão de usuários.',
        );
      }

      const existingEmail = await tx.user.findUnique({
        where: { email },
        select: { id: true },
      });
      if (existingEmail) {
        throw new ConflictException('E-mail já cadastrado.');
      }

      return tx.user.create({
        data: {
          name: data.name,
          email,
          passwordHash,
          institution: data.institution,
          country: data.country,
          city: data.city ?? null,
          lattes: data.lattes ?? null,
          role: UserRole.admin,
        },
        select: PUBLIC_USER_SELECT,
      });
    });
  }

  async findAll(query: UserFilterDto) {
    const where: Prisma.UserWhereInput = {};

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
        { institution: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.name) {
      where.name = { contains: query.name, mode: 'insensitive' };
    }
    if (query.institution) {
      where.institution = { contains: query.institution, mode: 'insensitive' };
    }
    if (query.country) {
      where.country = { contains: query.country, mode: 'insensitive' };
    }
    if (query.city) {
      where.city = { contains: query.city, mode: 'insensitive' };
    }
    if (query.role) {
      where.role = query.role;
    }

    const { page, limit, skip, take } = getPaginationParams(query);
    const orderBy = parseSort(query.sort, 'name', [
      'name',
      'email',
      'institution',
      'country',
      'city',
      'role',
      'createdAt',
      'updatedAt',
    ]);

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy,
        skip,
        take,
        select: PUBLIC_USER_SELECT,
      }),
      this.prisma.user.count({ where }),
    ]);

    return buildPaginatedResponse(items, total, page, limit);
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: PUBLIC_USER_SELECT,
    });
    if (!user) throw new NotFoundException('Usuário não encontrado.');
    return user;
  }

  findCredentialsByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: {
        ...SESSION_USER_SELECT,
        passwordHash: true,
      },
    });
  }

  findSessionUser(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: SESSION_USER_SELECT,
    });
  }

  async update(id: string, data: UpdateUserDto, context: AuditContext = {}) {
    const existing = await this.findOne(id);
    const normalizedEmail =
      data.email !== undefined ? data.email.trim().toLowerCase() : undefined;

    if (normalizedEmail && normalizedEmail !== existing.email) {
      await this.assertEmailAvailable(normalizedEmail);
    }

    if (
      data.role !== undefined &&
      existing.role === UserRole.admin &&
      data.role !== UserRole.admin
    ) {
      await this.assertAnotherAdminExists(id);
    }

    const updateData: Prisma.UserUpdateInput = {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(normalizedEmail !== undefined ? { email: normalizedEmail } : {}),
      ...(data.institution !== undefined
        ? { institution: data.institution }
        : {}),
      ...(data.country !== undefined ? { country: data.country } : {}),
      ...(data.city !== undefined ? { city: data.city ?? null } : {}),
      ...(data.lattes !== undefined ? { lattes: data.lattes ?? null } : {}),
      ...(data.role !== undefined ? { role: data.role } : {}),
    };

    if (data.password !== undefined) {
      updateData.passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);
      updateData.tokenVersion = { increment: 1 };
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.user.update({
        where: { id },
        data: updateData,
        select: PUBLIC_USER_SELECT,
      });

      if (data.password !== undefined) {
        await tx.refreshToken.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      return result;
    });

    const roleChanged =
      data.role !== undefined && data.role !== existing.role;

    await this.auditService.log({
      actorId: context.actor?.id ?? null,
      actorEmail: context.actor?.email ?? null,
      action: roleChanged
        ? AuditAction.USER_ROLE_CHANGED
        : AuditAction.USER_UPDATED,
      entityType: 'user',
      entityId: updated.id,
      details: {
        email: updated.email,
        ...(roleChanged
          ? { previousRole: existing.role, newRole: updated.role }
          : {}),
      },
      ipAddress: context.ipAddress,
    });

    return updated;
  }

  async remove(id: string, context: AuditContext = {}) {
    if (context.actor && context.actor.id === id) {
      throw new BadRequestException(
        'Não é possível excluir a própria conta autenticada.',
      );
    }

    const existing = await this.findOne(id);
    if (existing.role === UserRole.admin) {
      await this.assertAnotherAdminExists(id);
    }

    const deleted = await this.prisma.user.delete({
      where: { id },
      select: PUBLIC_USER_SELECT,
    });

    await this.auditService.log({
      actorId: context.actor?.id ?? null,
      actorEmail: context.actor?.email ?? null,
      action: AuditAction.USER_DELETED,
      entityType: 'user',
      entityId: deleted.id,
      details: { email: deleted.email, role: deleted.role },
      ipAddress: context.ipAddress,
    });

    return deleted;
  }

  async assertEmailAvailable(email: string) {
    const normalized = email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalized },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('E-mail já cadastrado.');
    }
  }

  private async assertAnotherAdminExists(excludingUserId: string) {
    const remainingAdmins = await this.prisma.user.count({
      where: {
        role: UserRole.admin,
        id: { not: excludingUserId },
      },
    });
    if (remainingAdmins === 0) {
      throw new BadRequestException(
        'O sistema precisa manter pelo menos um administrador ativo.',
      );
    }
  }
}
