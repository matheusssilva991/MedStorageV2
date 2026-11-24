import { ApiSolicitationBody } from '../../docs/solicitation-body';
import { ApiTags } from '@nestjs/swagger';
import { ApiEndpoint } from '../../docs/api-endpoint';
import { SolicitationResponse } from '../../docs/api-responses';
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
import { Roles } from '../../decorators/role.decorator';
import { UserRole } from '../../enum/userRole.enum';
import { JwtAuthGuard } from '../../guards/auth.guard';
import { RolesGuard } from '../../guards/role.guard';
import { ParamID } from '../../decorators/params-id.decorator';
import { CreateSolicitationDto } from './dto/create-solicitation.dto';
import { UpdateSolicitationDto } from './dto/update-solicitation.dto';
import { SolicitationService } from './solicitation.service';
import { SolicitationFilterDto } from './dto/solicitation-filter.dto';

@ApiTags('Solicitações')
@Controller('api')
export class SolicitationController {
  constructor(private readonly solicitationService: SolicitationService) {}

  @Post('solicitation')
  @ApiEndpoint('Enviar solicitação', SolicitationResponse, {
    created: true,
    description:
      'Aceita solicitações de cadastro de pesquisador e de banco de imagens. Uma solicitação nova fica pendente de análise.',
    errors: {
      400: 'Dados inválidos ou solicitação pendente para este cadastro.',
      404: 'Tipo associado não encontrado.',
    },
  })
  @ApiSolicitationBody()
  async create(@Body() createSolicitationDto: CreateSolicitationDto) {
    return this.solicitationService.create(createSolicitationDto);
  }

  @Get('solicitations')
  @Roles(UserRole.Admin)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiEndpoint('Listar solicitações', SolicitationResponse, {
    array: true,
    errors: { 400: 'Filtros, paginação ou ordenação inválidos.' },
  })
  async findAll(@Query() query: SolicitationFilterDto) {
    if (Object.keys(query).length) {
      return await this.solicitationService.findAllWithFilter(query);
    }
    return this.solicitationService.findAll();
  }

  @Get('solicitation/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.Admin)
  @ApiEndpoint('Consultar solicitação', SolicitationResponse, {
    id: true,
    errors: { 404: 'Registro não encontrado.' },
  })
  async findOne(@ParamID() id: Types.ObjectId) {
    return this.solicitationService.findOne(id);
  }

  @Patch('solicitation/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.Admin)
  @ApiEndpoint('Rejeitar solicitação pendente', SolicitationResponse, {
    id: true,
    array: true,
    description:
      'A aprovação é feita pelas operações de criação por solicitação.',
    errors: {
      400: 'Identificador ou status inválido ou solicitação já atendida.',
      404: 'Registro não encontrado.',
    },
  })
  async update(
    @ParamID() id: Types.ObjectId,
    @Body() updateSolicitationDto: UpdateSolicitationDto,
  ) {
    return this.solicitationService.update(id, updateSolicitationDto);
  }

  @Delete('solicitation/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.Admin)
  @ApiEndpoint('Excluir solicitação', SolicitationResponse, {
    id: true,
    array: true,
    errors: { 404: 'Registro não encontrado.' },
  })
  async remove(@ParamID() id: Types.ObjectId) {
    return this.solicitationService.remove(id);
  }
}
