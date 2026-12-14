import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { ApiEndpoint } from '../../docs/api-endpoint';
import { HealthResponse } from '../../docs/api-responses';
import { PrismaService } from '../../prisma/prisma.service';

@ApiTags('Saúde')
@Controller('api/health')
@SkipThrottle()
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiEndpoint('Verificar disponibilidade da API e do PostgreSQL', HealthResponse, {
    errors: { 503: 'Banco de dados indisponível.' },
  })
  async check() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException('Banco de dados indisponível.');
    }

    return {
      status: 'ok',
      database: 'up',
      timestamp: new Date().toISOString(),
    };
  }
}
