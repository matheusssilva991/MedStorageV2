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
import { ImageStorageService } from '../image/image-storage.service';
import type { AuditContext } from '../user/user.service';
import { CreateDatabaseDto } from './dto/create-database.dto';
import { DatabaseFilterDto } from './dto/database-filter.dto';
import { UpdateDatabaseDto } from './dto/update-database.dto';

const DATABASE_INCLUDE = {
  examType: true,
  imageType: true,
  _count: { select: { images: true } },
} satisfies Prisma.DatabaseInclude;

@Injectable()
export class DatabaseService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly imageStorage: ImageStorageService,
  ) {}

  async create(data: CreateDatabaseDto, context: AuditContext = {}) {
    await this.assertNameAvailable(data.name);
    await this.validateTypeReferences(data.examTypeId, data.imageTypeId);

    const created = await this.prisma.database.create({
      data: {
        name: data.name,
        description: data.description,
        imageQuality: Array.from(new Set(data.imageQuality)).sort((a, b) => a - b),
        examTypeId: data.examTypeId,
        imageTypeId: data.imageTypeId,
        url: data.url ?? '',
        path: data.path ?? '',
      },
      include: DATABASE_INCLUDE,
    });

    await this.auditService.log({
      actorId: context.actor?.id ?? null,
      actorEmail: context.actor?.email ?? null,
      action: AuditAction.DATABASE_CREATED,
      entityType: 'database',
      entityId: created.id,
      details: { name: created.name },
      ipAddress: context.ipAddress,
    });

    return this.mapResponse(created);
  }

  async findAll(query: DatabaseFilterDto) {
    const where: Prisma.DatabaseWhereInput = {};

    if (query.name) {
      where.name = { contains: query.name, mode: 'insensitive' };
    }
    if (query.description) {
      where.description = { contains: query.description, mode: 'insensitive' };
    }
    if (query.imageQuality?.length) {
      where.imageQuality = { hasSome: query.imageQuality };
    }
    if (query.examTypeId) {
      where.examTypeId = query.examTypeId;
    } else if (query.examType) {
      where.examType = {
        name: { contains: query.examType, mode: 'insensitive' },
      };
    }
    if (query.imageTypeId) {
      where.imageTypeId = query.imageTypeId;
    } else if (query.imageType) {
      where.imageType = {
        name: { contains: query.imageType, mode: 'insensitive' },
      };
    }

    const { page, limit, skip, take } = getPaginationParams(query);
    const orderBy = parseSort(query.sort, 'createdAt', [
      'name',
      'description',
      'createdAt',
      'updatedAt',
    ]);

    const [items, total] = await this.prisma.$transaction([
      this.prisma.database.findMany({
        where,
        orderBy,
        skip,
        take,
        include: DATABASE_INCLUDE,
      }),
      this.prisma.database.count({ where }),
    ]);

    return buildPaginatedResponse(
      items.map((item) => this.mapResponse(item)),
      total,
      page,
      limit,
    );
  }

  async findOne(id: string) {
    const database = await this.prisma.database.findUnique({
      where: { id },
      include: DATABASE_INCLUDE,
    });
    if (!database) {
      throw new NotFoundException('Banco de imagens não encontrado.');
    }
    return this.mapResponse(database);
  }

  async update(
    id: string,
    data: UpdateDatabaseDto,
    context: AuditContext = {},
  ) {
    const existing = await this.findOne(id);

    if (data.name !== undefined && data.name !== existing.name) {
      await this.assertNameAvailable(data.name);
    }
    await this.validateTypeReferences(data.examTypeId, data.imageTypeId);

    const updated = await this.prisma.database.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.description !== undefined
          ? { description: data.description }
          : {}),
        ...(data.imageQuality !== undefined
          ? {
              imageQuality: Array.from(new Set(data.imageQuality)).sort(
                (a, b) => a - b,
              ),
            }
          : {}),
        ...(data.examTypeId !== undefined
          ? { examTypeId: data.examTypeId }
          : {}),
        ...(data.imageTypeId !== undefined
          ? { imageTypeId: data.imageTypeId }
          : {}),
        ...(data.url !== undefined ? { url: data.url ?? '' } : {}),
        ...(data.path !== undefined ? { path: data.path ?? '' } : {}),
      },
      include: DATABASE_INCLUDE,
    });

    await this.auditService.log({
      actorId: context.actor?.id ?? null,
      actorEmail: context.actor?.email ?? null,
      action: AuditAction.DATABASE_UPDATED,
      entityType: 'database',
      entityId: updated.id,
      details: { name: updated.name },
      ipAddress: context.ipAddress,
    });

    return this.mapResponse(updated);
  }

  async remove(id: string, context: AuditContext = {}) {
    await this.findOne(id);

    const images = await this.prisma.medicalImage.findMany({
      where: { databaseId: id },
      select: { storedName: true },
    });

    const deleted = await this.prisma.database.delete({
      where: { id },
      include: DATABASE_INCLUDE,
    });

    if (images.length) {
      await this.imageStorage.removeMany(images.map((img) => img.storedName));
    }

    await this.auditService.log({
      actorId: context.actor?.id ?? null,
      actorEmail: context.actor?.email ?? null,
      action: AuditAction.DATABASE_DELETED,
      entityType: 'database',
      entityId: deleted.id,
      details: { name: deleted.name, deletedImages: images.length },
      ipAddress: context.ipAddress,
    });

    return this.mapResponse(deleted);
  }

  async validateTypeReferences(examTypeId?: string, imageTypeId?: string) {
    if (examTypeId !== undefined) {
      const exists = await this.prisma.examType.findUnique({
        where: { id: examTypeId },
        select: { id: true },
      });
      if (!exists) {
        throw new NotFoundException('Tipo de exame não encontrado.');
      }
    }

    if (imageTypeId !== undefined) {
      const exists = await this.prisma.imageType.findUnique({
        where: { id: imageTypeId },
        select: { id: true },
      });
      if (!exists) {
        throw new NotFoundException('Tipo de imagem não encontrado.');
      }
    }
  }

  async assertNameAvailable(name: string) {
    const existing = await this.prisma.database.findUnique({
      where: { name },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(
        'Já existe banco de imagens cadastrado com esse nome.',
      );
    }
  }

  private mapResponse(
    record: Prisma.DatabaseGetPayload<{ include: typeof DATABASE_INCLUDE }>,
  ) {
    const { _count, ...rest } = record;
    return {
      ...rest,
      imageCount: _count.images,
    };
  }
}
