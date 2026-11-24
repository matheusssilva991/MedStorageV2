import { ApiTags } from '@nestjs/swagger';
import { ApiEndpoint } from '../../docs/api-endpoint';
import {
  DatabaseDetailsResponse,
  DatabaseResponse,
} from '../../docs/api-responses';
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
import { Types } from 'mongoose';
import { ParamID } from '../../decorators/params-id.decorator';
import { Roles } from '../../decorators/role.decorator';
import { UserRole } from '../../enum/userRole.enum';
import { JwtAuthGuard } from '../../guards/auth.guard';
import { RolesGuard } from '../../guards/role.guard';
import { DatabaseService } from './database.service';
import { CreateDatabaseBySolicitationDto } from './dto/create-database-by-solicitation.dto';
import { CreateDatabaseDto } from './dto/create-database.dto';
import { DatabaseFilterDto } from './dto/database-filter.dto';
import { UpdateDatabaseDto } from './dto/update-database.dto';

@ApiTags('Bancos de imagens')
@Controller('api')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DatabaseController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Post('database')
  @Roles(UserRole.Admin)
  @ApiEndpoint('Cadastrar banco de imagens', DatabaseResponse, {
    created: true,
    errors: {
      400: 'Dados inválidos ou nome já cadastrado.',
      404: 'Tipo de exame ou de imagem não encontrado.',
    },
  })
  async create(@Body() createDatabaseDto: CreateDatabaseDto) {
    return this.databaseService.create(createDatabaseDto);
  }

  @Post('database-by-solicitation')
  @Roles(UserRole.Admin)
  @ApiEndpoint('Aprovar solicitação de banco de imagens', DatabaseResponse, {
    created: true,
    errors: {
      400: 'Solicitação inválida, já atendida ou nome em uso.',
      404: 'Solicitação ou tipo associado não encontrado.',
    },
  })
  async createBySolicitation(
    @Body() createDatabaseBySolicitationDto: CreateDatabaseBySolicitationDto,
  ) {
    return this.databaseService.createBySolicitation(
      createDatabaseBySolicitationDto,
    );
  }

  @Get('databases')
  @Roles(UserRole.Admin, UserRole.User)
  @ApiEndpoint('Listar bancos de imagens', DatabaseDetailsResponse, {
    array: true,
    errors: { 400: 'Filtros, paginação ou ordenação inválidos.' },
  })
  async findAll(@Query() query: DatabaseFilterDto) {
    if (Object.keys(query).length)
      return this.databaseService.findAllWithFilter(query);
    return this.databaseService.findAll();
  }

  @Get('database/:id')
  @Roles(UserRole.Admin, UserRole.User)
  @ApiEndpoint('Consultar banco de imagens', DatabaseDetailsResponse, {
    id: true,
    errors: { 404: 'Registro não encontrado.' },
  })
  async findOne(@ParamID() id: Types.ObjectId) {
    return this.databaseService.findOne(id);
  }

  @Patch('database/:id')
  @Roles(UserRole.Admin)
  @ApiEndpoint('Atualizar parcialmente um banco de imagens', DatabaseResponse, {
    id: true,
    errors: {
      400: 'Identificador ou dados inválidos ou nome em uso.',
      404: 'Banco de imagens ou tipo associado não encontrado.',
    },
  })
  async update(
    @ParamID() id: Types.ObjectId,
    @Body() updateDatabaseDto: UpdateDatabaseDto,
  ) {
    return this.databaseService.update(id, updateDatabaseDto);
  }

  @Delete('database/:id')
  @Roles(UserRole.Admin)
  @ApiEndpoint('Excluir banco de imagens', DatabaseResponse, {
    id: true,
    errors: { 404: 'Registro não encontrado.' },
  })
  async remove(@ParamID() id: Types.ObjectId) {
    return this.databaseService.remove(id);
  }
}
