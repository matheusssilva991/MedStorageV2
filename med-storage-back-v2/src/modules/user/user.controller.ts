import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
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
import { PaginatedApiResponse, UserResponse } from '../../docs/api-responses';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserFilterDto } from './dto/user-filter.dto';
import { UserService } from './user.service';

const PaginatedUsersResponse = PaginatedApiResponse(UserResponse);

@ApiTags('Usuários')
@Controller('api/users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  @Roles(UserRole.admin)
  @ApiEndpoint('Cadastrar usuário', UserResponse, {
    created: true,
    errors: {
      400: 'Dados inválidos.',
      409: 'E-mail já cadastrado.',
    },
  })
  @ApiAuthenticated([UserRole.admin])
  async create(
    @Body() createUserDto: CreateUserDto,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.userService.create(createUserDto, { actor, ipAddress });
  }

  @Get()
  @Roles(UserRole.admin)
  @ApiEndpoint('Listar usuários', PaginatedUsersResponse, {
    errors: { 400: 'Filtros, paginação ou ordenação inválidos.' },
  })
  @ApiAuthenticated([UserRole.admin])
  async findAll(@Query() query: UserFilterDto) {
    return this.userService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.admin, UserRole.user)
  @ApiEndpoint('Consultar perfil de usuário', UserResponse, {
    id: true,
    description: 'Pesquisadores têm acesso apenas ao próprio perfil.',
    errors: { 404: 'Registro não encontrado.' },
  })
  @ApiAuthenticated([UserRole.admin, UserRole.user])
  async findOne(@ParamUUID() id: string, @CurrentUser() user: SessionUser) {
    this.requireSelfOrAdmin(user, id);
    return this.userService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.admin, UserRole.user)
  @ApiEndpoint('Atualizar parcialmente um perfil', UserResponse, {
    id: true,
    description:
      'Pesquisadores podem editar o próprio perfil. A alteração de papel exige um administrador.',
    errors: {
      400: 'Identificador ou dados inválidos.',
      404: 'Registro não encontrado.',
      409: 'E-mail já cadastrado.',
    },
  })
  @ApiAuthenticated([UserRole.admin, UserRole.user])
  async update(
    @ParamUUID() id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    this.requireSelfOrAdmin(actor, id);
    if (actor.role !== UserRole.admin) {
      delete updateUserDto.role;
    }

    return this.userService.update(id, updateUserDto, { actor, ipAddress });
  }

  @Delete(':id')
  @Roles(UserRole.admin)
  @ApiEndpoint('Excluir usuário', UserResponse, {
    id: true,
    errors: {
      400: 'Não é possível excluir a própria conta ou o último administrador.',
      404: 'Registro não encontrado.',
    },
  })
  @ApiAuthenticated([UserRole.admin])
  async remove(
    @ParamUUID() id: string,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.userService.remove(id, { actor, ipAddress });
  }

  private requireSelfOrAdmin(user: SessionUser, targetId: string) {
    if (user.role !== UserRole.admin && user.id !== targetId) {
      throw new ForbiddenException(
        'Você não tem permissão para acessar este perfil.',
      );
    }
  }
}
