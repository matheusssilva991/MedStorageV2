import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ApiAuthenticated, ApiEndpoint } from '../../docs/api-endpoint';
import {
  AuditLogResponse,
  PaginatedApiResponse,
} from '../../docs/api-responses';
import { AuditService } from './audit.service';
import { AuditLogFilterDto } from './dto/audit-log-filter.dto';

const PaginatedAuditLogsResponse = PaginatedApiResponse(AuditLogResponse);

@ApiTags('Auditoria')
@Controller('api/audit-logs')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @Roles(UserRole.admin)
  @ApiEndpoint('Listar eventos de auditoria', PaginatedAuditLogsResponse)
  @ApiAuthenticated([UserRole.admin])
  async findAll(@Query() query: AuditLogFilterDto) {
    return this.auditService.findAll(query);
  }
}
