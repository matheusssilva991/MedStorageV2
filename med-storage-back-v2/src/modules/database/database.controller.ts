import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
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
  DatabaseResponse,
  PaginatedApiResponse,
} from '../../docs/api-responses';
import { DatabaseService } from './database.service';
import { CreateDatabaseDto } from './dto/create-database.dto';
import { DatabaseFilterDto } from './dto/database-filter.dto';
import { UpdateDatabaseDto } from './dto/update-database.dto';

const PaginatedDatabasesResponse = PaginatedApiResponse(DatabaseResponse);

@ApiTags('Bancos de imagens')
@Controller('api/databases')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DatabaseController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Post()
  @Roles(UserRole.admin)
  @ApiEndpoint('Cadastrar banco de imagens', DatabaseResponse, {
    created: true,
    errors: {
      400: 'Dados inválidos.',
      404: 'Tipo de exame ou de imagem não encontrado.',
      409: 'Nome já cadastrado.',
    },
  })
  @ApiAuthenticated([UserRole.admin])
  async create(
    @Body() createDatabaseDto: CreateDatabaseDto,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.databaseService.create(createDatabaseDto, { actor, ipAddress });
  }

  @Get()
  @Roles(UserRole.admin, UserRole.user)
  @ApiEndpoint('Listar bancos de imagens', PaginatedDatabasesResponse, {
    errors: { 400: 'Filtros, paginação ou ordenação inválidos.' },
  })
  @ApiAuthenticated([UserRole.admin, UserRole.user])
  async findAll(@Query() query: DatabaseFilterDto) {
    return this.databaseService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.admin, UserRole.user)
  @ApiEndpoint('Consultar banco de imagens', DatabaseResponse, {
    id: true,
    errors: { 404: 'Registro não encontrado.' },
  })
  @ApiAuthenticated([UserRole.admin, UserRole.user])
  async findOne(@ParamUUID() id: string) {
    return this.databaseService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.admin)
  @ApiEndpoint('Atualizar parcialmente um banco de imagens', DatabaseResponse, {
    id: true,
    errors: {
      400: 'Identificador ou dados inválidos.',
      404: 'Banco de imagens ou tipo associado não encontrado.',
      409: 'Nome em uso.',
    },
  })
  @ApiAuthenticated([UserRole.admin])
  async update(
    @ParamUUID() id: string,
    @Body() updateDatabaseDto: UpdateDatabaseDto,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.databaseService.update(id, updateDatabaseDto, {
      actor,
      ipAddress,
    });
  }

  @Delete(':id')
  @Roles(UserRole.admin)
  @ApiEndpoint('Excluir banco de imagens', DatabaseResponse, {
    id: true,
    errors: { 404: 'Registro não encontrado.' },
  })
  @ApiAuthenticated([UserRole.admin])
  async remove(
    @ParamUUID() id: string,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.databaseService.remove(id, { actor, ipAddress });
  }
}
