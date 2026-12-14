import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsStrongPassword,
  IsUrl,
  MaxLength,
} from 'class-validator';
import { UserRole } from '../../../common/enums/user-role.enum';
import {
  EmptyStringToUndefined,
  NormalizeEmail,
  SAFE_URL_OPTIONS,
  STRONG_PASSWORD_OPTIONS,
  TrimString,
} from '../../../common/validation/validation.helpers';

export class CreateUserDto {
  @TrimString()
  @IsString({ message: 'Nome deve ser uma string.' })
  @IsNotEmpty({ message: 'Nome é obrigatório.' })
  @MaxLength(150, { message: 'Nome deve ter no máximo 150 caracteres.' })
  @ApiProperty({ maxLength: 150 })
  name: string;

  @NormalizeEmail()
  @IsEmail({}, { message: 'E-mail inválido.' })
  @IsNotEmpty({ message: 'E-mail é obrigatório.' })
  @MaxLength(255, { message: 'E-mail deve ter no máximo 255 caracteres.' })
  @ApiProperty({ format: 'email', maxLength: 255 })
  email: string;

  @IsString({ message: 'Senha deve ser uma string.' })
  @IsNotEmpty({ message: 'Senha é obrigatória.' })
  @MaxLength(128, { message: 'Senha deve ter no máximo 128 caracteres.' })
  @IsStrongPassword(STRONG_PASSWORD_OPTIONS, {
    message:
      'A senha deve ter no mínimo 8 caracteres, incluindo maiúscula, minúscula, número e símbolo.',
  })
  @ApiProperty({
    format: 'password',
    minLength: 8,
    maxLength: 128,
    writeOnly: true,
    description: 'Inclua letras maiúsculas e minúsculas, número e símbolo.',
  })
  password: string;

  @TrimString()
  @IsString({ message: 'Instituição deve ser uma string.' })
  @IsNotEmpty({ message: 'Instituição é obrigatória.' })
  @MaxLength(200, { message: 'Instituição deve ter no máximo 200 caracteres.' })
  @ApiProperty({ maxLength: 200 })
  institution: string;

  @TrimString()
  @IsString({ message: 'País deve ser uma string.' })
  @IsNotEmpty({ message: 'País é obrigatório.' })
  @MaxLength(100, { message: 'País deve ter no máximo 100 caracteres.' })
  @ApiProperty({ maxLength: 100 })
  country: string;

  @EmptyStringToUndefined()
  @IsOptional()
  @IsString({ message: 'Cidade deve ser uma string.' })
  @MaxLength(150, { message: 'Cidade deve ter no máximo 150 caracteres.' })
  @ApiPropertyOptional({ maxLength: 150 })
  city?: string;

  @EmptyStringToUndefined()
  @IsOptional()
  @IsUrl(SAFE_URL_OPTIONS, {
    message: 'Link do Lattes deve ser uma URL HTTP/HTTPS válida.',
  })
  @MaxLength(300, { message: 'Link do Lattes deve ter no máximo 300 caracteres.' })
  @ApiPropertyOptional({ maxLength: 300, example: 'https://lattes.cnpq.br/0000000000000000' })
  lattes?: string;

  @IsOptional()
  @IsEnum(UserRole, { message: 'Cargo do usuário é inválido.' })
  @ApiPropertyOptional({
    enum: UserRole,
    enumName: 'UserRole',
    default: UserRole.user,
  })
  role?: UserRole;
}
