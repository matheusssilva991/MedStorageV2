import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { memoryStorage } from 'multer';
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
  MedicalImageResponse,
  PaginatedApiResponse,
} from '../../docs/api-responses';
import { ImageFilterDto } from './dto/image-filter.dto';
import { UpdateImageDto } from './dto/update-image.dto';
import { MedicalImageService } from './medical-image.service';

const PaginatedImagesResponse = PaginatedApiResponse(MedicalImageResponse);

@ApiTags('Imagens médicas')
@Controller('api')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MedicalImageController {
  constructor(private readonly imageService: MedicalImageService) {}

  @Post('databases/:databaseId/images')
  @Roles(UserRole.admin)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'metadata'],
      properties: {
        file: { type: 'string', format: 'binary' },
        metadata: {
          type: 'string',
          description: 'Objeto JSON com os campos do tipo de imagem.',
          example: '{"filename":"exam_01.png"}',
        },
        quality: { type: 'integer', example: 1 },
      },
    },
  })
  @ApiEndpoint('Enviar imagem médica para um banco', MedicalImageResponse, {
    created: true,
    id: 'databaseId',
    errors: {
      400: 'Formato de arquivo ou metadados inválidos.',
      404: 'Banco de imagens não encontrado.',
      413: 'Arquivo excede o tamanho máximo permitido.',
    },
  })
  @ApiAuthenticated([UserRole.admin])
  async upload(
    @ParamUUID('databaseId') databaseId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body('metadata') metadata: string | undefined,
    @Body('quality') quality: string | undefined,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.imageService.upload(databaseId, file, metadata, quality, {
      actor,
      ipAddress,
    });
  }

  @Get('images')
  @Roles(UserRole.admin, UserRole.user)
  @ApiEndpoint('Listar imagens médicas', PaginatedImagesResponse, {
    errors: { 400: 'Filtros, paginação ou ordenação inválidos.' },
  })
  @ApiAuthenticated([UserRole.admin, UserRole.user])
  async findAll(@Query() query: ImageFilterDto) {
    return this.imageService.findAll(query);
  }

  @Get('images/:id')
  @Roles(UserRole.admin, UserRole.user)
  @ApiEndpoint('Consultar metadados da imagem', MedicalImageResponse, {
    id: true,
    errors: { 404: 'Registro não encontrado.' },
  })
  @ApiAuthenticated([UserRole.admin, UserRole.user])
  async findOne(@ParamUUID() id: string) {
    return this.imageService.findOne(id);
  }

  @Get('images/:id/file')
  @Roles(UserRole.admin, UserRole.user)
  @ApiQuery({ name: 'download', required: false, type: String })
  @ApiEndpoint('Baixar ou visualizar arquivo de imagem', undefined, {
    id: true,
    errors: { 404: 'Imagem não encontrada.' },
  })
  @ApiAuthenticated([UserRole.admin, UserRole.user])
  async getFile(
    @ParamUUID() id: string,
    @Query('download') download: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ) {
    const file = await this.imageService.getFile(id);
    const disposition =
      download === '1' || download === 'true' ? 'attachment' : 'inline';

    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename="${file.originalName}"`,
    );
    res.setHeader('Content-Length', String(file.sizeBytes));

    return new StreamableFile(file.stream);
  }

  @Patch('images/:id')
  @Roles(UserRole.admin)
  @ApiEndpoint('Atualizar metadados da imagem', MedicalImageResponse, {
    id: true,
    errors: {
      400: 'Metadados ou qualidade inválidos.',
      404: 'Imagem não encontrada.',
    },
  })
  @ApiAuthenticated([UserRole.admin])
  async update(
    @ParamUUID() id: string,
    @Body() updateImageDto: UpdateImageDto,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.imageService.update(id, updateImageDto, { actor, ipAddress });
  }

  @Delete('images/:id')
  @Roles(UserRole.admin)
  @ApiEndpoint('Excluir imagem médica', MedicalImageResponse, {
    id: true,
    errors: { 404: 'Imagem não encontrada.' },
  })
  @ApiAuthenticated([UserRole.admin])
  async remove(
    @ParamUUID() id: string,
    @CurrentUser() actor: SessionUser,
    @ClientIp() ipAddress?: string,
  ) {
    return this.imageService.remove(id, { actor, ipAddress });
  }
}
