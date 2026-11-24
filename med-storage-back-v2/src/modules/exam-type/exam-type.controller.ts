import { ApiTags } from '@nestjs/swagger';
import { ApiEndpoint } from '../../docs/api-endpoint';
import { ExamTypeResponse } from '../../docs/api-responses';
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
import { CreateExamTypeDto } from './dto/create-exam-type.dto';
import { UpdateExamTypeDto } from './dto/update-exam-type.dto';
import { ExamTypeService } from './exam-type.service';
import { ExamTypeFilterDto } from './dto/exam-type.filter.dto';

@ApiTags('Tipos de exame')
@Controller('api')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ExamTypeController {
  constructor(private readonly examTypeService: ExamTypeService) {}

  @Post('exam-type')
  @Roles(UserRole.Admin)
  @ApiEndpoint('Cadastrar tipo de exame', ExamTypeResponse, {
    created: true,
    errors: { 400: 'Dados inválidos ou nome já cadastrado.' },
  })
  async create(@Body() createExamTypeDto: CreateExamTypeDto) {
    return await this.examTypeService.create(createExamTypeDto);
  }

  @Get('exam-types')
  @Roles(UserRole.Admin, UserRole.User)
  @ApiEndpoint('Listar tipos de exame', ExamTypeResponse, {
    array: true,
    errors: { 400: 'Filtros, paginação ou ordenação inválidos.' },
  })
  async findAll(@Query() query: ExamTypeFilterDto) {
    if (Object.keys(query).length)
      return await this.examTypeService.findAllWithFilter(query);
    return await this.examTypeService.findAll();
  }

  @Get('exam-type/:id')
  @Roles(UserRole.Admin, UserRole.User)
  @ApiEndpoint('Consultar tipo de exame', ExamTypeResponse, {
    id: true,
    errors: { 404: 'Registro não encontrado.' },
  })
  async findOne(@ParamID() id: Types.ObjectId) {
    return await this.examTypeService.findOne(id);
  }

  @Patch('exam-type/:id')
  @Roles(UserRole.Admin)
  @ApiEndpoint('Atualizar parcialmente um tipo de exame', ExamTypeResponse, {
    id: true,
    errors: { 404: 'Registro não encontrado.' },
  })
  async update(
    @ParamID() id: Types.ObjectId,
    @Body() updateExamTypeDto: UpdateExamTypeDto,
  ) {
    return await this.examTypeService.update(id, updateExamTypeDto);
  }

  @Delete('exam-type/:id')
  @Roles(UserRole.Admin)
  @ApiEndpoint('Excluir tipo de exame', ExamTypeResponse, {
    id: true,
    errors: {
      400: 'Identificador inválido ou tipo em uso.',
      404: 'Registro não encontrado.',
    },
  })
  async remove(@ParamID() id: Types.ObjectId) {
    return await this.examTypeService.remove(id);
  }
}
