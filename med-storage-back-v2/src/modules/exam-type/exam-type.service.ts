import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditAction } from '../../common/enums/audit-action.enum';
import {
  buildPaginatedResponse,
  getPaginationParams,
  parseSort,
} from '../../common/pagination/list-query';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import type { AuditContext } from '../user/user.service';
import { CreateExamTypeDto } from './dto/create-exam-type.dto';
import { ExamTypeFilterDto } from './dto/exam-type-filter.dto';
import { UpdateExamTypeDto } from './dto/update-exam-type.dto';

@Injectable()
export class ExamTypeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async create(data: CreateExamTypeDto, context: AuditContext = {}) {
    await this.assertNameAvailable(data.name);

    const created = await this.prisma.examType.create({
      data: { name: data.name },
      include: { _count: { select: { databases: true } } },
    });

    await this.auditService.log({
      actorId: context.actor?.id ?? null,
      actorEmail: context.actor?.email ?? null,
      action: AuditAction.EXAM_TYPE_CREATED,
      entityType: 'examType',
      entityId: created.id,
      details: { name: created.name },
      ipAddress: context.ipAddress,
    });

    return this.mapResponse(created);
  }

  async findAll(query: ExamTypeFilterDto) {
    const where: Prisma.ExamTypeWhereInput = query.name
      ? { name: { contains: query.name, mode: 'insensitive' } }
      : {};

    const { page, limit, skip, take } = getPaginationParams(query);
    const orderBy = parseSort(query.sort, 'name', [
      'name',
      'createdAt',
      'updatedAt',
    ]);

    const [items, total] = await this.prisma.$transaction([
      this.prisma.examType.findMany({
        where,
        orderBy,
        skip,
        take,
        include: { _count: { select: { databases: true } } },
      }),
      this.prisma.examType.count({ where }),
    ]);

    return buildPaginatedResponse(
      items.map((item) => this.mapResponse(item)),
      total,
      page,
      limit,
    );
  }

  async findOne(id: string) {
    const examType = await this.prisma.examType.findUnique({
      where: { id },
      include: { _count: { select: { databases: true } } },
    });
    if (!examType) {
      throw new NotFoundException('Tipo de exame não encontrado.');
    }
    return this.mapResponse(examType);
  }

  async update(
    id: string,
    data: UpdateExamTypeDto,
    context: AuditContext = {},
  ) {
    const existing = await this.findOne(id);
    if (data.name !== undefined && data.name !== existing.name) {
      await this.assertNameAvailable(data.name);
    }

    const updated = await this.prisma.examType.update({
      where: { id },
      data: { ...(data.name !== undefined ? { name: data.name } : {}) },
      include: { _count: { select: { databases: true } } },
    });

    await this.auditService.log({
      actorId: context.actor?.id ?? null,
      actorEmail: context.actor?.email ?? null,
      action: AuditAction.EXAM_TYPE_UPDATED,
      entityType: 'examType',
      entityId: updated.id,
      details: { name: updated.name },
      ipAddress: context.ipAddress,
    });

    return this.mapResponse(updated);
  }

  async remove(id: string, context: AuditContext = {}) {
    await this.findOne(id);

    const linkedDatabases = await this.prisma.database.count({
      where: { examTypeId: id },
    });
    if (linkedDatabases > 0) {
      throw new ConflictException(
        'Não é possível excluir um tipo de exame que está sendo utilizado por bancos de imagens.',
      );
    }

    const deleted = await this.prisma.examType.delete({
      where: { id },
      include: { _count: { select: { databases: true } } },
    });

    await this.auditService.log({
      actorId: context.actor?.id ?? null,
      actorEmail: context.actor?.email ?? null,
      action: AuditAction.EXAM_TYPE_DELETED,
      entityType: 'examType',
      entityId: deleted.id,
      details: { name: deleted.name },
      ipAddress: context.ipAddress,
    });

    return this.mapResponse(deleted);
  }

  private async assertNameAvailable(name: string) {
    const existing = await this.prisma.examType.findUnique({
      where: { name },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Tipo de exame já cadastrado.');
    }
  }

  private mapResponse(
    record: Prisma.ExamTypeGetPayload<{
      include: { _count: { select: { databases: true } } };
    }>,
  ) {
    const { _count, ...rest } = record;
    return {
      ...rest,
      databaseCount: _count.databases,
    };
  }
}
