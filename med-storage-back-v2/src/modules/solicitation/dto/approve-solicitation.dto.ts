import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { EmptyStringToUndefined } from '../../../common/validation/validation.helpers';

export class ApproveSolicitationDto {
  @EmptyStringToUndefined()
  @IsOptional()
  @IsString({ message: 'Observação deve ser uma string.' })
  @MaxLength(1000, { message: 'Observação deve ter no máximo 1000 caracteres.' })
  @ApiPropertyOptional({ maxLength: 1000 })
  reviewNote?: string;
}
