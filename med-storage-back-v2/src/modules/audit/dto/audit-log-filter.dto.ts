import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { AuditAction } from '../../../common/enums/audit-action.enum';
import { ListQueryDto } from '../../../common/pagination/list-query';
import { TrimString } from '../../../common/validation/validation.helpers';

export class AuditLogFilterDto extends ListQueryDto {
  @IsOptional()
  @IsEnum(AuditAction, { message: 'Ação de auditoria inválida.' })
  @ApiPropertyOptional({ enum: AuditAction, enumName: 'AuditAction' })
  action?: AuditAction;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  @TrimString()
  @ApiPropertyOptional({ maxLength: 80 })
  entityType?: string;

  @IsOptional()
  @IsUUID('4', { message: 'Identificador do ator inválido.' })
  @ApiPropertyOptional({ format: 'uuid' })
  actorId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @TrimString()
  @ApiPropertyOptional({ maxLength: 200 })
  search?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Data inicial inválida.' })
  @ApiPropertyOptional({ format: 'date-time' })
  from?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Data final inválida.' })
  @ApiPropertyOptional({ format: 'date-time' })
  to?: string;
}
