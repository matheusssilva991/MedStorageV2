import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { AuditAction } from '../../common/enums/audit-action.enum';
import { SolicitationStatus } from '../../common/enums/solicitation-status.enum';
import { SolicitationType } from '../../common/enums/solicitation-type.enum';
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
import { DatabaseService } from '../database/database.service';
import { CreateDatabaseDto } from '../database/dto/create-database.dto';
import { CreatePublicUserDto } from '../user/dto/create-public-user.dto';
import { PUBLIC_USER_SELECT } from '../user/user.constants';
import { type AuditContext, UserService } from '../user/user.service';
import { ApproveSolicitationDto } from './dto/approve-solicitation.dto';
import { RejectSolicitationDto } from './dto/reject-solicitation.dto';
import { SolicitationFilterDto } from './dto/solicitation-filter.dto';

const SOLICITATION_SELECT = {
  id: true,
  type: true,
  status: true,
  data: true,
  requesterId: true,
  reviewedById: true,
  reviewNote: true,
  reviewedAt: true,
  createdAt: true,
  updatedAt: true,
  requester: {
    select: { id: true, name: true, email: true },
  },
  reviewedBy: {
    select: { id: true, name: true, email: true },
  },
} satisfies Prisma.SolicitationSelect;

@Injectable()
export class SolicitationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly userService: UserService,
    private readonly databaseService: DatabaseService,
    private readonly auditService: AuditService,
  ) {}

  async createRegisterSolicitation(
    dto: CreatePublicUserDto,
    ipAddress?: string,
  ) {
    const email = dto.email.trim().toLowerCase();
    await this.userService.assertEmailAvailable(email);
    await this.assertNoPendingSolicitation(
      SolicitationType.newUser,
      'email',
      email,
    );

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const created = await this.prisma.solicitation.create({
      data: {
        type: SolicitationType.newUser,
        status: SolicitationStatus.pending,
        passwordHash,
        data: {
          name: dto.name,
          email,
          institution: dto.institution,
          country: dto.country,
          city: dto.city ?? null,
          lattes: dto.lattes ?? null,
        },
      },
      select: SOLICITATION_SELECT,
    });

    await this.auditService.log({
      actorEmail: email,
      action: AuditAction.SOLICITATION_CREATED,
      entityType: 'solicitation',
      entityId: created.id,
      details: { type: created.type, email },
      ipAddress,
    });

    return created;
  }

  async createDatabaseSolicitation(
    dto: CreateDatabaseDto,
    actor: SessionUser,
    ipAddress?: string,
  ) {
    await this.databaseService.assertNameAvailable(dto.name);
    await this.databaseService.validateTypeReferences(
      dto.examTypeId,
      dto.imageTypeId,
    );
    await this.assertNoPendingSolicitation(
      SolicitationType.newDatabase,
      'name',
      dto.name,
    );

    const created = await this.prisma.solicitation.create({
      data: {
        type: SolicitationType.newDatabase,
        status: SolicitationStatus.pending,
        requesterId: actor.id,
        data: {
          name: dto.name,
          description: dto.description,
          examTypeId: dto.examTypeId,
          imageTypeId: dto.imageTypeId,
          imageQuality: Array.from(new Set(dto.imageQuality)).sort(
            (a, b) => a - b,
          ),
          url: dto.url ?? '',
          path: dto.path ?? '',
        },
      },
      select: SOLICITATION_SELECT,
    });

    await this.auditService.log({
      actorId: actor.id,
      actorEmail: actor.email,
      action: AuditAction.SOLICITATION_CREATED,
      entityType: 'solicitation',
      entityId: created.id,
      details: { type: created.type, name: dto.name },
      ipAddress,
    });

    return created;
  }

  async findAll(query: SolicitationFilterDto) {
    return this.querySolicitations({}, query);
  }

  async findMine(actorId: string, query: SolicitationFilterDto) {
    return this.querySolicitations({ requesterId: actorId }, query);
  }

  async findOne(id: string, actor: SessionUser) {
    const solicitation = await this.prisma.solicitation.findUnique({
      where: { id },
      select: SOLICITATION_SELECT,
    });
    if (!solicitation) {
      throw new NotFoundException('Solicitação não encontrada.');
    }

    if (
      actor.role !== UserRole.admin &&
      solicitation.requesterId !== actor.id
    ) {
      throw new ForbiddenException(
        'Você não tem permissão para consultar esta solicitação.',
      );
    }

    return solicitation;
  }

  async approve(
    id: string,
    dto: ApproveSolicitationDto,
    context: AuditContext = {},
  ) {
    const now = new Date();
    const result = await this.prisma.$transaction(async (tx) => {
      const updatedCount = await tx.solicitation.updateMany({
        where: { id, status: SolicitationStatus.pending },
        data: {
          status: SolicitationStatus.accepted,
          reviewedById: context.actor?.id ?? null,
          reviewedAt: now,
          reviewNote: dto.reviewNote ?? null,
        },
      });

      if (updatedCount.count === 0) {
        const existing = await tx.solicitation.findUnique({
          where: { id },
          select: { id: true },
        });
        if (!existing) {
          throw new NotFoundException('Solicitação não encontrada.');
        }
        throw new BadRequestException('Solicitação já atendida.');
      }

      const solicitation = await tx.solicitation.findUniqueOrThrow({
        where: { id },
      });

      const payload = solicitation.data as Record<string, unknown>;
      let createdRecord: Record<string, unknown>;

      if (solicitation.type === SolicitationType.newUser) {
        const email = String(payload.email ?? '')
          .trim()
          .toLowerCase();
        if (!email || !solicitation.passwordHash) {
          throw new BadRequestException(
            'Dados da solicitação de usuário inválidos.',
          );
        }

        const existingUser = await tx.user.findUnique({
          where: { email },
          select: { id: true },
        });
        if (existingUser) {
          throw new ConflictException('E-mail já cadastrado.');
        }

        createdRecord = await tx.user.create({
          data: {
            name: String(payload.name ?? ''),
            email,
            passwordHash: solicitation.passwordHash,
            institution: String(payload.institution ?? ''),
            country: String(payload.country ?? ''),
            city:
              typeof payload.city === 'string' && payload.city
                ? payload.city
                : null,
            lattes:
              typeof payload.lattes === 'string' && payload.lattes
                ? payload.lattes
                : null,
            role: UserRole.user,
          },
          select: PUBLIC_USER_SELECT,
        });

        await tx.solicitation.update({
          where: { id },
          data: { passwordHash: null },
        });
      } else {
        const name = String(payload.name ?? '');
        const examTypeId = String(payload.examTypeId ?? '');
        const imageTypeId = String(payload.imageTypeId ?? '');
        const description = String(payload.description ?? '');
        const imageQuality = Array.isArray(payload.imageQuality)
          ? payload.imageQuality.map(Number)
          : [];

        const [existingDb, examType, imageType] = await Promise.all([
          tx.database.findUnique({ where: { name }, select: { id: true } }),
          tx.examType.findUnique({
            where: { id: examTypeId },
            select: { id: true },
          }),
          tx.imageType.findUnique({
            where: { id: imageTypeId },
            select: { id: true },
          }),
        ]);

        if (existingDb) {
          throw new ConflictException(
            'Já existe banco de imagens cadastrado com esse nome.',
          );
        }
        if (!examType) {
          throw new NotFoundException('Tipo de exame não encontrado.');
        }
        if (!imageType) {
          throw new NotFoundException('Tipo de imagem não encontrado.');
        }

        createdRecord = await tx.database.create({
          data: {
            name,
            description,
            examTypeId,
            imageTypeId,
            imageQuality,
            url: typeof payload.url === 'string' ? payload.url : '',
            path: typeof payload.path === 'string' ? payload.path : '',
          },
          include: {
            examType: true,
            imageType: true,
          },
        });
      }

      const publicSolicitation = await tx.solicitation.findUniqueOrThrow({
        where: { id },
        select: SOLICITATION_SELECT,
      });

      return { solicitation: publicSolicitation, created: createdRecord };
    });

    await this.auditService.log({
      actorId: context.actor?.id ?? null,
      actorEmail: context.actor?.email ?? null,
      action: AuditAction.SOLICITATION_APPROVED,
      entityType: 'solicitation',
      entityId: id,
      details: {
        type: result.solicitation.type,
        createdId: result.created.id,
      },
      ipAddress: context.ipAddress,
    });

    return result;
  }

  async reject(
    id: string,
    dto: RejectSolicitationDto,
    context: AuditContext = {},
  ) {
    const now = new Date();
    const updated = await this.prisma.$transaction(async (tx) => {
      const updatedCount = await tx.solicitation.updateMany({
        where: { id, status: SolicitationStatus.pending },
        data: {
          status: SolicitationStatus.rejected,
          passwordHash: null,
          reviewedById: context.actor?.id ?? null,
          reviewedAt: now,
          reviewNote: dto.reviewNote,
        },
      });

      if (updatedCount.count === 0) {
        const existing = await tx.solicitation.findUnique({
          where: { id },
          select: { id: true },
        });
        if (!existing) {
          throw new NotFoundException('Solicitação não encontrada.');
        }
        throw new BadRequestException('Solicitação já atendida.');
      }

      return tx.solicitation.findUniqueOrThrow({
        where: { id },
        select: SOLICITATION_SELECT,
      });
    });

    await this.auditService.log({
      actorId: context.actor?.id ?? null,
      actorEmail: context.actor?.email ?? null,
      action: AuditAction.SOLICITATION_REJECTED,
      entityType: 'solicitation',
      entityId: updated.id,
      details: { type: updated.type, reviewNote: dto.reviewNote },
      ipAddress: context.ipAddress,
    });

    return updated;
  }

  async remove(id: string, context: AuditContext = {}) {
    const existing = await this.prisma.solicitation.findUnique({
      where: { id },
      select: SOLICITATION_SELECT,
    });
    if (!existing) {
      throw new NotFoundException('Solicitação não encontrada.');
    }

    await this.prisma.solicitation.delete({ where: { id } });

    await this.auditService.log({
      actorId: context.actor?.id ?? null,
      actorEmail: context.actor?.email ?? null,
      action: AuditAction.SOLICITATION_DELETED,
      entityType: 'solicitation',
      entityId: id,
      details: { type: existing.type, status: existing.status },
      ipAddress: context.ipAddress,
    });

    return existing;
  }

  private async querySolicitations(
    baseWhere: Prisma.SolicitationWhereInput,
    query: SolicitationFilterDto,
  ) {
    const where: Prisma.SolicitationWhereInput = { ...baseWhere };

    if (query.type) where.type = query.type;
    if (query.status) where.status = query.status;
    if (query.name) {
      where.data = {
        path: ['name'],
        string_contains: query.name,
        mode: 'insensitive',
      };
    }

    const { page, limit, skip, take } = getPaginationParams(query);
    const orderBy = parseSort(query.sort, '-createdAt', [
      'type',
      'status',
      'createdAt',
      'updatedAt',
      'reviewedAt',
    ]);

    const [items, total] = await this.prisma.$transaction([
      this.prisma.solicitation.findMany({
        where,
        orderBy,
        skip,
        take,
        select: SOLICITATION_SELECT,
      }),
      this.prisma.solicitation.count({ where }),
    ]);

    return buildPaginatedResponse(items, total, page, limit);
  }

  private async assertNoPendingSolicitation(
    type: SolicitationType,
    field: string,
    value: string,
  ) {
    const existing = await this.prisma.solicitation.findFirst({
      where: {
        type,
        status: SolicitationStatus.pending,
        data: {
          path: [field],
          equals: value,
        },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(
        'Já existe uma solicitação pendente para este cadastro.',
      );
    }
  }
}
