import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { SolicitationStatus } from '../../../common/enums/solicitation-status.enum';
import { SolicitationType } from '../../../common/enums/solicitation-type.enum';
import { ListQueryDto } from '../../../common/pagination/list-query';
import { TrimString } from '../../../common/validation/validation.helpers';

export class SolicitationFilterDto extends ListQueryDto {
  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(200)
  @ApiPropertyOptional({ maxLength: 200 })
  name?: string;

  @IsOptional()
  @IsEnum(SolicitationType, { message: 'Tipo de solicitação inválido.' })
  @ApiPropertyOptional({ enum: SolicitationType, enumName: 'SolicitationType' })
  type?: SolicitationType;

  @IsOptional()
  @IsEnum(SolicitationStatus, { message: 'Status inválido.' })
  @ApiPropertyOptional({
    enum: SolicitationStatus,
    enumName: 'SolicitationStatus',
  })
  status?: SolicitationStatus;
}
