import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditAction } from '../../common/enums/audit-action.enum';
import {
  buildPaginatedResponse,
  getPaginationParams,
  parseSort,
} from '../../common/pagination/list-query';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogFilterDto } from './dto/audit-log-filter.dto';

export interface CreateAuditLogInput {
  actorId?: string | null;
  actorEmail?: string | null;
  action: AuditAction;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown> | null;
  ipAddress?: string | null;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(entry: CreateAuditLogInput): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          actorId: entry.actorId ?? null,
          actorEmail: entry.actorEmail ?? null,
          action: entry.action,
          entityType: entry.entityType,
          entityId: entry.entityId ?? null,
          details: (entry.details ?? Prisma.JsonNull) as Prisma.InputJsonValue,
          ipAddress: entry.ipAddress ?? null,
        },
      });
    } catch (error) {
      this.logger.error(
        `Falha ao registrar log de auditoria (${entry.action}): ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  async findAll(query: AuditLogFilterDto) {
    const where: Prisma.AuditLogWhereInput = {};

    if (query.action) where.action = query.action;
    if (query.entityType) {
      where.entityType = { contains: query.entityType, mode: 'insensitive' };
    }
    if (query.actorId) where.actorId = query.actorId;
    if (query.search) {
      where.OR = [
        { actorEmail: { contains: query.search, mode: 'insensitive' } },
        { entityType: { contains: query.search, mode: 'insensitive' } },
        { entityId: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.from || query.to) {
      where.createdAt = {
        ...(query.from ? { gte: new Date(query.from) } : {}),
        ...(query.to ? { lte: new Date(query.to) } : {}),
      };
    }

    const { page, limit, skip, take } = getPaginationParams(query);
    const orderBy = parseSort(query.sort, '-createdAt', [
      'createdAt',
      'action',
      'entityType',
    ]);

    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        orderBy,
        skip,
        take,
        include: {
          actor: {
            select: { id: true, name: true, email: true },
          },
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return buildPaginatedResponse(items, total, page, limit);
  }
}
