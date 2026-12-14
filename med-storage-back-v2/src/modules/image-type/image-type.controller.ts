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
  ImageTypeResponse,
  PaginatedApiResponse,
} from '../../docs/api-responses';
import { CreateImageTypeDto } from './dto/create-image-type.dto';
import { ImageTypeFilterDto } from './dto/image-type-filter.dto';
import { UpdateImageTypeDto } from './dto/update-image-type.dto';
import { ImageTypeService } from './image-type.service';

const PaginatedImageTypesResponse = PaginatedApiResponse(ImageTypeResponse);

@ApiTags('Tipos de imagem')
@Controller('api/image-types')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ImageTypeController {
  constructor(private readonly imageTypeService: ImageTypeService) {}

  @Post()
  @Roles(UserRole.admin)
  @ApiEndpoint('Cadastrar tipo de imagem', ImageTypeResponse, {
    created: true,
    errors: {
      400: 'Dados inválidos.',
      409: 'Tipo de imagem já cadastrado.',
    },
  })
  @ApiAuthenticated([UserRole.admin])
  async create(
    @Body() createImageTypeDto: CreateImageTypeDto,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.imageTypeService.create(createImageTypeDto, {
      actor,
      ipAddress,
    });
  }

  @Get()
  @Roles(UserRole.admin, UserRole.user)
  @ApiEndpoint('Listar tipos de imagem', PaginatedImageTypesResponse, {
    errors: { 400: 'Filtros, paginação ou ordenação inválidos.' },
  })
  @ApiAuthenticated([UserRole.admin, UserRole.user])
  async findAll(@Query() query: ImageTypeFilterDto) {
    return this.imageTypeService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.admin, UserRole.user)
  @ApiEndpoint('Consultar tipo de imagem', ImageTypeResponse, {
    id: true,
    errors: { 404: 'Registro não encontrado.' },
  })
  @ApiAuthenticated([UserRole.admin, UserRole.user])
  async findOne(@ParamUUID() id: string) {
    return this.imageTypeService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.admin)
  @ApiEndpoint('Atualizar parcialmente um tipo de imagem', ImageTypeResponse, {
    id: true,
    errors: {
      404: 'Registro não encontrado.',
      409: 'Tipo de imagem já cadastrado.',
    },
  })
  @ApiAuthenticated([UserRole.admin])
  async update(
    @ParamUUID() id: string,
    @Body() updateImageTypeDto: UpdateImageTypeDto,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.imageTypeService.update(id, updateImageTypeDto, {
      actor,
      ipAddress,
    });
  }

  @Delete(':id')
  @Roles(UserRole.admin)
  @ApiEndpoint('Excluir tipo de imagem', ImageTypeResponse, {
    id: true,
    errors: {
      404: 'Registro não encontrado.',
      409: 'Tipo de imagem em uso por bancos de imagens.',
    },
  })
  @ApiAuthenticated([UserRole.admin])
  async remove(
    @ParamUUID() id: string,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.imageTypeService.remove(id, { actor, ipAddress });
  }
}
