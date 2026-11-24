import { ApiTags } from '@nestjs/swagger';
import { ApiEndpoint } from '../../docs/api-endpoint';
import { UserResponse } from '../../docs/api-responses';
import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Query,
  Req,
  ForbiddenException,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { Types } from 'mongoose';
import { Roles } from '../../decorators/role.decorator';
import { UserRole } from '../../enum/userRole.enum';
import { JwtAuthGuard } from '../../guards/auth.guard';
import { RolesGuard } from '../../guards/role.guard';
import { UserHeader } from '../../types/user-header';
import { ParamID } from '../../decorators/params-id.decorator';
import { CreateUserBySolicitationDto } from './dto/create-user-by-solicitation.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserFilterDto } from './dto/user-filter.dto';
import { UserService } from './user.service';

@ApiTags('Usuários')
@Controller('api')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post('user')
  @Roles(UserRole.Admin)
  @ApiEndpoint('Cadastrar usuário', UserResponse, {
    created: true,
    errors: { 400: 'Dados inválidos ou e-mail já cadastrado.' },
  })
  async create(@Body() createUserDto: CreateUserDto) {
    return await this.userService.create(createUserDto);
  }

  @Roles(UserRole.Admin)
  @Post('user-by-solicitation')
  @ApiEndpoint('Aprovar solicitação de pesquisador', UserResponse, {
    created: true,
    description: 'O cadastro aprovado recebe o papel user.',
    errors: {
      400: 'Solicitação inválida, já atendida ou e-mail em uso.',
      404: 'Solicitação não encontrada.',
    },
  })
  async createBySolicitation(
    @Body() createUserBySolicitationDto: CreateUserBySolicitationDto,
  ) {
    return await this.userService.createBySolicitation(
      createUserBySolicitationDto,
    );
  }

  @Get('users')
  @Roles(UserRole.Admin)
  @ApiEndpoint('Listar usuários', UserResponse, {
    array: true,
    errors: { 400: 'Filtros, paginação ou ordenação inválidos.' },
  })
  async findAll(@Query() query: UserFilterDto) {
    if (Object.keys(query).length) {
      return await this.userService.findAllWithFilter(query);
    }
    return await this.userService.findAll();
  }

  @Get('user/:id')
  @Roles(UserRole.Admin, UserRole.User)
  @ApiEndpoint('Consultar perfil de usuário', UserResponse, {
    id: true,
    description: 'Pesquisadores têm acesso ao próprio perfil.',
    errors: { 404: 'Registro não encontrado.' },
  })
  async findOne(@ParamID() id: Types.ObjectId, @Req() req: Request) {
    this.requireSelfOrAdmin(req.user as UserHeader, id);
    return await this.userService.findOne(id);
  }

  @Patch('user/:id')
  @Roles(UserRole.Admin, UserRole.User)
  @ApiEndpoint('Atualizar parcialmente um perfil', UserResponse, {
    id: true,
    description:
      'Pesquisadores podem editar o próprio perfil. A alteração de papel exige um administrador.',
    errors: {
      400: 'Identificador ou dados inválidos ou e-mail em uso.',
      404: 'Registro não encontrado.',
    },
  })
  async update(
    @ParamID() id: Types.ObjectId,
    @Body() updateUserDto: UpdateUserDto,
    @Req() req: Request,
  ) {
    const user = req.user as UserHeader;
    this.requireSelfOrAdmin(user, id);
    if (user.role === UserRole.User) delete updateUserDto.role;

    return await this.userService.update(id, updateUserDto);
  }

  private requireSelfOrAdmin(user: UserHeader, id: Types.ObjectId) {
    if (user.role !== UserRole.Admin && !user._id.equals(id)) {
      throw new ForbiddenException(
        'Você não tem permissão para acessar este perfil.',
      );
    }
  }

  @Delete('user/:id')
  @Roles(UserRole.Admin)
  @ApiEndpoint('Excluir usuário', UserResponse, {
    id: true,
    errors: { 404: 'Registro não encontrado.' },
  })
  async remove(@ParamID() id: Types.ObjectId) {
    return await this.userService.remove(id);
  }
}
