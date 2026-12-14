import {
  BadRequestException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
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
import { ImageFilterDto } from './dto/image-filter.dto';
import { UpdateImageDto } from './dto/update-image.dto';
import { ImageStorageService } from './image-storage.service';
import {
  detectImageFormat,
  sanitizeDownloadFilename,
  validateImageMetadata,
} from './image-validation';

const IMAGE_INCLUDE = {
  database: {
    select: {
      id: true,
      name: true,
      imageQuality: true,
      examType: { select: { id: true, name: true } },
      imageType: {
        select: {
          id: true,
          name: true,
          requiredData: true,
          optionalData: true,
        },
      },
    },
  },
  uploadedBy: {
    select: { id: true, name: true, email: true },
  },
} satisfies Prisma.MedicalImageInclude;

@Injectable()
export class MedicalImageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: ImageStorageService,
    private readonly config: ConfigService,
    private readonly auditService: AuditService,
  ) {}

  async upload(
    databaseId: string,
    file: Express.Multer.File | undefined,
    rawMetadata: string | undefined,
    rawQuality: string | undefined,
    context: AuditContext = {},
  ) {
    if (!file || !file.buffer?.length) {
      throw new BadRequestException('Envie um arquivo de imagem válido.');
    }

    const maxSizeMb = this.config.get<number>('MAX_UPLOAD_SIZE_MB') ?? 15;
    if (file.size > maxSizeMb * 1024 * 1024) {
      throw new PayloadTooLargeException(
        `O arquivo excede o limite de ${maxSizeMb} MB.`,
      );
    }

    const detected = detectImageFormat(file.buffer);
    if (!detected) {
      throw new BadRequestException(
        'Formato de arquivo não suportado. Envie PNG, JPEG, WebP, BMP, TIFF ou DICOM.',
      );
    }

    const database = await this.prisma.database.findUnique({
      where: { id: databaseId },
      include: { imageType: true },
    });
    if (!database) {
      throw new NotFoundException('Banco de imagens não encontrado.');
    }

    let parsedMetadata: unknown = {};
    if (rawMetadata !== undefined && rawMetadata.trim() !== '') {
      try {
        parsedMetadata = JSON.parse(rawMetadata);
      } catch {
        throw new BadRequestException(
          'O campo metadata deve conter um JSON válido.',
        );
      }
    }

    const metadata = validateImageMetadata(parsedMetadata, database.imageType);

    let quality: number | null = null;
    if (rawQuality !== undefined && rawQuality.trim() !== '') {
      const num = Number(rawQuality);
      if (!Number.isInteger(num) || !database.imageQuality.includes(num)) {
        throw new BadRequestException(
          'A qualidade informada não é permitida para este banco de imagens.',
        );
      }
      quality = num;
    }

    const saved = await this.storage.save(file.buffer, detected.extension);

    try {
      const created = await this.prisma.medicalImage.create({
        data: {
          databaseId: database.id,
          uploadedById: context.actor?.id ?? null,
          originalName: sanitizeDownloadFilename(file.originalname),
          storedName: saved.storedName,
          mimeType: detected.mimeType,
          sizeBytes: saved.sizeBytes,
          sha256: saved.sha256,
          quality,
          metadata,
        },
        include: IMAGE_INCLUDE,
      });

      await this.auditService.log({
        actorId: context.actor?.id ?? null,
        actorEmail: context.actor?.email ?? null,
        action: AuditAction.IMAGE_UPLOADED,
        entityType: 'medicalImage',
        entityId: created.id,
        details: {
          databaseId: database.id,
          originalName: created.originalName,
          mimeType: created.mimeType,
          sizeBytes: created.sizeBytes,
        },
        ipAddress: context.ipAddress,
      });

      return this.toPublicImage(created);
    } catch (error) {
      await this.storage.remove(saved.storedName);
      throw error;
    }
  }

  async findAll(query: ImageFilterDto) {
    const where: Prisma.MedicalImageWhereInput = {};

    if (query.databaseId) where.databaseId = query.databaseId;
    if (query.quality !== undefined) where.quality = query.quality;
    if (query.search) {
      where.originalName = { contains: query.search, mode: 'insensitive' };
    }
    if (query.examTypeId || query.imageTypeId) {
      where.database = {
        ...(query.examTypeId ? { examTypeId: query.examTypeId } : {}),
        ...(query.imageTypeId ? { imageTypeId: query.imageTypeId } : {}),
      };
    }

    const { page, limit, skip, take } = getPaginationParams(query);
    const orderBy = parseSort(query.sort, '-createdAt', [
      'originalName',
      'sizeBytes',
      'quality',
      'createdAt',
      'updatedAt',
    ]);

    const [items, total] = await this.prisma.$transaction([
      this.prisma.medicalImage.findMany({
        where,
        orderBy,
        skip,
        take,
        include: IMAGE_INCLUDE,
      }),
      this.prisma.medicalImage.count({ where }),
    ]);

    return buildPaginatedResponse(
      items.map((item) => this.toPublicImage(item)),
      total,
      page,
      limit,
    );
  }

  async findOne(id: string) {
    const image = await this.prisma.medicalImage.findUnique({
      where: { id },
      include: IMAGE_INCLUDE,
    });
    if (!image) {
      throw new NotFoundException('Imagem não encontrada.');
    }
    return this.toPublicImage(image);
  }

  async getFile(id: string) {
    const image = await this.prisma.medicalImage.findUnique({
      where: { id },
      select: {
        id: true,
        storedName: true,
        originalName: true,
        mimeType: true,
        sizeBytes: true,
      },
    });
    if (!image) {
      throw new NotFoundException('Imagem não encontrada.');
    }

    const stream = await this.storage.openReadStream(image.storedName);
    return {
      stream,
      mimeType: image.mimeType,
      originalName: sanitizeDownloadFilename(image.originalName),
      sizeBytes: image.sizeBytes,
    };
  }

  async update(
    id: string,
    dto: UpdateImageDto,
    context: AuditContext = {},
  ) {
    const existing = await this.prisma.medicalImage.findUnique({
      where: { id },
      include: { database: { include: { imageType: true } } },
    });
    if (!existing) {
      throw new NotFoundException('Imagem não encontrada.');
    }

    let nextQuality = existing.quality;
    if (dto.quality !== undefined) {
      if (
        dto.quality !== null &&
        !existing.database.imageQuality.includes(dto.quality)
      ) {
        throw new BadRequestException(
          'A qualidade informada não é permitida para este banco de imagens.',
        );
      }
      nextQuality = dto.quality;
    }

    const nextMetadata =
      dto.metadata !== undefined
        ? validateImageMetadata(dto.metadata, existing.database.imageType)
        : (existing.metadata as Prisma.InputJsonValue);

    const updated = await this.prisma.medicalImage.update({
      where: { id },
      data: {
        quality: nextQuality,
        metadata: nextMetadata,
      },
      include: IMAGE_INCLUDE,
    });

    await this.auditService.log({
      actorId: context.actor?.id ?? null,
      actorEmail: context.actor?.email ?? null,
      action: AuditAction.IMAGE_UPDATED,
      entityType: 'medicalImage',
      entityId: updated.id,
      details: { databaseId: updated.databaseId },
      ipAddress: context.ipAddress,
    });

    return this.toPublicImage(updated);
  }

  async remove(id: string, context: AuditContext = {}) {
    const existing = await this.prisma.medicalImage.findUnique({
      where: { id },
      include: IMAGE_INCLUDE,
    });
    if (!existing) {
      throw new NotFoundException('Imagem não encontrada.');
    }

    await this.prisma.medicalImage.delete({ where: { id } });
    await this.storage.remove(existing.storedName);

    await this.auditService.log({
      actorId: context.actor?.id ?? null,
      actorEmail: context.actor?.email ?? null,
      action: AuditAction.IMAGE_DELETED,
      entityType: 'medicalImage',
      entityId: existing.id,
      details: {
        databaseId: existing.databaseId,
        originalName: existing.originalName,
      },
      ipAddress: context.ipAddress,
    });

    return this.toPublicImage(existing);
  }

  private toPublicImage<T extends { storedName: string }>(
    record: T,
  ): Omit<T, 'storedName'> {
    const { storedName: _storedName, ...rest } = record;
    return rest;
  }
}
