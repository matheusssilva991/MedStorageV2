import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { ListQueryDto } from '../../../common/pagination/list-query';
import { TrimString } from '../../../common/validation/validation.helpers';

export class ImageTypeFilterDto extends ListQueryDto {
  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(200)
  @ApiPropertyOptional({ maxLength: 200 })
  name?: string;
}
