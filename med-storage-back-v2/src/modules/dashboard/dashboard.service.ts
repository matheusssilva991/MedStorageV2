import { Injectable } from '@nestjs/common';
import { SolicitationStatus } from '../../common/enums/solicitation-status.enum';
import { UserRole } from '../../common/enums/user-role.enum';
import type { SessionUser } from '../../common/types/session-user';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(actor: SessionUser) {
    const isAdmin = actor.role === UserRole.admin;

    const [
      databasesCount,
      imagesCount,
      examTypesCount,
      imageTypesCount,
      examTypesWithCount,
      imageTypesWithCount,
      recentDatabases,
      mySolicitationsGrouped,
    ] = await Promise.all([
      this.prisma.database.count(),
      this.prisma.medicalImage.count(),
      this.prisma.examType.count(),
      this.prisma.imageType.count(),
      this.prisma.examType.findMany({
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          _count: { select: { databases: true } },
        },
      }),
      this.prisma.imageType.findMany({
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          _count: { select: { databases: true } },
        },
      }),
      this.prisma.database.findMany({
        take: 5,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        include: {
          examType: true,
          imageType: true,
          _count: { select: { images: true } },
        },
      }),
      this.prisma.solicitation.groupBy({
        by: ['status'],
        where: { requesterId: actor.id },
        _count: { _all: true },
      }),
    ]);

    const mySolicitations = {
      pending: 0,
      accepted: 0,
      rejected: 0,
    };
    for (const row of mySolicitationsGrouped) {
      if (row.status === SolicitationStatus.pending) {
        mySolicitations.pending = row._count._all;
      } else if (row.status === SolicitationStatus.accepted) {
        mySolicitations.accepted = row._count._all;
      } else if (row.status === SolicitationStatus.rejected) {
        mySolicitations.rejected = row._count._all;
      }
    }

    const totals: Record<string, number> = {
      databases: databasesCount,
      images: imagesCount,
      examTypes: examTypesCount,
      imageTypes: imageTypesCount,
    };

    let recentAuditLogs: unknown[] | undefined;

    if (isAdmin) {
      const [
        usersCount,
        adminsCount,
        researchersCount,
        pendingSolicitationsCount,
        storageAggregate,
        auditLogs,
      ] = await Promise.all([
        this.prisma.user.count(),
        this.prisma.user.count({ where: { role: UserRole.admin } }),
        this.prisma.user.count({ where: { role: UserRole.user } }),
        this.prisma.solicitation.count({
          where: { status: SolicitationStatus.pending },
        }),
        this.prisma.medicalImage.aggregate({
          _sum: { sizeBytes: true },
        }),
        this.prisma.auditLog.findMany({
          take: 8,
          orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
          include: {
            actor: { select: { id: true, name: true, email: true } },
          },
        }),
      ]);

      totals.users = usersCount;
      totals.admins = adminsCount;
      totals.researchers = researchersCount;
      totals.pendingSolicitations = pendingSolicitationsCount;
      totals.totalStorageBytes = storageAggregate._sum.sizeBytes ?? 0;
      recentAuditLogs = auditLogs;
    }

    return {
      totals,
      databasesByExamType: examTypesWithCount.map((item) => ({
        id: item.id,
        name: item.name,
        count: item._count.databases,
      })),
      databasesByImageType: imageTypesWithCount.map((item) => ({
        id: item.id,
        name: item.name,
        count: item._count.databases,
      })),
      recentDatabases: recentDatabases.map(({ _count, ...db }) => ({
        ...db,
        imageCount: _count.images,
      })),
      mySolicitations,
      ...(recentAuditLogs !== undefined ? { recentAuditLogs } : {}),
    };
  }
}
