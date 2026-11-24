import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { ListQuery } from '../../../list-query';

export class ImageTypeFilterDto extends ListQuery {
  @IsString()
  @MaxLength(200)
  @IsOptional({ message: 'Nome é opcional.' })
  @ApiPropertyOptional({ maxLength: 200 })
  name?: string;
}
