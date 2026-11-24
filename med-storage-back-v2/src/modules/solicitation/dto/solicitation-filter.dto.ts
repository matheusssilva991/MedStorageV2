import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { SolicitationStatus } from '../../../enum/solicitationStatus.enum';
import { SolicitationType } from '../../../enum/solicitationType.enum';
import { ListQuery } from '../../../list-query';

export class SolicitationFilterDto extends ListQuery {
  @IsOptional()
  @IsEnum(SolicitationType)
  @ApiPropertyOptional({ enum: SolicitationType, enumName: 'SolicitationType' })
  type?: SolicitationType;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @ApiPropertyOptional({ maxLength: 200 })
  name?: string;

  @IsOptional()
  @IsEnum(SolicitationStatus)
  @ApiPropertyOptional({
    enum: SolicitationStatus,
    enumName: 'SolicitationStatus',
  })
  status?: SolicitationStatus;
}
