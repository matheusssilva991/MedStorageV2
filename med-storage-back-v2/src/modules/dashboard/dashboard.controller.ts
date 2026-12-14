import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { SessionUser } from '../../common/types/session-user';
import { ApiAuthenticated, ApiEndpoint } from '../../docs/api-endpoint';
import { DashboardStatsResponse } from '../../docs/api-responses';
import { DashboardService } from './dashboard.service';

@ApiTags('Dashboard')
@Controller('api/dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  @Roles(UserRole.admin, UserRole.user)
  @ApiEndpoint(
    'Consultar estatísticas gerais do acervo',
    DashboardStatsResponse,
  )
  @ApiAuthenticated([UserRole.admin, UserRole.user])
  async getStats(@CurrentUser() actor: SessionUser) {
    return this.dashboardService.getStats(actor);
  }
}
