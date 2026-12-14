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
import { CreateImageTypeDto } from './dto/create-image-type.dto';
import { ImageTypeFilterDto } from './dto/image-type-filter.dto';
import { UpdateImageTypeDto } from './dto/update-image-type.dto';

@Injectable()
export class ImageTypeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async create(data: CreateImageTypeDto, context: AuditContext = {}) {
    await this.assertNameAvailable(data.name);

    const requiredSet = new Set(data.requiredData);
    const optionalData = (data.optionalData ?? []).filter(
      (field) => !requiredSet.has(field),
    );

    const created = await this.prisma.imageType.create({
      data: {
        name: data.name,
        description: data.description,
        requiredData: data.requiredData,
        optionalData,
      },
      include: { _count: { select: { databases: true } } },
    });

    await this.auditService.log({
      actorId: context.actor?.id ?? null,
      actorEmail: context.actor?.email ?? null,
      action: AuditAction.IMAGE_TYPE_CREATED,
      entityType: 'imageType',
      entityId: created.id,
      details: { name: created.name },
      ipAddress: context.ipAddress,
    });

    return this.mapResponse(created);
  }

  async findAll(query: ImageTypeFilterDto) {
    const where: Prisma.ImageTypeWhereInput = query.name
      ? { name: { contains: query.name, mode: 'insensitive' } }
      : {};

    const { page, limit, skip, take } = getPaginationParams(query);
    const orderBy = parseSort(query.sort, 'name', [
      'name',
      'createdAt',
      'updatedAt',
    ]);

    const [items, total] = await this.prisma.$transaction([
      this.prisma.imageType.findMany({
        where,
        orderBy,
        skip,
        take,
        include: { _count: { select: { databases: true } } },
      }),
      this.prisma.imageType.count({ where }),
    ]);

    return buildPaginatedResponse(
      items.map((item) => this.mapResponse(item)),
      total,
      page,
      limit,
    );
  }

  async findOne(id: string) {
    const imageType = await this.prisma.imageType.findUnique({
      where: { id },
      include: { _count: { select: { databases: true } } },
    });
    if (!imageType) {
      throw new NotFoundException('Tipo de imagem não encontrado.');
    }
    return this.mapResponse(imageType);
  }

  async update(
    id: string,
    data: UpdateImageTypeDto,
    context: AuditContext = {},
  ) {
    const existing = await this.findOne(id);
    if (data.name !== undefined && data.name !== existing.name) {
      await this.assertNameAvailable(data.name);
    }

    const nextRequired = data.requiredData ?? existing.requiredData;
    const requiredSet = new Set(nextRequired);
    const nextOptional = (data.optionalData ?? existing.optionalData).filter(
      (field) => !requiredSet.has(field),
    );

    const updated = await this.prisma.imageType.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.description !== undefined
          ? { description: data.description }
          : {}),
        ...(data.requiredData !== undefined
          ? { requiredData: nextRequired }
          : {}),
        ...(data.optionalData !== undefined || data.requiredData !== undefined
          ? { optionalData: nextOptional }
          : {}),
      },
      include: { _count: { select: { databases: true } } },
    });

    await this.auditService.log({
      actorId: context.actor?.id ?? null,
      actorEmail: context.actor?.email ?? null,
      action: AuditAction.IMAGE_TYPE_UPDATED,
      entityType: 'imageType',
      entityId: updated.id,
      details: { name: updated.name },
      ipAddress: context.ipAddress,
    });

    return this.mapResponse(updated);
  }

  async remove(id: string, context: AuditContext = {}) {
    await this.findOne(id);

    const linkedDatabases = await this.prisma.database.count({
      where: { imageTypeId: id },
    });
    if (linkedDatabases > 0) {
      throw new ConflictException(
        'Não é possível excluir este tipo de imagem, pois ele está associado a um ou mais bancos de imagens.',
      );
    }

    const deleted = await this.prisma.imageType.delete({
      where: { id },
      include: { _count: { select: { databases: true } } },
    });

    await this.auditService.log({
      actorId: context.actor?.id ?? null,
      actorEmail: context.actor?.email ?? null,
      action: AuditAction.IMAGE_TYPE_DELETED,
      entityType: 'imageType',
      entityId: deleted.id,
      details: { name: deleted.name },
      ipAddress: context.ipAddress,
    });

    return this.mapResponse(deleted);
  }

  private async assertNameAvailable(name: string) {
    const existing = await this.prisma.imageType.findUnique({
      where: { name },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Tipo de imagem já foi cadastrado.');
    }
  }

  private mapResponse(
    record: Prisma.ImageTypeGetPayload<{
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
