import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ClientIp } from '../../common/decorators/client-ip.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ParamUUID } from '../../common/decorators/param-uuid.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums/user-role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { SessionUser } from '../../common/types/session-user';
import { ApiAuthenticated, ApiEndpoint } from '../../docs/api-endpoint';
import {
  ApproveSolicitationResponse,
  PaginatedApiResponse,
  SolicitationResponse,
} from '../../docs/api-responses';
import { CreateDatabaseDto } from '../database/dto/create-database.dto';
import { CreatePublicUserDto } from '../user/dto/create-public-user.dto';
import { ApproveSolicitationDto } from './dto/approve-solicitation.dto';
import { RejectSolicitationDto } from './dto/reject-solicitation.dto';
import { SolicitationFilterDto } from './dto/solicitation-filter.dto';
import { SolicitationService } from './solicitation.service';

const PaginatedSolicitationsResponse =
  PaginatedApiResponse(SolicitationResponse);

function publicSolicitationThrottleLimit() {
  const value = Number(process.env.AUTH_THROTTLE_LIMIT ?? 10);
  return Number.isSafeInteger(value) && value > 0 ? value : 10;
}

@ApiTags('Solicitações')
@Controller('api/solicitations')
export class SolicitationController {
  constructor(private readonly solicitationService: SolicitationService) {}

  @Post('register')
  @Throttle({ default: { limit: publicSolicitationThrottleLimit, ttl: 60_000 } })
  @ApiEndpoint('Solicitar cadastro de pesquisador (público)', SolicitationResponse, {
    created: true,
    errors: {
      400: 'Dados inválidos.',
      409: 'E-mail já cadastrado ou solicitação pendente.',
    },
  })
  async createRegister(
    @Body() dto: CreatePublicUserDto,
    @ClientIp() ipAddress?: string,
  ) {
    return this.solicitationService.createRegisterSolicitation(dto, ipAddress);
  }

  @Post('database')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin, UserRole.user)
  @ApiEndpoint('Solicitar cadastro de banco de imagens', SolicitationResponse, {
    created: true,
    errors: {
      400: 'Dados inválidos.',
      404: 'Tipo associado não encontrado.',
      409: 'Banco de imagens ou solicitação pendente já existente.',
    },
  })
  @ApiAuthenticated([UserRole.admin, UserRole.user])
  async createDatabase(
    @Body() dto: CreateDatabaseDto,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.solicitationService.createDatabaseSolicitation(
      dto,
      actor,
      ipAddress,
    );
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin, UserRole.user)
  @ApiEndpoint('Listar minhas solicitações', PaginatedSolicitationsResponse, {
    errors: { 400: 'Filtros, paginação ou ordenação inválidos.' },
  })
  @ApiAuthenticated([UserRole.admin, UserRole.user])
  async findMine(
    @CurrentUser() actor: SessionUser,
    @Query() query: SolicitationFilterDto,
  ) {
    return this.solicitationService.findMine(actor.id, query);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiEndpoint('Listar todas as solicitações', PaginatedSolicitationsResponse, {
    errors: { 400: 'Filtros, paginação ou ordenação inválidos.' },
  })
  @ApiAuthenticated([UserRole.admin])
  async findAll(@Query() query: SolicitationFilterDto) {
    return this.solicitationService.findAll(query);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin, UserRole.user)
  @ApiEndpoint('Consultar solicitação', SolicitationResponse, {
    id: true,
    errors: { 404: 'Registro não encontrado.' },
  })
  @ApiAuthenticated([UserRole.admin, UserRole.user])
  async findOne(
    @ParamUUID() id: string,
    @CurrentUser() actor: SessionUser,
  ) {
    return this.solicitationService.findOne(id, actor);
  }

  @Post(':id/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiEndpoint('Aprovar solicitação pendente', ApproveSolicitationResponse, {
    id: true,
    created: true,
    errors: {
      400: 'Solicitação já atendida ou dados inválidos.',
      404: 'Solicitação ou tipo associado não encontrado.',
      409: 'E-mail ou nome de banco já em uso.',
    },
  })
  @ApiAuthenticated([UserRole.admin])
  async approve(
    @ParamUUID() id: string,
    @Body() dto: ApproveSolicitationDto,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.solicitationService.approve(id, dto, { actor, ipAddress });
  }

  @Post(':id/reject')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiEndpoint('Rejeitar solicitação pendente', SolicitationResponse, {
    id: true,
    created: true,
    errors: {
      400: 'Justificativa ausente ou solicitação já atendida.',
      404: 'Solicitação não encontrada.',
    },
  })
  @ApiAuthenticated([UserRole.admin])
  async reject(
    @ParamUUID() id: string,
    @Body() dto: RejectSolicitationDto,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.solicitationService.reject(id, dto, { actor, ipAddress });
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiEndpoint('Excluir solicitação', SolicitationResponse, {
    id: true,
    errors: { 404: 'Registro não encontrado.' },
  })
  @ApiAuthenticated([UserRole.admin])
  async remove(
    @ParamUUID() id: string,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.solicitationService.remove(id, { actor, ipAddress });
  }
}
