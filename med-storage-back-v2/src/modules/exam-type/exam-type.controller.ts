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
  ExamTypeResponse,
  PaginatedApiResponse,
} from '../../docs/api-responses';
import { CreateExamTypeDto } from './dto/create-exam-type.dto';
import { ExamTypeFilterDto } from './dto/exam-type-filter.dto';
import { UpdateExamTypeDto } from './dto/update-exam-type.dto';
import { ExamTypeService } from './exam-type.service';

const PaginatedExamTypesResponse = PaginatedApiResponse(ExamTypeResponse);

@ApiTags('Tipos de exame')
@Controller('api/exam-types')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ExamTypeController {
  constructor(private readonly examTypeService: ExamTypeService) {}

  @Post()
  @Roles(UserRole.admin)
  @ApiEndpoint('Cadastrar tipo de exame', ExamTypeResponse, {
    created: true,
    errors: {
      400: 'Dados inválidos.',
      409: 'Tipo de exame já cadastrado.',
    },
  })
  @ApiAuthenticated([UserRole.admin])
  async create(
    @Body() createExamTypeDto: CreateExamTypeDto,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.examTypeService.create(createExamTypeDto, { actor, ipAddress });
  }

  @Get()
  @Roles(UserRole.admin, UserRole.user)
  @ApiEndpoint('Listar tipos de exame', PaginatedExamTypesResponse, {
    errors: { 400: 'Filtros, paginação ou ordenação inválidos.' },
  })
  @ApiAuthenticated([UserRole.admin, UserRole.user])
  async findAll(@Query() query: ExamTypeFilterDto) {
    return this.examTypeService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.admin, UserRole.user)
  @ApiEndpoint('Consultar tipo de exame', ExamTypeResponse, {
    id: true,
    errors: { 404: 'Registro não encontrado.' },
  })
  @ApiAuthenticated([UserRole.admin, UserRole.user])
  async findOne(@ParamUUID() id: string) {
    return this.examTypeService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.admin)
  @ApiEndpoint('Atualizar parcialmente um tipo de exame', ExamTypeResponse, {
    id: true,
    errors: {
      404: 'Registro não encontrado.',
      409: 'Tipo de exame já cadastrado.',
    },
  })
  @ApiAuthenticated([UserRole.admin])
  async update(
    @ParamUUID() id: string,
    @Body() updateExamTypeDto: UpdateExamTypeDto,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.examTypeService.update(id, updateExamTypeDto, {
      actor,
      ipAddress,
    });
  }

  @Delete(':id')
  @Roles(UserRole.admin)
  @ApiEndpoint('Excluir tipo de exame', ExamTypeResponse, {
    id: true,
    errors: {
      404: 'Registro não encontrado.',
      409: 'Tipo de exame em uso por bancos de imagens.',
    },
  })
  @ApiAuthenticated([UserRole.admin])
  async remove(
    @ParamUUID() id: string,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.examTypeService.remove(id, { actor, ipAddress });
  }
}
