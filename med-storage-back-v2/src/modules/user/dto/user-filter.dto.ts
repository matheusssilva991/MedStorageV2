import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { UserRole } from '../../../common/enums/user-role.enum';
import { ListQueryDto } from '../../../common/pagination/list-query';
import { TrimString } from '../../../common/validation/validation.helpers';

export class UserFilterDto extends ListQueryDto {
  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(200)
  @ApiPropertyOptional({ maxLength: 200 })
  search?: string;

  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(200)
  @ApiPropertyOptional({ maxLength: 200 })
  name?: string;

  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(200)
  @ApiPropertyOptional({ maxLength: 200 })
  institution?: string;

  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(200)
  @ApiPropertyOptional({ maxLength: 200 })
  country?: string;

  @IsOptional()
  @TrimString()
  @IsString()
  @MaxLength(200)
  @ApiPropertyOptional({ maxLength: 200 })
  city?: string;

  @IsOptional()
  @IsEnum(UserRole, { message: 'Cargo inválido.' })
  @ApiPropertyOptional({ enum: UserRole, enumName: 'UserRole' })
  role?: UserRole;
}
