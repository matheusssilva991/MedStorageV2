import { ApiTags } from '@nestjs/swagger';
import { ApiEndpoint } from '../../docs/api-endpoint';
import { ImageTypeResponse } from '../../docs/api-responses';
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
import { CreateImageTypeDto } from './dto/create-image-type.dto';
import { UpdateImageTypeDto } from './dto/update-image-type.dto';
import { ImageTypeService } from './image-type.service';
import { ImageTypeFilterDto } from './dto/image-type-filter.dto';

@ApiTags('Tipos de imagem')
@Controller('api')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ImageTypeController {
  constructor(private readonly imageTypeService: ImageTypeService) {}

  @Post('image-type')
  @Roles(UserRole.Admin)
  @ApiEndpoint('Cadastrar tipo de imagem', ImageTypeResponse, {
    created: true,
    errors: { 400: 'Dados inválidos ou nome já cadastrado.' },
  })
  async create(@Body() createImageTypeDto: CreateImageTypeDto) {
    return this.imageTypeService.create(createImageTypeDto);
  }

  @Get('image-types')
  @Roles(UserRole.Admin, UserRole.User)
  @ApiEndpoint('Listar tipos de imagem', ImageTypeResponse, {
    array: true,
    errors: { 400: 'Filtros, paginação ou ordenação inválidos.' },
  })
  async findAll(@Query() query: ImageTypeFilterDto) {
    if (Object.keys(query).length)
      return this.imageTypeService.findAllWithFilter(query);
    return this.imageTypeService.findAll();
  }

  @Get('image-type/:id')
  @Roles(UserRole.Admin, UserRole.User)
  @ApiEndpoint('Consultar tipo de imagem', ImageTypeResponse, {
    id: true,
    errors: { 404: 'Registro não encontrado.' },
  })
  async findOne(@ParamID() id: Types.ObjectId) {
    return this.imageTypeService.findOne(id);
  }

  @Patch('image-type/:id')
  @Roles(UserRole.Admin)
  @ApiEndpoint('Atualizar parcialmente um tipo de imagem', ImageTypeResponse, {
    id: true,
    errors: { 404: 'Registro não encontrado.' },
  })
  async update(
    @ParamID() id: Types.ObjectId,
    @Body() updateImageTypeDto: UpdateImageTypeDto,
  ) {
    return this.imageTypeService.update(id, updateImageTypeDto);
  }

  @Delete('image-type/:id')
  @Roles(UserRole.Admin)
  @ApiEndpoint('Excluir tipo de imagem', ImageTypeResponse, {
    id: true,
    errors: {
      400: 'Identificador inválido ou tipo em uso.',
      404: 'Registro não encontrado.',
    },
  })
  async remove(@ParamID() id: Types.ObjectId) {
    return this.imageTypeService.remove(id);
  }
}
