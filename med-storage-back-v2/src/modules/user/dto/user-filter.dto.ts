import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { UserRole } from '../../../enum/userRole.enum';
import { ListQuery } from '../../../list-query';

export class UserFilterDto extends ListQuery {
  @IsString()
  @MaxLength(200)
  @IsOptional({ message: 'Nome é opcional.' })
  @ApiPropertyOptional({ maxLength: 200 })
  name?: string;

  @IsString()
  @MaxLength(200)
  @IsOptional({ message: 'Instituição é opcional.' })
  @ApiPropertyOptional({ maxLength: 200 })
  institution?: string;

  @IsString()
  @MaxLength(200)
  @IsOptional({ message: 'País é opcional.' })
  @ApiPropertyOptional({ maxLength: 200 })
  country?: string;

  @IsString()
  @MaxLength(200)
  @IsOptional({ message: 'Cidade é opcional.' })
  @ApiPropertyOptional({ maxLength: 200 })
  city?: string;

  @IsOptional()
  @IsEnum(UserRole)
  @ApiPropertyOptional({ enum: UserRole, enumName: 'UserRole' })
  role?: UserRole;
}
