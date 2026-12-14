import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { BadRequestException } from '@nestjs/common';
import { UserRole } from '../../common/enums/user-role.enum';
import type { PrismaService } from '../../prisma/prisma.service';
import type { AuditService } from '../audit/audit.service';
import { UserService } from './user.service';

describe('UserService protections', () => {
  const adminId = '550e8400-e29b-41d4-a716-446655440001';
  const otherId = '550e8400-e29b-41d4-a716-446655440002';

  function makeService(adminCount: number) {
    const prisma = {
      user: {
        findUnique: mock.fn(async ({ where }: { where: { id: string } }) => ({
          id: where.id,
          name: 'Admin',
          email: 'admin@example.test',
          institution: 'Inst',
          country: 'Brasil',
          city: null,
          lattes: null,
          role: UserRole.admin,
          createdAt: new Date(),
          updatedAt: new Date(),
        })),
        count: mock.fn(async () => adminCount),
        delete: mock.fn(async () => ({
          id: otherId,
          email: 'other@example.test',
          role: UserRole.admin,
        })),
      },
    } as unknown as PrismaService;

    const auditService = {
      log: mock.fn(async () => {}),
    } as unknown as AuditService;

    return new UserService(prisma, auditService);
  }

  it('prevents an admin from deleting their own account', async () => {
    const service = makeService(2);
    await assert.rejects(
      service.remove(adminId, {
        actor: {
          id: adminId,
          name: 'Admin',
          email: 'admin@example.test',
          role: UserRole.admin,
          institution: 'Inst',
          country: 'Brasil',
          city: null,
          lattes: null,
        },
      }),
      BadRequestException,
    );
  });

  it('prevents removing or demoting the last remaining administrator', async () => {
    const service = makeService(0);
    await assert.rejects(service.remove(otherId), BadRequestException);
    await assert.rejects(
      service.update(otherId, { role: UserRole.user }),
      BadRequestException,
    );
  });
});
